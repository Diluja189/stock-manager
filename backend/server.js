const express = require('express');
const cors = require('cors');
const db = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// --- AUTH ROUTES ---
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ? AND password = ?', [email, password]);
        if (rows.length > 0) {
            const user = rows[0];
            return res.json({ role: user.role, email: user.email, name: user.name });
        }
        res.status(401).json({ error: "Invalid credentials" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- PRODUCT ROUTES ---
app.get('/api/products', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM products ORDER BY created_at DESC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products', async (req, res) => {
    const { id, sku, name, category, salesRate, purchaseRate, gst, trackInventory, stock, lowStockAlert, status } = req.body;
    try {
        await db.query(
            `REPLACE INTO products (id, sku, name, category, sales_rate, purchase_rate, gst, track_inventory, stock, low_stock_alert, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, sku, name, category, salesRate, purchaseRate, gst, trackInventory, stock, lowStockAlert, status]
        );
        res.status(201).json({ message: "Product saved" });
    } catch (err) {
        console.error("Error saving product:", err);
        res.status(500).json({ error: err.message });
    }
});

// --- PARTY ROUTES (Customers/Suppliers) ---
app.get('/api/parties', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM parties');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/movements', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM stock_movements ORDER BY date_iso DESC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/ledger', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM ledger_transactions ORDER BY date_iso DESC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- ORDERS & PURCHASES ---
app.get('/api/orders', async (req, res) => {
    try {
        // Simple join to get order items if needed, but for now matching your state
        const [orders] = await db.query('SELECT * FROM orders ORDER BY date_iso DESC');
        for (let order of orders) {
            const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
            order.lines = items.map(i => ({ productId: i.product_id, qty: i.qty, rate: i.rate }));
        }
        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/orders', async (req, res) => {
    const { id, customerId, dateISO, fulfillment, lines } = req.body;
    
    // Format ISO date to MySQL format: YYYY-MM-DD HH:MM:SS
    const mysqlDate = new Date(dateISO).toISOString().slice(0, 19).replace('T', ' ');

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        
        // 1. Insert Order
        await connection.query(
            'INSERT INTO orders (id, customer_id, date_iso, fulfillment) VALUES (?, ?, ?, ?)',
            [id, customerId, mysqlDate, fulfillment]
        );

        // 2. Insert Items & Update Stock
        for (let line of lines) {
            await connection.query(
                'INSERT INTO order_items (order_id, product_id, qty, rate) VALUES (?, ?, ?, ?)',
                [id, line.productId, line.qty, line.rate]
            );
            
            // Reduce stock in products table
            await connection.query(
                'UPDATE products SET stock = stock - ? WHERE id = ? AND track_inventory = 1',
                [line.qty, line.productId]
            );

            // Record stock movement
            await connection.query(
                'INSERT INTO stock_movements (id, product_id, type, qty, note, date_iso) VALUES (?, ?, ?, ?, ?, ?)',
                [`m_${Math.random().toString(16).slice(2)}`, line.productId, 'OUT', line.qty, `Order ${id.slice(-6)}`, mysqlDate]
            );
        }

        // 3. Update Party Balance
        const total = lines.reduce((s, l) => s + (l.qty * l.rate), 0);
        await connection.query('UPDATE parties SET balance = balance + ? WHERE id = ?', [total, customerId]);

        // 4. Ledger Entry
        await connection.query(
            'INSERT INTO ledger_transactions (id, party_id, date_iso, ref, note, debit, credit) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [`t_${Math.random().toString(16).slice(2)}`, customerId, mysqlDate, `ORD-${id.slice(-6).toUpperCase()}`, 'Order', total, 0]
        );

        await connection.commit();
        res.status(201).json({ message: "Order processed successfully" });
    } catch (err) {
        await connection.rollback();
        console.error("Error processing order:", err);
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
