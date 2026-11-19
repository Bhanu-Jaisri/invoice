# Invoice Management System — Technical & User Documentation

## 1. Project Overview & System Status
The **Invoice Management System** (NRG Jaisri Invoice Dashboard) is a full-stack, multi-tenant web application designed for managing sales invoices, vendor expense invoices, product catalogs, and customer directories. It includes automated GST (CGST/SGST vs IGST) tax calculation, financial year invoice sequence management, user authentication, bank details management, custom UI theme customization, and PDF invoice generation/downloading.

### Current Execution Status
- **Backend API Server**: Running on `http://localhost:5001` (Node.js + Express)
- **Frontend Client**: Running on `http://localhost:5173` (Vite + React)
- **Database Engine**: PostgreSQL connected and active (Database: `nrgjaisri`)
- **Execution Command**: `npm start` (utilizes `concurrently` to run server and client in parallel)

---

## 2. Technology Stack & Architecture

```
                               ┌─────────────────────────┐
                               │   React 18 + Vite SPA   │
                               │   (Port 5173 Frontend)  │
                               └────────────┬────────────┘
                                            │ HTTP / REST API (x-user-id Header)
                               ┌────────────▼────────────┐
                               │  Node.js + Express API  │
                               │   (Port 5001 Backend)   │
                               └────────────┬────────────┘
                                            │ SQL Queries / pg Pool
                               ┌────────────▼────────────┐
                               │   PostgreSQL Database   │
                               │   (Port 5432 / nrgjaisri│
                               └─────────────────────────┘
```

| Layer | Technologies Used | Key Packages / Modules |
| :--- | :--- | :--- |
| **Frontend UI** | React 18, Vite, Tailwind CSS / Custom CSS | `react-router-dom`, `lucide-react`, `html2pdf.js`, `html2canvas-pro` |
| **Backend API** | Node.js, Express.js | `express`, `cors`, `dotenv`, `crypto` (SHA-256 password hashing) |
| **Database** | PostgreSQL 12+ | `pg` (Node-Postgres connection pool), Raw SQL queries & schema migrations |
| **Orchestration** | npm scripts | `concurrently`, `nodemon` |

---

## 3. Database Architecture & Schema Data Dictionary

The application manages data across **6 relational database tables** with automatic foreign key cascades tied to `users.id`:

```mermaid
erDiagram
    USERS ||--o{ INVOICES : creates
    USERS ||--o{ CUSTOMERS : manages
    USERS ||--o{ PRODUCTS : owns
    USERS ||--o{ RECEIVED_INVOICES : logs
    INVOICES ||--|{ INVOICE_ITEMS : contains

    USERS {
        int id PK
        string username UK
        string password
        string office_name
        text office_address
        string office_gstin
        string office_email
        string office_mobile
        string office_state
        string office_theme
        string office_bank_name
        string office_bank_branch
        string office_bank_acc_name
        string office_bank_acc_no
        string office_bank_ifsc
        timestamp created_at
    }

    INVOICES {
        int id PK
        string invoice_number
        string bill_number
        string customer_name
        text customer_address
        string customer_email
        date invoice_date
        string gstin
        decimal subtotal
        decimal cgst_rate
        decimal sgst_rate
        decimal igst_rate
        decimal cgst_amount
        decimal sgst_amount
        decimal igst_amount
        decimal round_off
        decimal total_amount
        string status
        int user_id FK
        timestamp created_at
    }

    INVOICE_ITEMS {
        int id PK
        int invoice_id FK
        text description
        string hsn_sac
        real quantity
        string unit
        decimal price_per_unit
        decimal gst_rate
        decimal amount
    }

    CUSTOMERS {
        int id PK
        string name
        string mobile
        text address
        string gstin
        string email
        int user_id FK
        timestamp created_at
    }

    PRODUCTS {
        int id PK
        string name
        string hsn_sac
        string unit
        decimal price_per_unit
        int user_id FK
        timestamp created_at
    }

    RECEIVED_INVOICES {
        int id PK
        string company_name
        string invoice_number
        date invoice_date
        decimal total_amount
        string gst_type
        text notes
        string file_name
        string file_type
        text file_data
        int user_id FK
        timestamp created_at
    }
```

---

## 4. Key Functional Modules

### 1. Multi-Tenant Authentication & Organization Profile
- **Registration & Login**: Secure SHA-256 password hashing.
- **Profile Completeness Enforcement**: Users must configure their Office Name, Address, GSTIN, Mobile, State, and Bank Account details (Bank Name, Branch, Account Holder Name, Account Number, IFSC) in `Profile.jsx` before creating sales invoices.
- **Dynamic Color Themes**: Supports customizable theme primary accents (`blue`, `slate`, `emerald`, `indigo`, `purple`, `rose`, `amber`) stored per user profile and applied dynamically across the app navigation and PDF previews.

### 2. Intelligent Sales Invoice Creation (`CreateInvoice.jsx`)
- **Financial Year Sequence Generation**: Auto-generates standard fiscal sequential invoice numbers (e.g. `1`, `2`, `3` resetting per financial year starting April 1st).
- **Automated Tax Logic (CGST/SGST vs IGST)**:
  - If Customer State == Office State: Appears as Intra-State Sale -> Splits GST into 50% **CGST** and 50% **SGST**.
  - If Customer State != Office State: Appears as Inter-State Sale -> Applies 100% **IGST**.
- **Customer & Product Quick Picker**: Dynamic lookup from saved Customers and Product master catalogs.
- **Amount & Round Off Calculation**: Calculates Subtotal, Tax Amounts, and automatic mathematical round-off to nearest rupee.

### 3. PDF Generation & Print Preview (`InvoicePreview.jsx`)
- Interactive preview matching official tax invoice formats in India.
- Dynamic **Amount in Words** rendering using `numberToWords.js` converter utility (Indian numbering system format: Lakhs & Crores).
- Integrated Client Bank Account details block & terms/conditions.
- Export to high-resolution vector PDF using `html2pdf.js` & `html2canvas-pro`.

### 4. Master Catalogs (`Customers.jsx` & `Products.jsx`)
- Complete CRUD interface for Customer Master Records (Name, Mobile, GSTIN, Address, Email).
- Complete CRUD interface for Product / Service Item Master Records (Description, HSN/SAC code, Unit, Default Unit Price).

### 5. Vendor Expenses & Received Invoices (`ReceivedInvoices.jsx`)
- Track incoming bills and purchases from external suppliers.
- File attachment manager: Store invoice documents (PDF/Images) directly in base64 format for instant viewing and download.
- Monthly expense breakdown and filter controls.

### 6. Analytics & Financial Dashboard (`Dashboard.jsx`)
- Overview KPI metrics: Total Sales Revenue, Total Expenses (Received Invoices), Net Margin/Profit, Active vs Cancelled Invoices.
- Search and filtering by Customer Name, Invoice Number, or Date Range.
- Quick actions: View, Edit, Cancel, or Delete records.

---

## 5. API Reference Guide

### Auth Routes (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user account |
| `POST` | `/api/auth/login` | Authenticate user & return profile |
| `GET` | `/api/auth/profile` | Retrieve profile of authenticated user (`x-user-id` header required) |
| `PUT` | `/api/auth/profile` | Update office & bank details of authenticated user |

### Invoice Routes (`/api/invoices`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/invoices/next-number?date=YYYY-MM-DD` | Get next sequence invoice number for current financial year |
| `GET` | `/api/invoices` | List all sales invoices for logged-in user |
| `GET` | `/api/invoices/:id` | Get details and items of a single invoice |
| `POST` | `/api/invoices` | Create a new sales invoice with line items |
| `PUT` | `/api/invoices/:id` | Update an existing sales invoice |
| `DELETE` | `/api/invoices/:id` | Delete an invoice and its line items |
| `PATCH` | `/api/invoices/:id/cancel` | Mark invoice as Cancelled and free up sequence number |
| `GET` | `/api/invoices/customer-lookup/:gstin` | Autofill customer details from past invoices by GSTIN |

### Customer Routes (`/api/customers`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/customers` | Get customer master list for logged-in user |
| `POST` | `/api/customers` | Add new customer record |
| `PUT` | `/api/customers/:id` | Update customer record |
| `DELETE` | `/api/customers/:id` | Delete customer record |

### Product Routes (`/api/products`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Get product/service catalog for logged-in user |
| `POST` | `/api/products` | Add new product/service item |
| `PUT` | `/api/products/:id` | Update product/service item |
| `DELETE` | `/api/products/:id` | Delete product/service item |

### Received Invoices Routes (`/api/received-invoices`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/received-invoices` | List vendor expense invoices (excluding file payload) |
| `GET` | `/api/received-invoices/:id` | Get vendor invoice details including full file attachment |
| `POST` | `/api/received-invoices` | Create vendor invoice with optional file attachment |
| `PUT` | `/api/received-invoices/:id` | Update vendor invoice record |
| `DELETE` | `/api/received-invoices/:id` | Delete vendor invoice record |

---

## 6. Setup & Execution Instructions

### Prerequisites
1. **Node.js**: v18.x or higher
2. **PostgreSQL**: v12.x or higher running locally on port `5432`

### Environment Configuration (`server/.env`)
Create or edit `server/.env`:
```env
PORT=5001
PGUSER=postgres
PGHOST=localhost
PGDATABASE=nrgjaisri
PGPASSWORD=1234
PGPORT=5432
```

### Installation & Launch Steps
1. Install Root Dependencies:
   ```bash
   npm install
   ```
2. Install Server & Client Dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
3. Run Server and Client Concurrently:
   ```bash
   # From the root directory:
   npm start
   ```
4. Access App:
   - **Frontend App**: `http://localhost:5173`
   - **Backend API**: `http://localhost:5001/api`
