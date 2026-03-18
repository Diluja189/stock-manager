require('dotenv').config();
const mysql = require('mysql2/promise');

async function alterDB() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME
    });

    console.log("Connected to MySQL. Altering tables...");
    
    try {
        await connection.query('ALTER TABLE users ADD COLUMN otp VARCHAR(6)');
    } catch(e) {}
    try {
        await connection.query('ALTER TABLE users ADD COLUMN otp_expiry DATETIME');
    } catch(e) {}
    console.log("Columns otp and otp_expiry handled.");
    
    await connection.end();
}

alterDB();
