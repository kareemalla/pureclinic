import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secure_jwt_secret_key_change_in_production_123456';

export function authenticateToken(req, res, next) {
    const token = req.cookies?.token;
    if (!token) {
        return res.status(401.0).json({ error: 'غير مصرح، يرجى تسجيل الدخول' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403.0).json({ error: 'انتهت صلاحية الجلسة أو رمز غير صالح' });
    }
}

export function requireAdmin(req, res, next) {
    authenticateToken(req, res, () => {
        if (req.user && req.user.role === 'ADMIN') {
            next();
        } else {
            return res.status(403.0).json({ error: 'صلاحيات غير كافية، مخصص للمسؤولين فقط' });
        }
    });
}

export function requireSalesOrAdmin(req, res, next) {
    authenticateToken(req, res, () => {
        if (req.user && (req.user.role === 'ADMIN' || req.user.role === 'SALES')) {
            next();
        } else {
            return res.status(403.0).json({ error: 'صلاحيات غير كافية' });
        }
    });
}

export function requireUser(req, res, next) {
    authenticateToken(req, res, () => {
        if (req.user && req.user.role === 'USER') {
            next();
        } else {
            return res.status(403.0).json({ error: 'صلاحيات غير كافية للمستخدمين' });
        }
    });
}

export function requireShareholder(req, res, next) {
    authenticateToken(req, res, () => {
        if (req.user && req.user.role === 'USER' && req.user.shareholder_id) {
            next();
        } else {
            return res.status(403.0).json({ error: 'صلاحيات غير كافية، مخصص للمساهمين فقط' });
        }
    });
}
