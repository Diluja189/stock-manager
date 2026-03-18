const express = require('express');
const cors = require('cors');
const db = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

const crypto = require('crypto');
const nodemailer = require('nodemailer');
const bcrypt = require('bcrypt');

// Setup Nodemailer transporter
const transporter = nodemailer.createTransport({
    service: 'gmail', // You can change this to your email provider (e.g., 'outlook', 'yahoo')
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// --- AUTH ROUTES ---
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (rows.length > 0) {
            const user = rows[0];
            let isMatch = false;
            
            // support existing plaintext and new bcrypt passions
            if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
                isMatch = await bcrypt.compare(password, user.password);
            } else {
                isMatch = (user.password === password);
            }
            
            if (isMatch) {
                return res.json({ role: user.role, email: user.email, name: user.name });
            }
        }
        res.status(401).json({ error: "Invalid credentials" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/send-otp', async (req, res) => {
    const { email } = req.body;
    try {
        const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Email not found.' });
        }
        
        // Generate a 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        // Set expiry to 10 minutes from now
        const expiryTime = new Date(Date.now() + 10 * 60000);
        const mysqlDate = expiryTime.toISOString().slice(0, 19).replace('T', ' '); 
        
        await db.query('UPDATE users SET otp = ?, otp_expiry = ? WHERE email = ?', [otp, mysqlDate, email]);

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Password Reset OTP - Stock Manager',
            text: `Your OTP for password reset is: ${otp}\n\nThis OTP is valid for 10 minutes.\nIf you did not request this, please ignore this email.\n`
        };

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            await transporter.sendMail(mailOptions);
        } else {
             console.log(`[Email Mock due to missing .env credentials] OTP: ${otp}`);
        }

        res.json({ message: 'OTP sent to email.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/verify-otp', async (req, res) => {
    const { email, otp, newPassword } = req.body;
    try {
        const [rows] = await db.query('SELECT id, otp, otp_expiry FROM users WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        
        const user = rows[0];
        const now = new Date();
        const expiry = new Date(user.otp_expiry + "Z"); // MySQL stores in UTC basically since we save ISO sliced
        
        // Verify OTP existence, match, and expiration
        const isValidDate = !isNaN(expiry.getTime()); 
        
        if (!user.otp || user.otp !== otp || !isValidDate || now > expiry) {
            return res.status(400).json({ error: 'Invalid or expired OTP.' });
        }
        
        // Hash the new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);
        
        // Update password and invalidate the OTP
        await db.query('UPDATE users SET password = ?, otp = NULL, otp_expiry = NULL WHERE email = ?', [hashedPassword, email]);
        
        res.json({ message: 'Password reset successful.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/check-admin', async (req, res) => {
    try {
        const [adminCount] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = ?', ['admin']);
        res.json({ adminExists: adminCount[0].count > 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/register', async (req, res) => {
    const { name, email, password, role } = req.body;
    try {
        const [existingUser] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        let userRole = 'user';
        if (role === 'admin') {
            const [adminCount] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = ?', ['admin']);
            if (adminCount[0].count === 0) {
                userRole = 'admin';
            } else {
                return res.status(403).json({ error: 'An admin already exists. You cannot register as an admin.' });
            }
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const id = `u_${Date.now()}`;
        await db.query(
            'INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
            [id, name, email, hashedPassword, userRole]
        );
        res.status(201).json({ message: 'User created successfully', id, role: userRole });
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

app.delete('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM products WHERE id = ?', [id]);
        res.json({ message: "Product deleted" });
    } catch (err) {
        console.error("Error deleting product:", err);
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

app.post('/api/adjust', async (req, res) => {
    const { id, productId, type, qty, note, dateISO } = req.body;
    
    // Format ISO date to MySQL format: YYYY-MM-DD HH:MM:SS
    const mysqlDate = new Date(dateISO).toISOString().slice(0, 19).replace('T', ' ');

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // 1. Update product stock
        await connection.query(
            'UPDATE products SET stock = GREATEST(0, stock + ?) WHERE id = ? AND track_inventory = 1',
            [qty, productId]
        );

        // 2. Record stock movement
        await connection.query(
            'INSERT INTO stock_movements (id, product_id, type, qty, note, date_iso) VALUES (?, ?, ?, ?, ?, ?)',
            [id, productId, type, qty, note, mysqlDate]
        );

        await connection.commit();
        res.status(201).json({ message: "Stock adjusted successfully" });
    } catch (err) {
        await connection.rollback();
        console.error("Error processing stock adjustment:", err);
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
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

app.get('/api/purchases', async (req, res) => {
    try {
        const [purchases] = await db.query('SELECT * FROM purchases ORDER BY date_iso DESC');
        for (let purchase of purchases) {
            const [items] = await db.query('SELECT * FROM purchase_items WHERE purchase_id = ?', [purchase.id]);
            purchase.lines = items.map(i => ({ productId: i.product_id, qty: i.qty, rate: i.rate }));
        }
        res.json(purchases);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/purchases', async (req, res) => {
    const { id, supplierId, billNo, dateISO, status, lines } = req.body;
    
    // Format ISO date to MySQL format: YYYY-MM-DD HH:MM:SS
    const mysqlDate = new Date(dateISO).toISOString().slice(0, 19).replace('T', ' ');

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        
        // 1. Insert Purchase
        await connection.query(
            'INSERT INTO purchases (id, supplier_id, bill_no, date_iso, status) VALUES (?, ?, ?, ?, ?)',
            [id, supplierId, billNo, mysqlDate, status]
        );

        // 2. Insert Items & Update Stock (if Received)
        let total = 0;
        for (let line of lines) {
            await connection.query(
                'INSERT INTO purchase_items (purchase_id, product_id, qty, rate) VALUES (?, ?, ?, ?)',
                [id, line.productId, line.qty, line.rate]
            );
            
            if (status === 'Received') {
                // Increase stock in products table
                await connection.query(
                    'UPDATE products SET stock = stock + ? WHERE id = ? AND track_inventory = 1',
                    [line.qty, line.productId]
                );

                // Record stock movement
                await connection.query(
                    'INSERT INTO stock_movements (id, product_id, type, qty, note, date_iso) VALUES (?, ?, ?, ?, ?, ?)',
                    [`m_${Math.random().toString(16).slice(2)}`, line.productId, 'IN', line.qty, `Purchase ${billNo}`, mysqlDate]
                );
            }
            total += line.qty * line.rate;
        }

        // 3. Update Supplier Balance
        await connection.query('UPDATE parties SET balance = balance + ? WHERE id = ?', [total, supplierId]);

        // 4. Ledger Entry
        await connection.query(
            'INSERT INTO ledger_transactions (id, party_id, date_iso, ref, note, debit, credit) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [`t_${Math.random().toString(16).slice(2)}`, supplierId, mysqlDate, `PUR-${id.slice(-6).toUpperCase()}`, 'Purchase', total, 0]
        );

        await connection.commit();
        res.status(201).json({ message: "Purchase processed successfully" });
    } catch (err) {
        await connection.rollback();
        console.error("Error processing purchase:", err);
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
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
