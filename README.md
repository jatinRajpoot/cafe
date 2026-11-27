# ☕ Sudha Cafe — Full-Stack Cafe Website & Admin Panel

A complete, mobile-responsive, full-stack cafe web application with **online ordering**, **order tracking**, an **Admin Panel** (manage orders, edit menu items, edit rates/prices, view messages), and a **zero-setup persistent database**.

---

## 🚀 Quick Start (Zero Technical Knowledge Needed)

You only need **one program installed**: **Java 17**.
No MySQL, no XAMPP, no Python, no Node.js, and no VS Code extensions are required.

### Step 1: Install Java 17 (one-time)
1. Download **Eclipse Temurin JDK 17** for Windows: https://adoptium.net/temurin/releases/?version=17
2. Run the installer (leave default options checked).

### Step 2: Run Everything with One Click / One Command
- **Easiest way:** Double-click **`start.bat`** in this folder.
- **Or in Terminal / PowerShell:**
  ```powershell
  .\start.bat
  ```
  *(Or `.\start.ps1` in PowerShell. Pass `.\start.bat --build` if you ever edit Java code.)*

That single command automatically builds the app (on first run), starts **both the frontend and backend** together, initializes the built-in database, and opens your browser to:

| Page | URL |
| :--- | :--- |
| **Cafe Website (Home)** | http://localhost:8080/ |
| **Interactive Menu & Ordering** | http://localhost:8080/menu.html |
| **Admin Panel** | http://localhost:8080/admin.html |
| **Database Viewer (H2 Console)** | http://localhost:8080/h2-console |

### Default Admin Login
- **Username:** `admin`
- **Password:** `admin123`
*(Can be changed in `backend/src/main/resources/application.properties`.)*

---

## ✨ What's Included

1. **Customer Website (Fully Responsive — Mobile, Tablet & Desktop)**
   - Home, About Us, Services, Interactive Menu, and Contact pages.
   - **Live Shopping Cart & Checkout:** Add items, adjust quantities, choose **Dine-in (with table number)** or **Takeaway**, and place orders directly to the database.
   - **Live Order Tracking:** Customers receive an Order Number (e.g., `SC-1003`) and can track status updates (`PENDING` → `PREPARING` → `READY` → `COMPLETED`).
2. **Full Admin Panel (`/admin.html`)**
   - **Dashboard Overview:** Live revenue, active orders, menu count, and enquiry count.
   - **Manage Orders:** Filter by status, view customer/table/item details, update status in 1 click, or delete orders.
   - **Edit Menu & Rates:** Add new items, edit full details, **change rates (₹) inline in 1 click**, toggle **Available / Sold Out**, or delete items.
   - **Contact Messages:** View and manage customer inquiries from the Contact page.
3. **Zero-Setup Persistent Database**
   - Uses an embedded file-based H2 database stored automatically in `backend/data/sudha_cafe.mv.db`.
   - All orders, menu edits, rate changes, and messages **survive restarts**.
   - *(Optional)* MySQL is still supported via `--spring.profiles.active=mysql` (see `backend/src/main/resources/application-mysql.properties`).

---

## 📡 REST API Summary

- **Public:**
  - `GET /api/menu` — All menu items
  - `POST /api/orders` — Place a new customer order
  - `GET /api/orders/track/{orderNumber}` — Track an order by number
  - `POST /api/contact` — Submit a contact enquiry
- **Admin (`X-Admin-Token` header required):**
  - `POST /api/admin/login` / `POST /api/admin/logout` / `GET /api/admin/me`
  - `GET /api/admin/stats`
  - `GET /api/admin/orders`, `PATCH /api/admin/orders/{id}/status`, `DELETE /api/admin/orders/{id}`
  - `GET /api/admin/menu`, `POST /api/admin/menu`, `PUT /api/admin/menu/{id}`, `PATCH /api/admin/menu/{id}/price`, `PATCH /api/admin/menu/{id}/availability`, `DELETE /api/admin/menu/{id}`
  - `GET /api/admin/messages`, `DELETE /api/admin/messages/{id}`
