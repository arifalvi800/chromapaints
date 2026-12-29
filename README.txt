CHROMA PAINTS WEBSITE & NODE.JS BACKEND
=========================================

REQUIREMENTS:
- Node.js 18+ (no npm install needed — zero external dependencies!)
  If not installed yet, download LTS from https://nodejs.org/
  or run: winget install OpenJS.NodeJS.LTS

HOW TO USE THE BACKEND:
1. Double-click "Start-Chroma-Backend.bat" (or run: npm start)
2. Your browser opens: http://localhost:8080/admin.html
3. Sign in with default password:  chroma123  (or your existing password from data/admin.json)
4. Edit any product (name, price, pack sizes, description, features, highlights, image upload, Home slider toggle), add new products, or delete products.
5. Every save updates BOTH:
   - data/products.json     (live REST API database)
   - data/products-data.js  (offline fallback snapshot so opening index.html directly works too!)
6. Keep the terminal window open while using the backend. Press Ctrl+C to stop.

Live Website URLs (when backend is running):
- Home:     http://localhost:8080/
- About:    http://localhost:8080/about.html
- Products: http://localhost:8080/products.html
- Contact:  http://localhost:8080/contact.html
- Admin:    http://localhost:8080/admin.html

REST API Endpoints:
- GET    /api/health          (server check)
- GET    /api/products        (public product list; supports ?category= & ?featured=true)
- GET    /api/products/:id    (public single product)
- POST   /api/products        (auth — add product)
- PUT    /api/products/:id    (auth — update product)
- DELETE /api/products/:id    (auth — delete product)
- POST   /api/upload          (auth — upload PNG/JPG/WEBP into assets/)
- POST   /api/enquiries       (public — save Contact form enquiry)
- GET    /api/enquiries       (auth — list saved enquiries)
- DELETE /api/enquiries/:id   (auth — delete enquiry)
- POST   /api/auth/login      (returns Bearer token)
- POST   /api/auth/logout     (invalidates token)
- GET    /api/auth/check      (auth — verify session)
- POST   /api/auth/password   (auth — change admin password)

Optional CLI Flags:
- node server.js --port 8081      (use a different port)
- node server.js --no-browser     (do not auto-open browser)

Files:
- server.js                 (zero-dependency Node.js HTTP + REST API backend)
- package.json              (Node.js metadata & npm scripts)
- Start-Chroma-Backend.bat  (one-click Windows launcher)
- admin.html / admin.js     (Admin Panel dashboard UI)
- data/products.json        (product database)
- data/products-data.js     (auto-generated offline snapshot)
- data/enquiries.json       (customer enquiries submitted from contact.html)
- data/admin.json           (salted SHA-256 admin password hash)
- index.html, about.html, products.html, contact.html, styles.css, app.js
- assets/                   (product images and logo)
