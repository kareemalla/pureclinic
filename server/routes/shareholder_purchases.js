import express from "express";
import pool from "../db.js";
import { requireAdmin, authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Calculator API (Matches Sales page logic)
router.get("/calculator", authenticateToken, async (req, res) => {
  try {
    const requestedShares = Number(req.query.shares || 0);
    if (requestedShares < 0)
      return res.status(400).json({ error: "عدد الأسهم غير صالح" });

    const { rows: settingsRows } = await pool.query(
      "SELECT share_price, fee_percentage FROM company_settings WHERE id = 1",
    );
    const settings = settingsRows[0];

    const amountBeforeFee = requestedShares * Number(settings.share_price);
    const feeAmount = amountBeforeFee * (Number(settings.fee_percentage) / 100);
    const finalAmount = amountBeforeFee + feeAmount;

    res.json({
      share_price: settings.share_price,
      fee_percentage: settings.fee_percentage,
      amount_before_fee: amountBeforeFee,
      fee_amount: feeAmount,
      final_amount: finalAmount,
    });
  } catch (error) {
    console.error("Calculator error:", error);
    res.status(500).json({ error: "خطأ في الخادم الداخلي" });
  }
});

// Get purchase requests (Shareholder: own, Admin: all)
router.get("/", authenticateToken, async (req, res) => {
  try {
    let sql = `
            SELECT spr.*, sh.full_name as shareholder_name
            FROM shareholder_purchase_requests spr
            LEFT JOIN shareholders sh ON spr.shareholder_id = sh.id
        `;
    let params = [];

    if (req.user.role === "USER") {
      sql += " WHERE spr.shareholder_id = $1";
      params.push(req.user.shareholder_id);
    } else if (req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "صلاحيات غير كافية" });
    }

    sql += " ORDER BY spr.created_at DESC";

    const { rows: requests } = await pool.query(sql, params);
    res.json(requests);
  } catch (error) {
    console.error("Get shareholder purchases error:", error);
    res.status(500).json({ error: "خطأ في الخادم الداخلي" });
  }
});

// Create purchase request (Shareholder only)
router.post("/", authenticateToken, async (req, res) => {
  if (req.user.role !== "USER") {
    return res.status(403).json({ error: "صلاحيات غير كافية للمستخدمين" });
  }

  try {
    const { requested_shares } = req.body;
    const shareholderId = req.user.shareholder_id;

    if (!requested_shares || Number(requested_shares) <= 0) {
      return res.status(400).json({ error: "عدد الأسهم المطلوبة غير صالح" });
    }

    const { rows: settingsRows } = await pool.query(
      "SELECT share_price, fee_percentage FROM company_settings WHERE id = 1",
    );
    const settings = settingsRows[0];
    const reqShares = Number(requested_shares);
    const sharePrice = Number(settings.share_price);
    const feePercentage = Number(settings.fee_percentage);

    const amountBeforeFee = reqShares * sharePrice;
    const feeAmount = amountBeforeFee * (feePercentage / 100);
    const finalAmount = amountBeforeFee + feeAmount;

    await pool.query(
      `
            INSERT INTO shareholder_purchase_requests 
            (shareholder_id, requested_shares, share_price, fee_percentage, amount_before_fee, fee_amount, final_amount, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
        `,
      [
        shareholderId,
        reqShares,
        sharePrice,
        feePercentage,
        amountBeforeFee,
        feeAmount,
        finalAmount,
      ],
    );

    res.status(201).json({ message: "تم إنشاء طلب الشراء بنجاح" });
  } catch (error) {
    console.error("Create purchase request error:", error);
    res.status(500).json({ error: "خطأ في الخادم الداخلي" });
  }
});

// Approve purchase request (Admin only)
router.post("/:id/approve", requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const requestId = req.params.id;

    const { rows: reqRows } = await client.query(
      "SELECT * FROM shareholder_purchase_requests WHERE id = $1 FOR UPDATE",
      [requestId],
    );
    if (reqRows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(404).json({ error: "طلب الشراء غير موجود" });
    }

    const purchaseRequest = reqRows[0];
    if (purchaseRequest.status !== "PENDING") {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(400)
        .json({ error: "هذا الطلب تم التعامل معه بالفعل." });
    }

    // Add shares to shareholder
    const { rows: shRows } = await client.query(
      "SELECT current_shares FROM shareholders WHERE id = $1 FOR UPDATE",
      [purchaseRequest.shareholder_id],
    );
    if (shRows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(404).json({ error: "المساهم غير موجود" });
    }

    const reqShares = Number(purchaseRequest.requested_shares);
    const newShares = Number(shRows[0].current_shares) + reqShares;

    await client.query(
      "UPDATE shareholders SET current_shares = $1, last_transaction_date = NOW() WHERE id = $2",
      [newShares, purchaseRequest.shareholder_id],
    );

    // Reduce company available shares
    await client.query(
      "UPDATE company_settings SET available_shares = available_shares - $1 WHERE id = 1",
      [reqShares],
    );

    // Record transaction
    await client.query(
      `
            INSERT INTO share_transactions 
            (shareholder_id, sales_user_id, shares_added, purchase_price, current_price_at_transaction, amount_before_fee, fee_percentage, fee_amount, final_amount, transaction_type, status)
            VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8, 'PURCHASE', 'COMPLETED')
        `,
      [
        purchaseRequest.shareholder_id,
        reqShares,
        purchaseRequest.share_price,
        purchaseRequest.share_price,
        purchaseRequest.amount_before_fee,
        purchaseRequest.fee_percentage,
        purchaseRequest.fee_amount,
        purchaseRequest.final_amount,
      ],
    );

    // Approve request
    await client.query(
      "UPDATE shareholder_purchase_requests SET status = $1, updated_at = NOW() WHERE id = $2",
      ["APPROVED", requestId],
    );

    await client.query("COMMIT");
    client.release();

    res.json({ success: true, message: "تم اعتماد الطلب بنجاح" });
  } catch (error) {
    const client = await pool.connect();
    await client.query("ROLLBACK");
    client.release();
    console.error("Approve purchase error:", error);
    res.status(500).json({ error: "خطأ في الخادم الداخلي" });
  }
});

// Reject purchase request (Admin only)
router.post("/:id/reject", requireAdmin, async (req, res) => {
  try {
    const requestId = req.params.id;
    const { rowCount } = await pool.query(
      "UPDATE shareholder_purchase_requests SET status = $1, updated_at = NOW() WHERE id = $2 AND status = 'PENDING'",
      ["REJECTED", requestId],
    );

    if (rowCount === 0)
      return res.status(400).json({ error: "لا يمكن رفض هذا الطلب" });

    res.json({ success: true, message: "تم رفض طلب الشراء" });
  } catch (error) {
    console.error("Reject purchase error:", error);
    res.status(500).json({ error: "خطأ في الخادم الداخلي" });
  }
});

export default router;
