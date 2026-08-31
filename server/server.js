import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { initializeDatabase } from './db.js';

import authRoutes from './routes/auth.js';
import settingsRoutes from './routes/settings.js';
import shareholdersRoutes from './routes/shareholders.js';
import shareholderPurchasesRoutes from './routes/shareholder_purchases.js';
import usersRoutes from './routes/users.js';
import salesRoutes from './routes/sales.js';
import expirationsRoutes from './routes/expirations.js';
import reportsRoutes from './routes/reports.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS setup
const allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        // Allow localhost
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        // Allow any LAN IP on port 5173
        // Example: http://192.168.1.13:5173
        const lanOriginRegex = /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:5173$/;
        if (lanOriginRegex.test(origin)) {
            return callback(null, true);
        }

        // Allow ngrok-free.dev
        if (origin.endsWith('.ngrok-free.app')) {
            return callback(null, true);
        }

        callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/shareholders', shareholdersRoutes);
app.use('/api/shareholder-purchases', shareholderPurchasesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/expirations', expirationsRoutes);
app.use('/api/reports', reportsRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date() });
});

// Start server and initialize DB
app.listen(PORT, '0.0.0.0', async () => {
    console.log(`Server is running on port ${PORT}`);
    await initializeDatabase();
});
