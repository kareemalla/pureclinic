import express from "express";
import pool from "../db.js";
import { requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// Get ID Expirations status (Admin only) with search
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
                   (s.current_shares * $2) AS current_total_value,
                   (s.id_expiration_date - CURRENT_DATE) AS days_remaining
            FROM shareholders s
        `;
    let params = [settings.total_shares, settings.share_price];

    if (search) {
      sql += ` WHERE s.full_name LIKE $3 OR s.phone LIKE $4 OR s.national_id LIKE $5 OR CAST(s.id AS TEXT) LIKE $6`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    sql += " ORDER BY s.id_expiration_date ASC";

    const { rows: shareholders } = await pool.query(sql, params);

    const evaluated = shareholders.map((sh) => {
      let status = "VALID";
      if (sh.days_remaining < 0) {
        status = "EXPIRED";
      } else if (sh.days_remaining <= 30) {
        status = "EXPIRING SOON";
      }
      return {
        ...sh,
        id_status: status,
      };
    });

    res.json(evaluated);
  } catch (error) {
    console.error("Get expirations error:", error);
    res.status(500.0).json({ error: "خطأ في الخادم الداخلي" });
  }
});

export default router;
