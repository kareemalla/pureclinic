-- Database schema for Shareholder & Company Shares Management System

CREATE DATABASE IF NOT EXISTS shareholder_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shareholder_db;

-- 1. Company Settings Table (Single row configuration)
CREATE TABLE IF NOT EXISTS company_settings (
    id INT PRIMARY KEY DEFAULT 1,
    total_shares BIGINT NOT NULL DEFAULT 1000000,
    available_shares BIGINT NOT NULL DEFAULT 700000,
    share_price DECIMAL(12,2) NOT NULL DEFAULT 100.00,
    fee_percentage DECIMAL(5,2) NOT NULL DEFAULT 5.00,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default settings row if not exists
INSERT IGNORE INTO company_settings (id, total_shares, available_shares, share_price, fee_percentage) 
VALUES (1, 1000000, 700000, 100.00, 5.00);

-- 2. Shareholders Profile Information Table
CREATE TABLE IF NOT EXISTS shareholders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    national_id VARCHAR(50) UNIQUE NOT NULL,
    id_expiration_date DATE NOT NULL,
    id_card_image_path VARCHAR(255) NULL,
    current_shares DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    first_investment_date DATETIME NULL,
    last_transaction_date DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Users / Authentication Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'USER', 'SALES') NOT NULL,
    shareholder_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (shareholder_id) REFERENCES shareholders(id) ON DELETE SET NULL
);

-- 4. Share Transactions Table (Recording all actual transactions & adjustments)
CREATE TABLE IF NOT EXISTS share_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shareholder_id INT NOT NULL,
    sales_user_id INT NULL,
    shares_added DECIMAL(15,4) NOT NULL,
    purchase_price DECIMAL(12,2) NOT NULL,
    current_price_at_transaction DECIMAL(12,2) NOT NULL,
    amount_before_fee DECIMAL(15,2) NOT NULL,
    fee_percentage DECIMAL(5,2) NOT NULL,
    fee_amount DECIMAL(15,2) NOT NULL,
    final_amount DECIMAL(15,2) NOT NULL,
    transaction_type ENUM('PURCHASE', 'ADMIN_ADJUSTMENT') NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'COMPLETED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shareholder_id) REFERENCES shareholders(id) ON DELETE CASCADE,
    FOREIGN KEY (sales_user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 5. Payment Requests Table
CREATE TABLE IF NOT EXISTS payment_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    national_id VARCHAR(50) NOT NULL,
    id_expiration_date DATE NOT NULL,
    id_card_image_path VARCHAR(255) NOT NULL,
    requested_shares DECIMAL(15,4) NOT NULL,
    share_price DECIMAL(12,2) NOT NULL,
    fee_percentage DECIMAL(5,2) NOT NULL,
    amount_before_fee DECIMAL(15,2) NOT NULL,
    fee_amount DECIMAL(15,2) NOT NULL,
    final_amount DECIMAL(15,2) NOT NULL,
    ownership_percentage DECIMAL(10,6) NOT NULL,
    sales_user_id INT NULL,
    existing_shareholder_id INT NULL,
    status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sales_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (existing_shareholder_id) REFERENCES shareholders(id) ON DELETE SET NULL
);

-- 6. Shareholder Purchase Requests Table
CREATE TABLE IF NOT EXISTS shareholder_purchase_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shareholder_id INT NOT NULL,
    requested_shares DECIMAL(15,4) NOT NULL,
    share_price DECIMAL(12,2) NOT NULL,
    fee_percentage DECIMAL(5,2) NOT NULL,
    amount_before_fee DECIMAL(15,2) NOT NULL,
    fee_amount DECIMAL(15,2) NOT NULL,
    final_amount DECIMAL(15,2) NOT NULL,
    status ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (shareholder_id) REFERENCES shareholders(id) ON DELETE CASCADE
);
