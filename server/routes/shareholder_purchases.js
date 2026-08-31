import express from 'express';
import pool from '../db.js';
import { requireAdmin, authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Calculator API (Matches Sales page logic)
router.get('/calculator', authenticateToken, async (req, res) => {
    try {
        const requestedShares = Number(req.query.shares || 0);
        if (requestedShares < 0) return res.status(400).json({ error: 'عدد الأسهم غير صالح' });

        const [settingsRows] = await pool.query('SELECT share_price, fee_percentage FROM company_settings WHERE id = 1');
        const settings = settingsRows[0];

        const amountBeforeFee = requestedShares * Number(settings.share_price);
        const feeAmount = amountBeforeFee * (Number(settings.fee_percentage) / 100);
        const finalAmount = amountBeforeFee + feeAmount;

        res.json({
            share_price: settings.share_price,
            fee_percentage: settings.fee_percentage,
            amount_before_fee: amountBeforeFee,
            fee_amount: feeAmount,
            final_amount: finalAmount
        });
    } catch (error) {
        console.error('Calculator error:', error);
        res.status(500).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Get purchase requests (Shareholder: own, Admin: all)
router.get('/', authenticateToken, async (req, res) => {
    try {
        let sql = `
            SELECT spr.*, sh.full_name as shareholder_name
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

// Approve purchase request (Admin only)
router.post('/:id/approve', requireAdmin, async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const requestId = req.params.id;

        const [reqRows] = await connection.query('SELECT * FROM shareholder_purchase_requests WHERE id = ? FOR UPDATE', [requestId]);
        if (reqRows.length === 0) {
            await connection.rollback();
            connection.release();
            return res.status(404).json({ error: 'طلب الشراء غير موجود' });
        }

        const purchaseRequest = reqRows[0];
        if (purchaseRequest.status !== 'PENDING') {
            await connection.rollback();
            connection.release();
            return res.status(400).json({ error: 'هذا الطلب تم التعامل معه بالفعل.' });
        }

        // Add shares to shareholder
        const [shRows] = await connection.query('SELECT current_shares FROM shareholders WHERE id = ? FOR UPDATE', [purchaseRequest.shareholder_id]);
        if (shRows.length === 0) {
            await connection.rollback();
            connection.release();
            return res.status(404).json({ error: 'المساهم غير موجود' });
        }

        const reqShares = Number(purchaseRequest.requested_shares);
        const newShares = Number(shRows[0].current_shares) + reqShares;

        await connection.query('UPDATE shareholders SET current_shares = ?, last_transaction_date = NOW() WHERE id = ?', [newShares, purchaseRequest.shareholder_id]);

        // Reduce company available shares
        await connection.query('UPDATE company_settings SET available_shares = available_shares - ? WHERE id = 1', [reqShares]);

        // Record transaction (matching existing PURCHASE transaction pattern with all financial fields)
        await connection.query(`
            INSERT INTO share_transactions 
            (shareholder_id, sales_user_id, shares_added, purchase_price, current_price_at_transaction, amount_before_fee, fee_percentage, fee_amount, final_amount, transaction_type, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PURCHASE', 'COMPLETED')
        `, [
            purchaseRequest.shareholder_id,
            null, // No sales user for direct shareholder purchase
            reqShares,
            purchaseRequest.share_price,
            purchaseRequest.share_price,
            purchaseRequest.amount_before_fee,
            purchaseRequest.fee_percentage,
            purchaseRequest.fee_amount,
            purchaseRequest.final_amount
        ]);

        // Approve request
        await connection.query('UPDATE shareholder_purchase_requests SET status = ?, updated_at = NOW() WHERE id = ?', ['APPROVED', requestId]);

        await connection.commit();
        connection.release();

        res.json({ success: true, message: 'تم اعتماد الطلب بنجاح' });
    } catch (error) {
        await connection.rollback();
        connection.release();
        console.error('Approve purchase error:', error);
        res.status(500).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Reject purchase request (Admin only)
router.post('/:id/reject', requireAdmin, async (req, res) => {
    try {
        const requestId = req.params.id;
        const [rows] = await pool.query('UPDATE shareholder_purchase_requests SET status = ?, updated_at = NOW() WHERE id = ? AND status = "PENDING"', ['REJECTED', requestId]);
        
        if (rows.affectedRows === 0) return res.status(400).json({ error: 'لا يمكن رفض هذا الطلب' });
        
        res.json({ success: true, message: 'تم رفض طلب الشراء' });
    } catch (error) {
        console.error('Reject purchase error:', error);
        res.status(500).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

export default router;
