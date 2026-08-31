import express from 'express';
import pool from '../db.js';
import { requireSalesOrAdmin, requireAdmin, authenticateToken } from '../middleware/auth.js';
import { uploadIdCard } from '../middleware/upload.js';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// 1. Share Calculator (Any authenticated user - Sales, Admin, or Shareholder)
router.get('/calculator', authenticateToken, async (req, res) => {
    try {
        const requestedShares = Number(req.query.shares || 0);
        if (requestedShares < 0) {
            return res.status(400.0).json({ error: 'عدد الأسهم غير صالح' });
        }

        const [settingsRows] = await pool.query('SELECT * FROM company_settings WHERE id = 1');
        const settings = settingsRows[0];

        const amountBeforeFee = requestedShares * Number(settings.share_price);
        const feeAmount = amountBeforeFee * (Number(settings.fee_percentage) / 100);
        const finalAmount = amountBeforeFee + feeAmount;
        const ownershipPercentage = settings.total_shares > 0 ? (requestedShares / Number(settings.total_shares)) * 100 : 0;

        res.json({
            requested_shares: requestedShares,
            total_company_shares: settings.total_shares,
            available_shares: settings.available_shares,
            share_price: settings.share_price,
            fee_percentage: settings.fee_percentage,
            amount_before_fee: amountBeforeFee,
            fee_amount: feeAmount,
            final_amount: finalAmount,
            ownership_percentage: ownershipPercentage
        });
    } catch (error) {
        console.error('Calculator error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// 2. Create Payment Request (Sales role)
router.post('/payment-requests', requireSalesOrAdmin, uploadIdCard.single('id_card_image'), async (req, res) => {
    try {
        const {
            customer_name,
            phone,
            national_id,
            id_expiration_date,
            requested_shares,
            existing_shareholder_id
        } = req.body;

        if (!requested_shares || Number(requested_shares) <= 0) {
            if (req.file) fs.unlinkSync(req.file.path);
            return res.status(400.0).json({ error: 'عدد الأسهم المطلوبة غير صالح' });
        }

        if (!req.file) {
            return res.status(400.0).json({ error: 'صورة بطاقة الرقم القومي مطلوبة' });
        }

        // Get current company settings
        const [settingsRows] = await pool.query('SELECT * FROM company_settings WHERE id = 1');
        const settings = settingsRows[0];

        const reqSharesNum = Number(requested_shares);

        // Validate available shares
        if (reqSharesNum > Number(settings.available_shares)) {
            fs.unlinkSync(req.file.path);
            return res.status(400.0).json({ error: 'عدد الأسهم المطلوبة أكبر من الأسهم المتاحة.' });
        }

        let name = customer_name;
        let ph = phone;
        let natId = national_id;
        let idExp = id_expiration_date;

        if (existing_shareholder_id) {
            const [shRows] = await pool.query('SELECT * FROM shareholders WHERE id = ?', [existing_shareholder_id]);
            if (shRows.length > 0) {
                name = shRows[0].full_name;
                ph = shRows[0].phone;
                natId = shRows[0].national_id;
                idExp = shRows[0].id_expiration_date;
            }
        }

        if (!name || !ph || !natId || !idExp) {
            fs.unlinkSync(req.file.path);
            return res.status(400.0).json({ error: 'بيانات العميل غير مكتملة' });
        }

        // Server-side calculation preserving current share price and fee percentage at request creation
        const sharePrice = Number(settings.share_price);
        const feePercentage = Number(settings.fee_percentage);
        const amountBeforeFee = reqSharesNum * sharePrice;
        const feeAmount = amountBeforeFee * (feePercentage / 100);
        const finalAmount = amountBeforeFee + feeAmount;
        const ownershipPercentage = Number(settings.total_shares) > 0 ? (reqSharesNum / Number(settings.total_shares)) * 100 : 0;

        await pool.query(`
            INSERT INTO payment_requests 
            (customer_name, phone, national_id, id_expiration_date, id_card_image_path, requested_shares, share_price, fee_percentage, amount_before_fee, fee_amount, final_amount, ownership_percentage, sales_user_id, existing_shareholder_id, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
        `, [
            name,
            ph,
            natId,
            idExp,
            req.file.path,
            reqSharesNum,
            sharePrice,
            feePercentage,
            amountBeforeFee,
            feeAmount,
            finalAmount,
            ownershipPercentage,
            req.user.id,
            existing_shareholder_id || null
        ]);

        res.json({ message: 'تم إنشاء طلب الدفع بنجاح وهو قيد الانتظار' });
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        console.error('Create payment request error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// 3. List Payment Requests (Admin sees all, Sales sees own)
router.get('/payment-requests', authenticateToken, async (req, res) => {
    try {
        let query = `
            SELECT pr.*, u.username as sales_username, sh.full_name as existing_shareholder_name
            FROM payment_requests pr
            LEFT JOIN users u ON pr.sales_user_id = u.id
            LEFT JOIN shareholders sh ON pr.existing_shareholder_id = sh.id
        `;
        let params = [];

        if (req.user.role === 'SALES') {
            query += ' WHERE pr.sales_user_id = ?';
            params.push(req.user.id);
        } else if (req.user.role !== 'ADMIN') {
            return res.status(403.0).json({ error: 'صلاحيات غير كافية' });
        }

        query += ' ORDER BY pr.created_at DESC';

        const [requests] = await pool.query(query, params);
        res.json(requests);
    } catch (error) {
        console.error('List payment requests error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// 4. Get Single Payment Request
router.get('/payment-requests/:id', authenticateToken, async (req, res) => {
    try {
        const requestId = req.params.id;
        const [rows] = await pool.query(`
            SELECT pr.*, u.username as sales_username 
            FROM payment_requests pr
            LEFT JOIN users u ON pr.sales_user_id = u.id
            WHERE pr.id = ?
        `, [requestId]);

        if (rows.length === 0) {
            return res.status(404.0).json({ error: 'طلب الدفع غير موجود' });
        }

        const request = rows[0];

        if (req.user.role === 'SALES' && request.sales_user_id !== req.user.id) {
            return res.status(403.0).json({ error: 'غير مصرح بالوصول لهذا الطلب' });
        }

        // If user is sales, mask ID image path or handle appropriately (Admin only can view ID image file)
        if (req.user.role === 'SALES') {
            delete request.id_card_image_path;
        }

        res.json(request);
    } catch (error) {
        console.error('Get payment request error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// 5. View ID Card Image (Admin only)
router.get('/payment-requests/:id/image', requireAdmin, async (req, res) => {
    try {
        const requestId = req.params.id;
        const [rows] = await pool.query('SELECT id_card_image_path FROM payment_requests WHERE id = ?', [requestId]);

        if (rows.length === 0 || !rows[0].id_card_image_path) {
            return res.status(404.0).json({ error: 'الصورة غير موجودة' });
        }

        const imagePath = rows[0].id_card_image_path;
        if (!fs.existsSync(imagePath)) {
            return res.status(404.0).json({ error: 'ملف الصورة غير موجود على الخادم' });
        }

        res.sendFile(path.resolve(imagePath));
    } catch (error) {
        console.error('Get ID image error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// 6. Approve Payment Request (Admin only)
router.post('/payment-requests/:id/approve', requireAdmin, async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const requestId = req.params.id;

        // Get payment request with lock
        const [reqRows] = await connection.query('SELECT * FROM payment_requests WHERE id = ? FOR UPDATE', [requestId]);
        if (reqRows.length === 0) {
            await connection.rollback();
            connection.release();
            return res.status(404.0).json({ error: 'طلب الدفع غير موجود' });
        }

        const paymentRequest = reqRows[0];

        if (paymentRequest.status !== 'PENDING') {
            await connection.rollback();
            connection.release();
            return res.status(400.0).json({ error: 'هذا الطلب تم التعامل معه بالفعل.' });
        }

        // Get current company settings with lock
        const [settingsRows] = await connection.query('SELECT * FROM company_settings WHERE id = 1 FOR UPDATE');
        const settings = settingsRows[0];

        const reqShares = Number(paymentRequest.requested_shares);

        // Validate available shares again
        if (reqShares > Number(settings.available_shares)) {
            await connection.rollback();
            connection.release();
            return res.status(400.0).json({ error: 'لا يمكن تأكيد الطلب لأن عدد الأسهم المتاحة تغير.' });
        }

        let shareholderId = paymentRequest.existing_shareholder_id;
        const now = new Date();

        if (shareholderId) {
            // Update existing shareholder
            const [shRows] = await connection.query('SELECT * FROM shareholders WHERE id = ? FOR UPDATE', [shareholderId]);
            if (shRows.length === 0) {
                await connection.rollback();
                connection.release();
                return res.status(404.0).json({ error: 'المساهم المرتبط غير موجود' });
            }
            const shareholder = shRows[0];
            const newShares = Number(shareholder.current_shares) + reqShares;
            const firstInv = shareholder.first_investment_date || now;

            await connection.query(`
                UPDATE shareholders 
                SET current_shares = ?, first_investment_date = ?, last_transaction_date = ?
                WHERE id = ?
            `, [newShares, firstInv, now, shareholderId]);
        } else {
            // Check if shareholder with national_id already exists
            const [existingSh] = await connection.query('SELECT id FROM shareholders WHERE national_id = ?', [paymentRequest.national_id]);
            if (existingSh.length > 0) {
                shareholderId = existingSh[0].id;
                const [shRows] = await connection.query('SELECT * FROM shareholders WHERE id = ? FOR UPDATE', [shareholderId]);
                const shareholder = shRows[0];
                const newShares = Number(shareholder.current_shares) + reqShares;
                const firstInv = shareholder.first_investment_date || now;

                await connection.query(`
                    UPDATE shareholders 
                    SET current_shares = ?, first_investment_date = ?, last_transaction_date = ?
                    WHERE id = ?
                `, [newShares, firstInv, now, shareholderId]);
            } else {
                // Create new shareholder profile
                const [result] = await connection.query(`
                    INSERT INTO shareholders 
                    (full_name, phone, national_id, id_expiration_date, current_shares, first_investment_date, last_transaction_date)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `, [
                    paymentRequest.customer_name,
                    paymentRequest.phone,
                    paymentRequest.national_id,
                    paymentRequest.id_expiration_date,
                    reqShares,
                    now,
                    now
                ]);
                shareholderId = result.insertId;
            }
        }

        // Reduce available shares
        await connection.query('UPDATE company_settings SET available_shares = available_shares - ? WHERE id = 1', [reqShares]);

        // Record share transaction preserving historical share price and fee percentage
        await connection.query(`
            INSERT INTO share_transactions 
            (shareholder_id, sales_user_id, shares_added, purchase_price, current_price_at_transaction, amount_before_fee, fee_percentage, fee_amount, final_amount, transaction_type, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PURCHASE', 'COMPLETED')
        `, [
            shareholderId,
            paymentRequest.sales_user_id,
            reqShares,
            paymentRequest.share_price,
            settings.share_price,
            paymentRequest.amount_before_fee,
            paymentRequest.fee_percentage,
            paymentRequest.fee_amount,
            paymentRequest.final_amount
        ]);

        // Mark payment request as APPROVED
        await connection.query('UPDATE payment_requests SET status = ? WHERE id = ?', ['APPROVED', requestId]);

        // Delete temporary ID image from server
        if (paymentRequest.id_card_image_path && fs.existsSync(paymentRequest.id_card_image_path)) {
            fs.unlinkSync(paymentRequest.id_card_image_path);
        }

        await connection.commit();
        connection.release();

        res.json({ message: 'تم تأكيد طلب الدفع بنجاح وتحديث أسهم المساهم' });
    } catch (error) {
        await connection.rollback();
        connection.release();
        console.error('Approve payment request error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// 7. Reject Payment Request (Admin only)
router.post('/payment-requests/:id/reject', requireAdmin, async (req, res) => {
    try {
        const requestId = req.params.id;
        const [rows] = await pool.query('SELECT * FROM payment_requests WHERE id = ?', [requestId]);

        if (rows.length === 0) {
            return res.status(404.0).json({ error: 'طلب الدفع غير موجود' });
        }

        const paymentRequest = rows[0];

        if (paymentRequest.status !== 'PENDING') {
            return res.status(400.0).json({ error: 'هذا الطلب تم التعامل معه بالفعل.' });
        }

        // Mark as REJECTED
        await pool.query('UPDATE payment_requests SET status = ? WHERE id = ?', ['REJECTED', requestId]);

        // Delete ID image immediately
        if (paymentRequest.id_card_image_path && fs.existsSync(paymentRequest.id_card_image_path)) {
            fs.unlinkSync(paymentRequest.id_card_image_path);
        }

        res.json({ message: 'تم رفض طلب الدفع وحذف صورة البطاقة' });
    } catch (error) {
        console.error('Reject payment request error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

export default router;
