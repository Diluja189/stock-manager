const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDB() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
    });

    console.log("Connected to MySQL. Creating database...");
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
    await connection.query(`USE ${process.env.DB_NAME}`);

    const tables = [
        `CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(50) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            role ENUM('admin', 'user') DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS products (
            id VARCHAR(50) PRIMARY KEY,
            sku VARCHAR(50) NOT NULL UNIQUE,
            name VARCHAR(255) NOT NULL,
            category VARCHAR(100),
            sales_rate DECIMAL(15, 2) DEFAULT 0.00,
            purchase_rate DECIMAL(15, 2) DEFAULT 0.00,
            gst DECIMAL(5, 2) DEFAULT 0.00,
            track_inventory BOOLEAN DEFAULT TRUE,
            stock INT DEFAULT 0,
            low_stock_alert INT DEFAULT 10,
            status ENUM('Active', 'Inactive') DEFAULT 'Active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS parties (
            id VARCHAR(50) PRIMARY KEY,
            type ENUM('Customer', 'Supplier') NOT NULL,
            name VARCHAR(255) NOT NULL,
            phone VARCHAR(20),
            credit_limit DECIMAL(15, 2) DEFAULT 0.00,
            overdue_days INT DEFAULT 0,
            balance DECIMAL(15, 2) DEFAULT 0.00,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS orders (
            id VARCHAR(50) PRIMARY KEY,
            customer_id VARCHAR(50),
            date_iso DATETIME NOT NULL,
            fulfillment ENUM('Pending', 'Packed', 'Shipped', 'Delivered') DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (customer_id) REFERENCES parties(id) ON DELETE SET NULL
        )`,
        `CREATE TABLE IF NOT EXISTS order_items (
            id INT AUTO_INCREMENT PRIMARY KEY,
            order_id VARCHAR(50),
            product_id VARCHAR(50),
            qty INT NOT NULL,
            rate DECIMAL(15, 2) NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )`,
        `CREATE TABLE IF NOT EXISTS stock_movements (
            id VARCHAR(50) PRIMARY KEY,
            product_id VARCHAR(50),
            type ENUM('IN', 'OUT', 'ADJUST') NOT NULL,
            qty INT NOT NULL,
            note TEXT,
            date_iso DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )`,
        `CREATE TABLE IF NOT EXISTS ledger_transactions (
            id VARCHAR(50) PRIMARY KEY,
            party_id VARCHAR(50),
            date_iso DATETIME NOT NULL,
            ref VARCHAR(100),
            note TEXT,
            debit DECIMAL(15, 2) DEFAULT 0.00,
            credit DECIMAL(15, 2) DEFAULT 0.00,
            FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE CASCADE
        )`
    ];

    for (const sql of tables) {
        await connection.query(sql);
    }

    console.log("All tables created or already exist.");
    
    // Seed some initial data if empty
    const [rows] = await connection.query("SELECT COUNT(*) as count FROM products");
    if (rows[0].count === 0) {
        console.log("Seeding initial data...");

        await connection.query(`INSERT INTO users (id, name, email, password, role) VALUES 
            ('u1', 'Admin', 'admin@stockmanager.com', 'admin123', 'admin'),
            ('u2', 'User', 'user@stockmanager.com', 'user123', 'user')`);

        await connection.query(`INSERT INTO products (id, sku, name, category, sales_rate, purchase_rate, gst, track_inventory, stock, low_stock_alert, status) VALUES 
            ('p1', 'SKU-001', 'Premium Marble Tile', 'Tiles', 4500, 3600, 18, 1, 34, 10, 'Active'),
            ('p2', 'SKU-002', 'Hardware Screws Pack', 'Hardware', 650, 420, 12, 1, 8, 12, 'Active')`);
        
        await connection.query(`INSERT INTO parties (id, type, name, phone, credit_limit, overdue_days, balance) VALUES 
            ('c1', 'Customer', 'Nimal Stores', '+94 71 000 1111', 200000, 0, 45200),
            ('s1', 'Supplier', 'Lanka Tiles Pvt', '+94 11 444 5555', 0, 0, 0)`);
        
        console.log("Seed data inserted.");
    }

    await connection.end();
    process.exit(0);
}

initDB().catch(err => {
    console.error("Error initializing database:", err);
    process.exit(1);
});
