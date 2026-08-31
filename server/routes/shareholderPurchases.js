import express from 'express';
import pool from '../db.js';
import { requireAdmin, authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get purchase requests (Shareholder: own, Admin: all)
router.get('/', authenticateToken, async (req, res) => {
    try {
        let sql = `
            SELECT spr.*, sh.full_name as shareholder_name, sh.phone, sh.national_id
            FROM shareholder_purchase_requests spr
            LEFT JOIN shareholders sh ON spr.shareholder_id = sh.id
        `;
        let params = [];

        if (req.user.role === 'USER') {
            sql += ' WHERE spr.shareholder_id = ?';
            params.push(req.user.shareholder_id);
        } else if (req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'صلاحيات غير كافية' });
        }

        sql += ' ORDER BY spr.created_at DESC';

        const [requests] = await pool.query(sql, params);
        res.json(requests);
    } catch (error) {
        console.error('Get shareholder purchases error:', error);
        res.status(500).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Create purchase request (Shareholder only)
router.post('/', authenticateToken, async (req, res) => {
    if (req.user.role !== 'USER') {
        return res.status(403).json({ error: 'صلاحيات غير كافية للمستخدمين' });
    }

    try {
        const { requested_shares } = req.body;
        const shareholderId = req.user.shareholder_id;

        if (!requested_shares || Number(requested_shares) <= 0) {
            return res.status(400).json({ error: 'عدد الأسهم المطلوبة غير صالح' });
        }

        const [settingsRows] = await pool.query('SELECT share_price, fee_percentage FROM company_settings WHERE id = 1');
        const settings = settingsRows[0];
        const reqShares = Number(requested_shares);
        const sharePrice = Number(settings.share_price);
        const feePercentage = Number(settings.fee_percentage);

        const amountBeforeFee = reqShares * sharePrice;
        const feeAmount = amountBeforeFee * (feePercentage / 100);
        const finalAmount = amountBeforeFee + feeAmount;

        await pool.query(`
            INSERT INTO shareholder_purchase_requests 
            (shareholder_id, requested_shares, share_price, fee_percentage, amount_before_fee, fee_amount, final_amount, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')
        `, [shareholderId, reqShares, sharePrice, feePercentage, amountBeforeFee, feeAmount, finalAmount]);

        res.status(201).json({ message: 'تم إنشاء طلب الشراء بنجاح' });
    } catch (error) {
        console.error('Create purchase request error:', error);
        res.status(500).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

export default router;
