import express from 'express';
import pool from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get ID Expirations status (Admin only) with search
router.get('/', requireAdmin, async (req, res) => {
    try {
        const { search } = req.query;
        const [settingsRows] = await pool.query('SELECT * FROM company_settings WHERE id = 1');
        const settings = settingsRows[0];

        let sql = `
            SELECT s.*, 
                   (s.current_shares / ? * 100) AS ownership_percentage,
                   (s.current_shares * ?) AS current_total_value,
                   DATEDIFF(s.id_expiration_date, CURDATE()) AS days_remaining
            FROM shareholders s
        `;
        let params = [settings.total_shares, settings.share_price];

        if (search) {
            sql += ` WHERE s.full_name LIKE ? OR s.phone LIKE ? OR s.national_id LIKE ? OR CAST(s.id AS CHAR) LIKE ?`;
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        sql += ' ORDER BY s.id_expiration_date ASC';

        const [shareholders] = await pool.query(sql, params);

        const evaluated = shareholders.map(sh => {
            let status = 'VALID';
            if (sh.days_remaining < 0) {
                status = 'EXPIRED';
            } else if (sh.days_remaining <= 30) {
                status = 'EXPIRING SOON';
            }
            return {
                ...sh,
                id_status: status
            };
        });

        res.json(evaluated);
    } catch (error) {
        console.error('Get expirations error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

export default router;
