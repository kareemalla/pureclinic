import express from "express";
import pool from "../db.js";
import { requireAdmin, authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Get Company Settings
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM company_settings WHERE id = 1",
    );
    if (rows.length === 0) {
      return res.status(404.0).json({ error: "إعدادات الشركة غير موجودة" });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error("Get settings error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

// Update Company Settings (Admin Only)
router.put("/", requireAdmin, async (req, res) => {
  try {
    const { total_shares, available_shares, share_price, fee_percentage } =
      req.body;

    if (
      total_shares === undefined ||
      available_shares === undefined ||
      share_price === undefined ||
      fee_percentage === undefined
    ) {
      return res
        .status(400.0)
        .json({ error: "جميع حقول إعدادات الشركة مطلوبة" });
    }

    if (Number(available_shares) > Number(total_shares)) {
      return res
        .status(400.0)
        .json({ error: "الأسهم المتاحة لا يمكن أن تتجاوز إجمالي أسهم الشركة" });
    }

    if (
      Number(available_shares) < 0 ||
      Number(total_shares) <= 0 ||
      Number(share_price) < 0 ||
      Number(fee_percentage) < 0
    ) {
      return res.status(400.0).json({ error: "قيم غير صالحة للأرقام" });
    }

    await pool.query(
      "UPDATE company_settings SET total_shares = $1, available_shares = $2, share_price = $3, fee_percentage = $4 WHERE id = 1",
      [total_shares, available_shares, share_price, fee_percentage],
    );

    const { rows: updated } = await pool.query(
      "SELECT * FROM company_settings WHERE id = 1",
    );
    res.json({
      message: "تم تحديث إعدادات الشركة بنجاح",
      settings: updated[0],
    });
  } catch (error) {
    console.error("Update settings error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

export default router;
