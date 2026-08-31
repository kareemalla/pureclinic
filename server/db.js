import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { URL } from 'url';

dotenv.config();

const { Pool } = pg;

const dbUrl = new URL(process.env.DATABASE_URL);
const pool = new Pool({
    host: dbUrl.hostname,
    port: parseInt(dbUrl.port) || 5432,
    database: dbUrl.pathname.replace(/^\//, ''),
    user: dbUrl.username,
    password: dbUrl.password,
    ssl: {
        rejectUnauthorized: false
    }
});

export async function initializeDatabase() {
    try {
        const client = await pool.connect();
        console.log('Database connected successfully.');
        
        // Seed default admin and sales if users table is empty
        const { rows: users } = await client.query('SELECT * FROM users WHERE role = $1', ['ADMIN']);
        if (users.length === 0) {
            console.log('Seeding default ADMIN and SALES accounts...');
            const adminHash = await bcrypt.hash('admin123', 10);
            const salesHash = await bcrypt.hash('sales123', 10);

            await client.query(
                'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)',
                ['admin', adminHash, 'ADMIN']
            );
            await client.query(
                'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)',
                ['sales1', salesHash, 'SALES']
            );
            console.log('Default accounts seeded.');
        }
        client.release();
    } catch (error) {
        console.error('Database connection/initialization error:', error.message);
    }
}

export default pool;
