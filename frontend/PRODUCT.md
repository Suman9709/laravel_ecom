# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Shoppers (role `customer`)**: people browsing and buying clothing from an online store. They browse by category, search, filter by price, open a product, add it to the cart, and manage their profile and delivery addresses.
- **Store staff (role `admin`)**: manage the catalog. They create, edit, deactivate and delete categories and products (SKU, price, compare-at price, stock, image URL).

## Product Purpose
WEFT is an online clothing store. The React frontend is the storefront, customer account area and admin panel for an existing Laravel API (`d:\php\laravel\shop`). Success: every API capability is reachable from the UI, and shopping feels like a considered fashion label, not a generic template.

## Positioning
Brand name **WEFT** (delegated: the user asked Claude to invent a name; a weft is the crosswise thread in woven cloth). A small label that carries a few in-house lines. Brand names of the lines are not stored by the API, so none are presented as real third-party brands.

## Capabilities and Constraints
- Auth: JWT stored in an httpOnly `access_token` cookie, set by `POST /api/login`; `POST /api/refresh` renews it; `POST /api/logout` clears it. The frontend must send credentials and talk to the API same-origin (Vite dev proxy `/api` -> `http://127.0.0.1:8000`).
- Public: `GET /api/all-categories`, `/api/categories/{id}`, `/api/all-products` (search, category_id, min_price, max_price, sort_by name|price|created_at, sort_order, page; 10 per page), `/api/products/{id}`.
- Customer: profile read/update (phone, date_of_birth, gender, profile_image), addresses CRUD + set default (postal code is 6 digits), cart add / update qty / remove / clear.
- Admin: `/api/admin/categories` and `/api/admin/products` create (POST), update (PATCH), delete. Public listing endpoints return only active items, so admins cannot list inactive items.
- No checkout / orders / payments endpoints exist. Undecided: do not invent an order flow.
- Prices are in INR (Indian postal codes, 6 digits).

## Evidence on Hand
No real product photography, reviews, or brand assets. Product images are URLs entered by admins. Do not fabricate reviews, ratings or press.

## Product Principles
1. Every backend capability gets a real, working screen; nothing the API cannot do is shown as working.
2. Clothing leads: imagery and the garment come first, chrome recedes.
3. Admin work is fast and familiar: dense tables, clear states.
