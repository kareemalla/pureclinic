import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shareholder_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

export async function initializeDatabase() {
    try {
        // Test connection
        const connection = await pool.getConnection();
        console.log('Database connected successfully.');

        // Check if purchase requests table exists
        await connection.query(`
            CREATE TABLE IF NOT EXISTS shareholder_purchase_requests (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                shareholder_id INT NOT NULL,
                requested_shares DECIMAL(15, 4) NOT NULL,
                share_price DECIMAL(15, 2) NOT NULL,
                fee_percentage DECIMAL(5, 2) NOT NULL,
                amount_before_fee DECIMAL(15, 2) NOT NULL,
                fee_amount DECIMAL(15, 2) NOT NULL,
                final_amount DECIMAL(15, 2) NOT NULL,
                status VARCHAR(20) DEFAULT 'PENDING',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (shareholder_id) REFERENCES shareholders(id)
            )
        `);

        // Check if admin user exists, if not seed default admin and sales
        const [users] = await connection.query('SELECT * FROM users WHERE role = ?', ['ADMIN']);
        if (users.length === 0) {
            console.log('Seeding default ADMIN and SALES accounts...');
            const adminHash = await bcrypt.hash('admin123', 10);
            const salesHash = await bcrypt.hash('sales123', 10);

            await connection.query(
                'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
                ['admin', adminHash, 'ADMIN']
            );
            await connection.query(
                'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
                ['sales1', salesHash, 'SALES']
            );
            console.log('Default accounts seeded: admin / admin123, sales1 / sales123');
        }

        connection.release();
    } catch (error) {
        console.error('Database connection/initialization error:', error.message);
        console.log('Please ensure MySQL is running and database "shareholder_db" is created.');
    }
}

export default pool;
