const { Pool, types } = require('pg');
require('dotenv').config();

// Ensure PostgreSQL DATE (OID 1082) is parsed as string 'YYYY-MM-DD' without timezone conversion
types.setTypeParser(1082, (val) => val);

let connectionString = process.env.DATABASE_URL;
if (connectionString) {
    connectionString = connectionString
        .replace(/([?&])channel_binding=[^&]*&?/, '$1')
        .replace(/([?&])sslmode=[^&]*&?/, '$1')
        .replace(/[?&]$/, '');
}

const poolConfig = connectionString
    ? {
        connectionString: connectionString,
        ssl: { rejectUnauthorized: false }
    }
    : {
        user: process.env.PGUSER || 'postgres',
        host: process.env.PGHOST || 'localhost',
        database: process.env.PGDATABASE || 'nrgjaisri',
        password: process.env.PGPASSWORD || '1234',
        port: parseInt(process.env.PGPORT || '5432', 10)
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
    console.error('Unexpected error on idle PostgreSQL client', err);
    process.exit(-1);
});

const query = (text, params = []) => {
    console.log(`[DB_QUERY] ${text.substring(0, 50)}${text.length > 50 ? '...' : ''} | Params: ${JSON.stringify(params)}`);
    return pool.query(text, params);
};

const initDb = async () => {
    const runQuery = async (label, sql) => {
        try {
            await pool.query(sql);
            console.log(`[DB INIT SUCCESS] ${label}`);
        } catch (err) {
            console.warn(`[DB INIT WARN] ${label}:`, err.message);
        }
    };

    // 1. Users Table
    await runQuery('Create users table', `
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username VARCHAR(100) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            office_name VARCHAR(255) NOT NULL,
            office_address TEXT,
            office_gstin VARCHAR(50),
            office_email VARCHAR(100),
            office_mobile VARCHAR(20),
            office_state VARCHAR(100),
            office_theme VARCHAR(50) DEFAULT 'blue',
            bank_name TEXT,
            bank_branch TEXT,
            account_name TEXT,
            account_no TEXT,
            ifsc_code TEXT,
            terms_conditions TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 2. Customers Table
    await runQuery('Create customers table', `
        CREATE TABLE IF NOT EXISTS customers (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            mobile VARCHAR(50),
            gstin VARCHAR(50),
            email VARCHAR(100),
            billing_address TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 3. Products Table
    await runQuery('Create products table', `
        CREATE TABLE IF NOT EXISTS products (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            hsn_sac VARCHAR(50),
            unit VARCHAR(50) DEFAULT '1',
            price_per_unit DECIMAL(10, 2) DEFAULT 0,
            gst_rate DECIMAL(5, 2) DEFAULT 18,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 4. Received Invoices Table
    await runQuery('Create received_invoices table', `
        CREATE TABLE IF NOT EXISTS received_invoices (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            vendor_name VARCHAR(255) NOT NULL,
            vendor_gstin VARCHAR(50),
            vendor_address TEXT,
            vendor_email VARCHAR(100),
            invoice_number VARCHAR(100),
            invoice_date DATE NOT NULL,
            has_gst BOOLEAN DEFAULT TRUE,
            total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
            gst_amount DECIMAL(12, 2) DEFAULT 0.00,
            gst_rate DECIMAL(5, 2) DEFAULT 18.00,
            notes TEXT,
            file_path VARCHAR(500),
            file_type VARCHAR(50),
            original_filename VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 5. Invoices Table
    await runQuery('Create invoices table', `
        CREATE TABLE IF NOT EXISTS invoices (
            id SERIAL PRIMARY KEY,
            invoice_number TEXT NOT NULL,
            bill_number TEXT,
            customer_name TEXT NOT NULL,
            customer_address TEXT,
            customer_email TEXT,
            invoice_date DATE NOT NULL,
            gstin TEXT,
            total_amount DECIMAL(10, 2) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'Active',
            subtotal DECIMAL(10, 2) DEFAULT 0,
            cgst_rate DECIMAL(5, 2) DEFAULT 9,
            sgst_rate DECIMAL(5, 2) DEFAULT 9,
            igst_rate DECIMAL(5, 2) DEFAULT 0,
            cgst_amount DECIMAL(10, 2) DEFAULT 0,
            sgst_amount DECIMAL(10, 2) DEFAULT 0,
            igst_amount DECIMAL(10, 2) DEFAULT 0,
            round_off DECIMAL(10, 2) DEFAULT 0,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    // 6. Invoice Items Table
    await runQuery('Create invoice_items table', `
        CREATE TABLE IF NOT EXISTS invoice_items (
            id SERIAL PRIMARY KEY,
            invoice_id INTEGER NOT NULL REFERENCES invoices (id) ON DELETE CASCADE,
            description TEXT NOT NULL,
            hsn_sac TEXT,
            quantity REAL NOT NULL,
            unit TEXT,
            price_per_unit DECIMAL(10, 2) NOT NULL,
            gst_rate DECIMAL(5, 2),
            amount DECIMAL(10, 2) NOT NULL
        );
    `);

    // 7. Quotations Table
    await runQuery('Create quotations table', `
        CREATE TABLE IF NOT EXISTS quotations (
            id SERIAL PRIMARY KEY,
            quotation_number TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            customer_email TEXT,
            customer_mobile TEXT,
            gstin TEXT,
            customer_address TEXT,
            customer_state TEXT,
            quotation_date DATE NOT NULL,
            item_type TEXT,
            hsn_sac TEXT,
            quantity REAL,
            unit TEXT,
            price_per_unit DECIMAL(10, 2),
            gst_rate DECIMAL(5, 2) DEFAULT 0,
            subtotal DECIMAL(10, 2),
            cgst_amount DECIMAL(10, 2) DEFAULT 0,
            sgst_amount DECIMAL(10, 2) DEFAULT 0,
            igst_amount DECIMAL(10, 2) DEFAULT 0,
            total_amount DECIMAL(10, 2),
            status TEXT DEFAULT 'Active',
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            size TEXT,
            slip_number TEXT,
            if_spl TEXT,
            bottom_color TEXT,
            top_color TEXT,
            sheeter TEXT,
            approval_status TEXT DEFAULT 'Pending',
            delivery_status TEXT DEFAULT 'Not Delivered',
            calendars_delivered INTEGER DEFAULT 0,
            slips_delivered INTEGER DEFAULT 0,
            queries TEXT,
            payment_status TEXT DEFAULT 'Not Received',
            payment_amount DECIMAL(10, 2) DEFAULT 0,
            advance_amount DECIMAL(10, 2) DEFAULT 0,
            second_payment_amount DECIMAL(10, 2) DEFAULT 0
        );
    `);

    // 8. Quotation Items Table
    await runQuery('Create quotation_items table', `
        CREATE TABLE IF NOT EXISTS quotation_items (
            id SERIAL PRIMARY KEY,
            quotation_id INTEGER NOT NULL REFERENCES quotations (id) ON DELETE CASCADE,
            item_type TEXT NOT NULL,
            hsn_sac TEXT,
            quantity REAL NOT NULL,
            unit TEXT,
            price_per_unit DECIMAL(10, 2) NOT NULL,
            gst_rate DECIMAL(5, 2),
            amount DECIMAL(10, 2) NOT NULL,
            size TEXT,
            slip_number TEXT,
            if_spl TEXT,
            bottom_color TEXT,
            top_color TEXT,
            sheeter TEXT,
            designs TEXT,
            designs_total_qty REAL
        );
    `);

    // 9. Orders Table
    await runQuery('Create orders table', `
        CREATE TABLE IF NOT EXISTS orders (
            id SERIAL PRIMARY KEY,
            order_number TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            customer_email TEXT,
            customer_mobile TEXT,
            gstin TEXT,
            customer_address TEXT,
            customer_state TEXT,
            order_date DATE NOT NULL,
            item_type TEXT,
            hsn_sac TEXT,
            quantity REAL,
            unit TEXT,
            price_per_unit DECIMAL(10, 2),
            gst_rate DECIMAL(5, 2) DEFAULT 0,
            subtotal DECIMAL(10, 2),
            cgst_amount DECIMAL(10, 2) DEFAULT 0,
            sgst_amount DECIMAL(10, 2) DEFAULT 0,
            igst_amount DECIMAL(10, 2) DEFAULT 0,
            total_amount DECIMAL(10, 2),
            has_gst BOOLEAN DEFAULT TRUE,
            status TEXT DEFAULT 'Active',
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            size TEXT,
            slip_number TEXT,
            if_spl TEXT,
            bottom_color TEXT,
            top_color TEXT,
            sheeter TEXT,
            source_quotation_id INTEGER,
            approval_status TEXT DEFAULT 'Pending',
            delivery_status TEXT DEFAULT 'Not Delivered',
            calendars_delivered INTEGER DEFAULT 0,
            slips_delivered INTEGER DEFAULT 0,
            queries TEXT,
            payment_status TEXT DEFAULT 'Not Received',
            payment_amount DECIMAL(10, 2) DEFAULT 0,
            advance_amount DECIMAL(10, 2) DEFAULT 0,
            second_payment_amount DECIMAL(10, 2) DEFAULT 0
        );
    `);

    // 10. Order Items Table
    await runQuery('Create order_items table', `
        CREATE TABLE IF NOT EXISTS order_items (
            id SERIAL PRIMARY KEY,
            order_id INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
            item_type TEXT NOT NULL,
            hsn_sac TEXT,
            quantity REAL NOT NULL,
            unit TEXT,
            price_per_unit DECIMAL(10, 2) NOT NULL,
            gst_rate DECIMAL(5, 2),
            amount DECIMAL(10, 2) NOT NULL,
            size TEXT,
            slip_number TEXT,
            if_spl TEXT,
            bottom_color TEXT,
            top_color TEXT,
            sheeter TEXT,
            designs TEXT,
            designs_total_qty REAL,
            details TEXT
        );
    `);

    // ALTER migrations for existing database tables
    await runQuery('Ensure users bank columns and backfill', `
        ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_name TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_branch TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS account_name TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS account_no TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS ifsc_code TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_conditions TEXT;
        UPDATE users SET 
            bank_name = COALESCE(bank_name, office_bank_name),
            bank_branch = COALESCE(bank_branch, office_bank_branch),
            account_name = COALESCE(account_name, office_bank_acc_name),
            account_no = COALESCE(account_no, office_bank_acc_no),
            ifsc_code = COALESCE(ifsc_code, office_bank_ifsc)
        WHERE bank_name IS NULL;
    `);

    await runQuery('Ensure customers billing_address and backfill', `
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS billing_address TEXT;
        UPDATE customers SET billing_address = COALESCE(billing_address, address) WHERE billing_address IS NULL;
    `);

    await runQuery('Ensure products gst_rate', `
        ALTER TABLE products ADD COLUMN IF NOT EXISTS gst_rate DECIMAL(5, 2) DEFAULT 18;
        UPDATE products SET gst_rate = 18 WHERE gst_rate IS NULL;
    `);

    await runQuery('Ensure received_invoices vendor and file columns and backfill', `
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS vendor_name VARCHAR(255);
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS has_gst BOOLEAN DEFAULT TRUE;
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS gst_amount DECIMAL(12, 2) DEFAULT 0.00;
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS gst_rate DECIMAL(5, 2) DEFAULT 18.00;
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS file_path VARCHAR(500);
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS original_filename VARCHAR(255);
        UPDATE received_invoices SET
            vendor_name = COALESCE(vendor_name, company_name),
            has_gst = CASE WHEN gst_type = 'Without GST' THEN FALSE ELSE TRUE END,
            original_filename = COALESCE(original_filename, file_name)
        WHERE vendor_name IS NULL OR original_filename IS NULL;
    `);

    await runQuery('Add advance_amount & second_payment_amount & payment_history to quotations', `
        ALTER TABLE quotations ADD COLUMN IF NOT EXISTS advance_amount DECIMAL(10, 2) DEFAULT 0;
        ALTER TABLE quotations ADD COLUMN IF NOT EXISTS second_payment_amount DECIMAL(10, 2) DEFAULT 0;
        ALTER TABLE quotations ADD COLUMN IF NOT EXISTS payment_history TEXT;
    `);
    await runQuery('Add advance_amount & second_payment_amount & payment_history to orders', `
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS advance_amount DECIMAL(10, 2) DEFAULT 0;
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS second_payment_amount DECIMAL(10, 2) DEFAULT 0;
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_history TEXT;
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS has_gst BOOLEAN DEFAULT TRUE;
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS bill_number TEXT;
        ALTER TABLE order_items ADD COLUMN IF NOT EXISTS details TEXT;
        ALTER TABLE order_items ALTER COLUMN quantity DROP NOT NULL;
        ALTER TABLE order_items ALTER COLUMN price_per_unit DROP NOT NULL;
        ALTER TABLE order_items ALTER COLUMN amount DROP NOT NULL;
    `);
    await runQuery('Allow NULL for customers mobile', `
        ALTER TABLE customers ALTER COLUMN mobile DROP NOT NULL;
    `);
    await runQuery('Allow NULL for received_invoices invoice_number', `
        ALTER TABLE received_invoices ALTER COLUMN invoice_number DROP NOT NULL;
    `);
    await runQuery('Add vendor_gstin, vendor_address, vendor_email to received_invoices', `
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS vendor_gstin VARCHAR(50);
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS vendor_address TEXT;
        ALTER TABLE received_invoices ADD COLUMN IF NOT EXISTS vendor_email VARCHAR(100);
    `);
    await runQuery('Create vendors table', `
        CREATE TABLE IF NOT EXISTS vendors (
            id SERIAL PRIMARY KEY,
            user_id INT REFERENCES users(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            mobile VARCHAR(50),
            gstin VARCHAR(50),
            email VARCHAR(100),
            address TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await runQuery('Create daily_pasting table', `
        CREATE TABLE IF NOT EXISTS daily_pasting (
            id SERIAL PRIMARY KEY,
            user_id INT REFERENCES users(id) ON DELETE CASCADE,
            pasting_date DATE NOT NULL DEFAULT CURRENT_DATE,
            customer_name VARCHAR(255) NOT NULL,
            customer_mobile VARCHAR(50),
            quantity REAL NOT NULL DEFAULT 1,
            cardboard_type VARCHAR(255),
            rate_per_cardboard DECIMAL(10, 2) NOT NULL DEFAULT 0,
            pasting_charges DECIMAL(10, 2) DEFAULT 0,
            total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
            payment_status VARCHAR(50) DEFAULT 'Pending',
            paid_amount DECIMAL(10, 2) DEFAULT 0,
            pending_amount DECIMAL(10, 2) DEFAULT 0,
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await runQuery('Create pasting_worker_salaries table', `
        CREATE TABLE IF NOT EXISTS pasting_worker_salaries (
            id SERIAL PRIMARY KEY,
            user_id INT REFERENCES users(id) ON DELETE CASCADE,
            salary_date DATE NOT NULL DEFAULT CURRENT_DATE,
            worker_name VARCHAR(255),
            quantity REAL NOT NULL DEFAULT 0,
            salary DECIMAL(10, 2) NOT NULL DEFAULT 0,
            payment_status VARCHAR(50) DEFAULT 'Paid',
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    console.log('Connected to PostgreSQL database and verified all tables');
};

module.exports = {
    query,
    initDb,
    pool
};
