import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secure_jwt_secret_key_change_in_production_123456';

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400.0).json({ error: 'اسم المستخدم وكلمة المرور مطلوبان' });
        }

        const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
        if (rows.length === 0) {
            return res.status(401.0).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401.0).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
        }

        const tokenPayload = {
            id: user.id,
            username: user.username,
            role: user.role,
            shareholder_id: user.shareholder_id
        };

        const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '1d' });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000 // 1 day
        });

        res.json({
            message: 'تم تسجيل الدخول بنجاح',
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                shareholder_id: user.shareholder_id
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Logout
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'تم تسجيل الخروج بنجاح' });
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT id, username, role, shareholder_id FROM users WHERE id = ?', [req.user.id]);
        if (rows.length === 0) {
            return res.status(404.0).json({ error: 'المستخدم غير موجود' });
        }
        res.json({ user: rows[0] });
    } catch (error) {
        console.error('Auth me error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

// Change Password
router.put('/change-password', authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400.0).json({ error: 'كلمة المرور الحالية والجديدة مطلوبتان' });
        }

        const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
        const user = rows[0];

        const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isMatch) {
            return res.status(400.0).json({ error: 'كلمة المرور الحالية غير صحيحة' });
        }

        const newHash = await bcrypt.hash(newPassword, 10);
        await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

        res.json({ message: 'تم تغيير كلمة المرور بنجاح' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500.0).json({ error: 'خطأ في الخادم الداخلي' });
    }
});

export default router;
