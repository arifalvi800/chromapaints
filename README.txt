CHROMA PAINTS WEBSITE & ADMIN BACKEND
======================================

HOW TO USE THE BACKEND (Edit products anytime — zero installation required!):
1. Double-click "Start-Chroma-Backend.bat" in this folder (alongside index.html and admin.html)
2. Your browser opens: http://localhost:8080/admin.html
3. Sign in with default password:  chroma123  (change anytime in Admin > Settings)
4. Edit any product (name, price, pack sizes, description, features, highlights, image upload, Home slider toggle), add new products, or delete products.
5. Every save updates BOTH:
   - data/products.json     (live REST API database)
   - data/products-data.js  (offline fallback snapshot so opening index.html directly works too!)
6. Keep the black PowerShell window open while editing. Press Ctrl+C in it to stop.

Live Website URL (when backend is running):
- Home:     http://localhost:8080/
- About:    http://localhost:8080/about.html
- Products: http://localhost:8080/products.html
- Contact:  http://localhost:8080/contact.html
- Admin:    http://localhost:8080/admin.html

REST API Endpoints:
- GET    /api/health          (server check)
- GET    /api/products        (public product list)
- POST   /api/products        (auth — add product)
- PUT    /api/products/{id}   (auth — update product)
- DELETE /api/products/{id}   (auth — delete product)
- POST   /api/upload          (auth — upload PNG/JPG/WEBP into assets/)
- POST   /api/enquiries       (public — save Contact form enquiry)
- GET    /api/enquiries       (auth — list saved enquiries)
- DELETE /api/enquiries/{id}  (auth — delete enquiry)
- POST   /api/auth/login      (returns Bearer token)
- POST   /api/auth/password   (auth — change admin password)

Files:
- Start-Chroma-Backend.bat  (one-click Windows launcher)
- server.ps1                (zero-dependency PowerShell HTTP + REST API backend)
- admin.html / admin.js     (Admin Panel dashboard UI)
- data/products.json        (product database)
- data/products-data.js     (auto-generated offline snapshot)
- data/enquiries.json       (customer enquiries submitted from contact.html)
- data/admin.json           (auto-created salted SHA-256 admin password hash)
- index.html, about.html, products.html, contact.html, styles.css, app.js
- assets/                   (chroma-logo.png, easy-glow.png, premium-easy-lite.png, white-primer.png)
