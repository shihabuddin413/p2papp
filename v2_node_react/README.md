# eTaka P2P & Direct Liquidity Exchange Platform (v2 Node.js & React)

![eTaka Version](https://img.shields.io/badge/version-v2.8-6366f1?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-10b981?style=for-the-badge)
![Stack](https://img.shields.io/badge/tech-Node.js%20%7C%20Express%20%7C%20React%20%7C%20Socket.IO%20%7C%20SQLite-06b6d4?style=for-the-badge)

**eTaka** is a production-grade, full-stack cryptocurrency and fiat peer-to-peer (P2P) trading marketplace combined with an automated Direct Exchange liquidity pool. Designed with a modern glassmorphic interface, real-time WebSocket communication engine, and comprehensive admin governance tools.

---

## 🗺️ Development Journey: v0.1 to v2.8

The eTaka platform evolved through iterative architectural milestones:

```
[v0.1 Prototype] ---> [v1.0 Monolith] ---> [v2.0 React Architecture] ---> [v2.5 Admin Desk] ---> [v2.8 Release]
```

### 🔹 **v0.1 – Initial Prototype (Flask + Jinja2)**
- Built as a proof-of-concept backend utilizing Python Flask and SQLite (`v1_flask_raw`).
- Implemented basic HTML templates using UIkit CSS.
- Basic user registration, login authentication, and static P2P offer listing.

### 🔹 **v1.0 – Monolithic Full-Stack System**
- Structured Flask routing for auth, P2P trades, and admin dashboards.
- Introduced order lifecycle states (`PENDING`, `PAYMENT_SENT`, `PAYMENT_CONFIRMED`, `SETTLED`, `CANCELLED`).
- Basic proof of payment upload system and manual admin settlement forms.

### 🔹 **v2.0 – Architecture Modernization (Node.js + Express + React 18 + Vite)**
- Complete migration from Python Flask to a modern Node.js REST API architecture (`v2_node_react`).
- Built a decoupled Single Page Application (SPA) frontend using React 18, Vite, and React Router v6.
- Applied a custom CSS design system featuring native dark/light mode themes, glassmorphism (`glass-panel`), and mobile bottom navigation.

### 🔹 **v2.1 – v2.4 – Real-Time Engine & Live Chat**
- Integrated Socket.IO for real-time WebSocket communication across buyer, seller, and admin channels.
- Built live in-order chat (`ChatBox.jsx`) with image proof preview modal (`ProofUploader.jsx`).
- Added real-time order status synchronization without requiring page refreshes.

### 🔹 **v2.5 – Admin Inspection Console & Support Ticket Desk**
- Created an executive **Admin Dashboard** (`/admin/dashboard`) with live KPI metrics, active appeal counters, and order room inspection.
- Implemented the **Customer Support Ticket Desk** (`CustomerSupport.jsx`), allowing users to file support tickets and engage in real-time chat with support agents.

### 🔹 **v2.6 – v2.7 – Direct Exchange Cancellation Engine**
- Introduced admin-controlled cancellation workflow for Direct Exchange orders.
- Users can click **Cancel Exchange Order** on `PENDING` orders, putting the order into `CANCEL_REQUESTED` state with a gray pulsing indicator (`⏳ Canceling...`).
- Admin can **Accept** (setting status to `CANCELLED` with system confirmation message) or **Reject** (returning status to `PENDING` with custom feedback note).
- Enforced single-cancellation restriction (`cancel_rejected = 1`), permanently hiding the Cancel button once a cancellation request is rejected by Admin.

### 🔹 **v2.8 – Universal Top-Bar Notifications & User Analytics (Current Release)**
- **Universal Top-Bar Notification Banners**:
  - `UserOrderBannerNotification.jsx`: Global top-bar alert firing whenever any user order updates status (`PAYMENT_SENT`, `SETTLED`, `CANCELLED`, etc.) with direct order navigation.
  - `AdminBannerNotification.jsx`: Real-time top-bar alert for Admins when new orders are placed (`🛒`), cancellations are requested (`⏳`), or disputes are filed (`🚨`).
- **Enhanced User Directory & Performance Analytics**:
  - Computes complete user trading metrics: `total_orders`, `completed_orders`, `active_orders`, `cancelled_orders`, `total_volume` ($), `total_offers`, `active_offers`, `support_tickets`, and `appeals_count`.
  - Added executive platform summary tiles and clean 5-column responsive data table.

---

## ⚡ Core Features

### 👥 **Peer-to-Peer (P2P) Marketplace**
- **Custom Offer Creation**: Users can post BUY or SELL offers specifying price, available quantity, and preferred payment methods.
- **Escrow-Protected Trade Rooms**: Dedicated P2P trading rooms with live chat, proof-of-payment upload, and buyer/seller state transitions (`payment_sent`, `confirm_payment`).
- **Dispute Resolution**: Either party can request Admin Intervention (`IN_APPEAL`), freezing the room and summoning an Admin to inspect chat history and settle funds.

### ⚡ **Instant Direct Exchange**
- **Liquidity Pool Trading**: Instant buy/sell against automated system exchange rates (`buy_rate`, `sell_rate`).
- **Controlled Cancellation Workflow**: Pending orders can request cancellation subject to Admin review and feedback.

### 🔔 **Real-Time Notification Engine**
- Socket.IO event broadcasting for instant order status changes, new chat messages, and global top-bar banners for both users and admins.

### 🛡️ **Admin Governance & Management Console**
- **Dashboard Overview**: Real-time KPI summary (Total Users, Total Orders, Active Appeals, Pending Cancel Requests).
- **Cancellation Request Manager**: Accept/Reject pending cancellation requests with custom admin feedback.
- **User Directory Analytics**: Detailed metric cards and performance breakdown per registered user account.
- **System Rate Settings**: Instant live update of global buy/sell rates for the Direct Liquidity Pool.
- **Home Banner Manager**: Drag-and-drop banner manager allowing admins to add, edit, reorder, or toggle home screen slide cards.

### 🎧 **Customer Support Desk & Blog CMS**
- **Ticket Desk**: Users can create support tickets and chat directly with support staff in real time.
- **Blog Manager**: Markdown blog post reader and editor (`/blog/create`, `/blog/edit/:id`).

---

## 🗄️ Database Architecture & Schema

The platform utilizes SQLite (`ptwop.db`) with automatic column migrations:

```
+------------------+         +--------------------+         +-----------------------+
|      users       |         |       orders       |         |      p2p_offers       |
+------------------+         +--------------------+         +-----------------------+
| id (PK)          |<-------1| id (PK)            |         | id (PK)               |
| username         |         | universal_id       |         | user_id (FK -> users) |
| password_hash    |         | offer_id (FK)      |         | type ('BUY'/'SELL')   |
| created_at       |         | buyer_id (FK)      |         | amount                |
+------------------+         | seller_id (FK)     |         | price                 |
                             | amount             |         | payment_method        |
                             | price              |         | status                |
                             | status             |         | created_at            |
                             | payment_method     |         +-----------------------+
                             | cancel_feedback    |
                             | cancel_requested_at|         +-----------------------+
                             | cancel_rejected    |         |    order_messages     |
                             | created_at         |         +-----------------------+
                             | updated_at         |         | id (PK)               |
                             +--------------------+         | order_id (FK -> orders)|
                                                            | sender_id             |
                                                            | sender_username       |
                                                            | message               |
                                                            | proof_image           |
                                                            | created_at            |
                                                            +-----------------------+
```

### Table Specs:

1. **`users`**: User credentials and account metadata.
2. **`orders`**: Stores both P2P trade rooms and Direct Exchange orders.
   - Status Enum: `'PENDING'`, `'PAYMENT_SENT'`, `'PAYMENT_CONFIRMED'`, `'SETTLED'`, `'EXECUTED'`, `'CANCELLED'`, `'IN_APPEAL'`, `'CANCEL_REQUESTED'`.
3. **`p2p_offers`**: Public trade advertisements created by users.
4. **`order_messages`**: Real-time chat messages and uploaded payment receipts for order rooms.
5. **`support_tickets` & `support_messages`**: Customer support desk inquiries and ticket chat threads.
6. **`admins`**: Administrator accounts for access to `/admin/dashboard`.
7. **`exchange_rates`**: System liquidity pool buy and sell rates.
8. **`home_banners`**: Home screen carousel slides and feature cards.

---

## 🎯 Key Use Cases & User Workflows

### **Use Case 1: P2P Buy/Sell Trade**
1. User A posts a P2P Sell Offer for **100 Units @ $0.80**.
2. User B clicks **Buy** on the offer -> Order created in `PENDING` status (`ET-XXXXXX`).
3. User B sends payment off-platform and clicks **Mark Payment Sent** (`PAYMENT_SENT`).
4. User A verifies payment receipt in the live chat and clicks **Confirm Payment** -> Status becomes `PAYMENT_CONFIRMED` / `SETTLED`.

### **Use Case 2: Direct Exchange Order & Cancellation Request**
1. User creates a Direct Exchange Order for **50 Units**.
2. If User decides to cancel while status is `PENDING`, User clicks **Cancel Exchange Order**.
3. Status updates to `CANCEL_REQUESTED`.
4. Admin receives a real-time amber top-bar notification (`⏳ CANCELLATION REQUESTED`).
5. **If Admin Accepts**: Order becomes `CANCELLED`; user receives notification `Order ET-XXXXXX cancelled successfully`.
6. **If Admin Rejects**: Order returns to `PENDING` with Admin Note; `cancel_rejected` is set to `1` and the Cancel button is permanently hidden for that order.

### **Use Case 3: Admin Dispute Resolution**
1. Disagreement arises during a P2P trade -> User clicks **Request Admin Intervention**.
2. Status changes to `IN_APPEAL`. Admin receives red alert notification (`🚨 DISPUTE / APPEAL FILED`).
3. Admin enters `/admin/orders/ET-XXXXXX`, reviews chat logs and proof images, and overrides status to `SETTLED` or `CANCELLED`.

---

## ⚙️ Installation & Setup Guide

### **Prerequisites**
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

### **1. Server Setup**
```bash
cd v2_node_react/server
npm install
node index.js
```
*Server starts on `http://localhost:5000` with automatic SQLite migrations.*

### **2. Client Setup**
```bash
cd v2_node_react/client
npm install
npm run dev
```
*Client starts on `http://localhost:5173`.*

### **3. Production Build**
```bash
cd v2_node_react/client
npm run build
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
