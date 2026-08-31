import express from "express";
import pool from "../db.js";
import { requireAdmin, authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Search shareholders (Admin only)
router.get("/search", requireAdmin, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 1) {
      return res.json([]);
    }

    const searchTerm = `%${q}%`;
    const { rows } = await pool.query(
      `
            SELECT id, full_name, phone, national_id 
            FROM shareholders 
            WHERE full_name LIKE $1 OR phone LIKE $2 OR national_id LIKE $3 OR CAST(id AS TEXT) LIKE $4
            LIMIT 10
        `,
      [searchTerm, searchTerm, searchTerm, searchTerm],
    );

    res.json(rows);
  } catch (error) {
    console.error("Search shareholders error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

router.get("/", requireAdmin, async (req, res) => {
  try {
    const { search } = req.query;
    const { rows: settingsRows } = await pool.query(
      "SELECT * FROM company_settings WHERE id = 1",
    );
    const settings = settingsRows[0];

    let sql = `
            SELECT s.*, 
                   (s.current_shares / $1 * 100) AS ownership_percentage,
                   (s.current_shares * $2) AS current_total_value
            FROM shareholders s
        `;
    let params = [settings.total_shares, settings.share_price];

    if (search) {
      sql += ` WHERE s.full_name LIKE $3 OR s.phone LIKE $4 OR s.national_id LIKE $5 OR CAST(s.id AS TEXT) LIKE $6`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    sql += " ORDER BY s.created_at DESC";

    const { rows: shareholders } = await pool.query(sql, params);

    res.json(shareholders);
  } catch (error) {
    console.error("Get shareholders error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

import bcrypt from "bcryptjs";
// Add new shareholder (Admin only)
router.post("/", requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const {
      full_name,
      phone,
      national_id,
      id_expiration_date,
      shares,
      create_user,
      username,
      password,
    } = req.body;

    if (
      !full_name ||
      !phone ||
      !national_id ||
      !id_expiration_date ||
      !shares ||
      Number(shares) <= 0
    ) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(400.0).json({
        error:
          "جميع بيانات المساهم مطلوبة وقيمة الأسهم يجب أن تكون أكبر من صفر",
      });
    }

    // Check if shareholder with national_id already exists
    const { rows: existingSh } = await client.query(
      "SELECT id FROM shareholders WHERE national_id = $1",
      [national_id],
    );
    if (existingSh.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(400.0)
        .json({ error: "هذا الرقم القومي مسجل بالفعل لمساهم آخر" });
    }

    // Get current company settings
    const { rows: settingsRows } = await client.query(
      "SELECT * FROM company_settings WHERE id = 1 FOR UPDATE",
    );
    const settings = settingsRows[0];
    const reqShares = Number(shares);

    // Validate available shares
    if (reqShares > Number(settings.available_shares)) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(400.0).json({ error: "عدد الأسهم المتاحة غير كافي" });
    }

    // Create new shareholder profile
    const now = new Date();
    const { rows: result } = await client.query(
      `
            INSERT INTO shareholders 
            (full_name, phone, national_id, id_expiration_date, current_shares, first_investment_date, last_transaction_date)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
        `,
      [full_name, phone, national_id, id_expiration_date, reqShares, now, now],
    );
    const shareholderId = result[0].id;

    // Optionally create user account
    if (create_user) {
      if (!username || !password) {
        await client.query("ROLLBACK");
        client.release();
        return res
          .status(400.0)
          .json({ error: "اسم المستخدم وكلمة المرور مطلوبة لإنشاء حساب" });
      }

      const { rows: existingUser } = await client.query(
        "SELECT id FROM users WHERE username = $1",
        [username],
      );
      if (existingUser.length > 0) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400.0).json({ error: "اسم المستخدم موجود مسبقاً" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      await client.query(
        "INSERT INTO users (username, password_hash, role, shareholder_id) VALUES ($1, $2, $3, $4)",
        [username, passwordHash, "USER", shareholderId],
      );
    }

    // Reduce available shares
    await client.query(
      "UPDATE company_settings SET available_shares = available_shares - $1 WHERE id = 1",
      [reqShares],
    );

    // Record share transaction
    const amountBeforeFee = reqShares * Number(settings.share_price);
    const feeAmount = amountBeforeFee * (Number(settings.fee_percentage) / 100);
    const finalAmount = amountBeforeFee + feeAmount;

    await client.query(
      `
            INSERT INTO share_transactions 
            (shareholder_id, sales_user_id, shares_added, purchase_price, current_price_at_transaction, amount_before_fee, fee_percentage, fee_amount, final_amount, transaction_type, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ADMIN_ADJUSTMENT', 'COMPLETED')
        `,
      [
        shareholderId,
        req.user.id,
        reqShares,
        settings.share_price,
        settings.share_price,
        amountBeforeFee,
        settings.fee_percentage,
        feeAmount,
        finalAmount,
      ],
    );

    await client.query("COMMIT");
    client.release();

    res.status(201).json({
      message:
        "تم إضافة المساهم الجديد" +
        (create_user ? " وإنشاء حساب المستخدم" : "") +
        " بنجاح",
    });
  } catch (error) {
    const client = await pool.connect();
    await client.query("ROLLBACK");
    client.release();
    console.error("Add shareholder error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

// Get single shareholder details, history & transactions
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const shareholderId = req.params.id;

    // Authorization check: User can only access their own shareholder profile, Admin can access any
    if (
      req.user.role === "USER" &&
      req.user.shareholder_id !== Number(shareholderId)
    ) {
      return res
        .status(403.0)
        .json({ error: "غير مسموح بالوصول لبيانات مساهم آخر" });
    }

    const { rows: settingsRows } = await pool.query(
      "SELECT * FROM company_settings WHERE id = 1",
    );
    const settings = settingsRows[0];

    const { rows: shRows } = await pool.query(
      `
            SELECT s.*, 
                   (s.current_shares / $1 * 100) AS ownership_percentage,
                   (s.current_shares * $2) AS current_total_value
            FROM shareholders s
            WHERE s.id = $3
        `,
      [settings.total_shares, settings.share_price, shareholderId],
    );

    if (shRows.length === 0) {
      return res.status(404.0).json({ error: "المساهم غير موجود" });
    }

    const shareholder = shRows[0];

    // If user, hide sensitive ID info if required, but prompt says USER can see their own info, admin sees national ID/expiration. Wait, prompt says: "Sensitive identity information such as national ID number and ID expiration date must be visible to ADMIN only."
    if (req.user.role === "USER") {
      delete shareholder.national_id;
      delete shareholder.id_expiration_date;
      delete shareholder.id_card_image_path;
    }

    // Get transactions
    const { rows: transactions } = await pool.query(
      `
            SELECT t.*, u.username as sales_username
            FROM share_transactions t
            LEFT JOIN users u ON t.sales_user_id = u.id
            WHERE t.shareholder_id = $1
            ORDER BY t.created_at DESC
        `,
      [shareholderId],
    );

    res.json({
      shareholder,
      company_settings: {
        total_shares: settings.total_shares,
        share_price: settings.share_price,
      },
      transactions,
    });
  } catch (error) {
    console.error("Get shareholder detail error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

// Edit shareholder information (Admin only)
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const shareholderId = req.params.id;
    const { full_name, phone, national_id, id_expiration_date } = req.body;

    if (!full_name || !phone || !national_id || !id_expiration_date) {
      return res.status(400.0).json({ error: "جميع بيانات المساهم مطلوبة" });
    }

    await pool.query(
      `
            UPDATE shareholders 
            SET full_name = $1, phone = $2, national_id = $3, id_expiration_date = $4
            WHERE id = $5
        `,
      [full_name, phone, national_id, id_expiration_date, shareholderId],
    );

    res.json({ message: "تم تحديث بيانات المساهم بنجاح" });
  } catch (error) {
    console.error("Update shareholder error:", error);
    res
      .status(500.0)
      .json({ error: "خطأ في الخادم الداخلي أو الرقم القومي مستخدم مسبقاً" });
  }
});

// Manual Admin Share Edit (Admin only)
router.post("/:id/adjust-shares", requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const shareholderId = req.params.id;
    const { new_shares } = req.body;

    if (new_shares === undefined || Number(new_shares) < 0) {
      return res.status(400.0).json({ error: "عدد الأسهم الجديدة غير صالح" });
    }

    // Get current shareholder shares
    const { rows: shRows } = await client.query(
      "SELECT * FROM shareholders WHERE id = $1 FOR UPDATE",
      [shareholderId],
    );
    if (shRows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(404.0).json({ error: "المساهم غير موجود" });
    }

    const shareholder = shRows[0];
    const oldShares = Number(shareholder.current_shares);
    const targetShares = Number(new_shares);
    const difference = targetShares - oldShares;

    if (difference === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(400)
        .json({ error: "عدد الأسهم الجديد يطابق العدد الحالي بالفعل" });
    }

    // Get company settings for current share price & fee
    const { rows: settingsRows } = await client.query(
      "SELECT * FROM company_settings WHERE id = 1 FOR UPDATE",
    );
    const settings = settingsRows[0];

    // If shares increased, check if available shares is sufficient
    if (difference > 0) {
      if (Number(settings.available_shares) < difference) {
        await client.query("ROLLBACK");
        client.release();
        return res
          .status(400.0)
          .json({ error: "عدد الأسهم المتاحة غير كافي لهذا التعديل" });
      }
      // Reduce available shares
      await client.query(
        "UPDATE company_settings SET available_shares = available_shares - $1 WHERE id = 1",
        [difference],
      );
    } else {
      // Shares decreased, add back to available shares
      const absDiff = Math.abs(difference);
      await client.query(
        "UPDATE company_settings SET available_shares = available_shares + $1 WHERE id = 1",
        [absDiff],
      );
    }

    // Update shareholder shares
    const now = new Date();
    const firstInv = shareholder.first_investment_date || now;
    await client.query(
      `
            UPDATE shareholders 
            SET current_shares = $1, 
                first_investment_date = $2, 
                last_transaction_date = $3
            WHERE id = $4
        `,
      [targetShares, firstInv, now, shareholderId],
    );

    // Record in share transactions
    const amountBeforeFee = Math.abs(difference) * Number(settings.share_price);
    const feeAmount = amountBeforeFee * (Number(settings.fee_percentage) / 100);
    const finalAmount = amountBeforeFee + feeAmount;

    await client.query(
      `
            INSERT INTO share_transactions 
            (shareholder_id, sales_user_id, shares_added, purchase_price, current_price_at_transaction, amount_before_fee, fee_percentage, fee_amount, final_amount, transaction_type, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ADMIN_ADJUSTMENT', 'COMPLETED')
        `,
      [
        shareholderId,
        req.user.id,
        difference,
        settings.share_price,
        settings.share_price,
        amountBeforeFee,
        settings.fee_percentage,
        feeAmount,
        finalAmount,
      ],
    );

    await client.query("COMMIT");
    client.release();

    res.json({ message: "تم تعديل الأسهم وتحديث السجل بنجاح" });
  } catch (error) {
    const client = await pool.connect();
    await client.query("ROLLBACK");
    client.release();
    console.error("Adjust shares error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

export default router;
