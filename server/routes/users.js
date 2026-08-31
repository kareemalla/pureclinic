import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all users (Admin only) with search
router.get('/', requireAdmin, async (req, res) => {
    try {
        const { search } = req.query;

        let sql = `
            SELECT u.id, u.username, u.role, u.shareholder_id, u.created_at, s.full_name as shareholder_name, s.phone, s.national_id
            FROM users u
            LEFT JOIN shareholders s ON u.shareholder_id = s.id
        `;
        let params = [];

        if (search) {
            sql += ` WHERE u.username LIKE ? OR s.full_name LIKE ? OR s.phone LIKE ? OR s.national_id LIKE ? OR CAST(s.id AS CHAR) LIKE ?`;
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
        }

        sql += ' ORDER BY u.created_at DESC';

        const [users] = await pool.query(sql, params);
        res.json(users);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Create user account (Admin only)
router.post('/', requireAdmin, async (req, res) => {
    try {
        const { username, password, role, shareholder_id } = req.body;

        if (!username || !password || !role) {
            return res.status(400.0).json({ error: 'اسم المستخدم، كلمة المرور، والدور مطلوبة' });
        }

        if (!['ADMIN', 'USER', 'SALES'].includes(role)) {
            return res.status(400.0).json({ error: 'دور غير صالح' });
        }

        const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
        if (existing.length > 0) {
            return res.status(400.0).json({ error: 'اسم المستخدم موجود مسبقاً' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await pool.query(
            'INSERT INTO users (username, password_hash, role, shareholder_id) VALUES (?, ?, ?, ?)',
            [username, passwordHash, role, shareholder_id || null]
        );

        res.json({ message: 'تم إنشاء الحساب بنجاح' });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Edit user account (Admin only)
router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const userId = req.params.id;
        const { username, password, role, shareholder_id } = req.body;

        if (!username || !role) {
            return res.status(400.0).json({ error: 'اسم المستخدم والدور مطلوبان' });
        }

        if (password) {
            const passwordHash = await bcrypt.hash(password, 10);
            await pool.query(
                'UPDATE users SET username = ?, password_hash = ?, role = ?, shareholder_id = ? WHERE id = ?',
                [username, passwordHash, role, shareholder_id || null, userId]
            );
        } else {
            await pool.query(
                'UPDATE users SET username = ?, role = ?, shareholder_id = ? WHERE id = ?',
                [username, role, shareholder_id || null, userId]
            );
        }

        res.json({ message: 'تم تحديث الحساب بنجاح' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Delete user account (Admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const userId = req.params.id;
        
        // Prevent deleting self or last admin if needed, but simple delete is fine
        await pool.query('DELETE FROM users WHERE id = ?', [userId]);
        res.json({ message: 'تم حذف الحساب بنجاح' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

export default router;
