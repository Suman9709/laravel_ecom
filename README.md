# WEFT — Full-Stack Clothing Store

An e-commerce clothing store with a **Laravel REST API** and a **React + TypeScript** frontend. Shoppers browse, filter and add clothing to a bag. Admins manage the catalog from their own panel.

![Laravel](https://img.shields.io/badge/Laravel-FF2D20?logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?logo=reactquery&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![daisyUI](https://img.shields.io/badge/daisyUI-5A0EF8?logo=daisyui&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white)

## Demo logins

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@123456` |
| Customer | `xyz@example.com` | `password123` |

## Features

**Shoppers**
- Browse clothing by category, search by name, filter by price, sort, and page through results
- Product pages with price, discount, stock status and related items
- Shopping bag: add items, change quantities, remove items or empty the bag (stock is checked on every change)
- Account area: edit profile details and manage delivery addresses, with one default address

**Admins**
- Add, edit and delete products (SKU, price, compare-at price, stock, photo link)
- Add, edit and delete categories (a category that still has products can't be deleted)
- Product photos come from image links, such as ones copied from Google Images, with a live check that the link opens a picture

**Under the hood**
- JWT authentication in an **httpOnly cookie**, with automatic token refresh
- **Role-based access control**: separate admin and customer routes
- Cart updates run in **database transactions with row-level locking** to prevent overselling
- **TanStack Query** handles all API calls, caching, and instant cart updates that roll back on error
- Responsive design with light and dark themes

## Tech stack

| Layer | Tools |
|---|---|
| Backend | Laravel 13, PHP 8.3, MySQL, JWT Auth (`php-open-source-saver/jwt-auth`) |
| Frontend | React 19, TypeScript, Vite, React Router, TanStack Query |
| Styling | Tailwind CSS v4, daisyUI 5, Lucide icons |

## Project structure

```
.
├── shop/        # Laravel REST API
└── frontend/    # React storefront + admin panel
```

## Getting started

### Requirements
- PHP 8.3+ and Composer
- Node.js 20+
- MySQL

### 1. Backend (`shop/`)

```bash
cd shop
composer install
cp .env.example .env          # then set DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan jwt:secret
php artisan migrate
php artisan serve             # http://127.0.0.1:8000
```

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

The Vite dev server forwards `/api` to `http://127.0.0.1:8000`, so the login cookie works without any CORS setup. To use a different API address, run `VITE_API_TARGET=http://your-host:port npm run dev`.

### Making an admin

New sign-ups are customers. To make an account an admin:

```bash
php artisan tinker --execute="App\Models\User::where('email','you@example.com')->update(['role'=>'admin']);"
```

## API overview

All routes start with `/api`.

| Access | Method & route | Purpose |
|---|---|---|
| Public | `POST /register`, `POST /login`, `POST /refresh` | Sign up, sign in, renew session |
| Public | `GET /all-categories`, `GET /categories/{id}` | Categories |
| Public | `GET /all-products`, `GET /products/{id}` | Products (`search`, `category_id`, `min_price`, `max_price`, `sort_by`, `sort_order`, `page`) |
| Signed in | `GET /profile`, `PUT /profile`, `POST /logout` | Profile and sign out |
| Signed in | `GET /all-addresses`, `POST /addresses`, `PUT /addresses/{id}`, `DELETE /addresses/{id}`, `PATCH /addresses/{id}/default` | Delivery addresses |
| Customer | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/{id}`, `DELETE /cart/items/{id}`, `DELETE /cart` | Shopping bag |
| Admin | `POST /admin/categories`, `PATCH /admin/categories/{id}`, `DELETE /admin/categories/{id}` | Manage categories |
| Admin | `POST /admin/products`, `PATCH /admin/products/{id}`, `DELETE /admin/products/{id}` | Manage products |

## Roadmap

- Checkout, orders and payments (the bag is saved to the account; checkout isn't built yet)
- Product image uploads alongside image links
- Order history for customers and order management for admins
