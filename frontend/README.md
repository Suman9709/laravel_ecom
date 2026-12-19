# WEFT — storefront & admin

React 19 + Vite + Tailwind v4 + daisyUI 5 + TanStack Query, talking to the Laravel API in `../shop`.

## Run

1. Start MySQL, then the API: `cd ../shop && php artisan serve` (http://127.0.0.1:8000)
2. `npm install && npm run dev` — open http://localhost:5173

Vite proxies `/api` to the API (see `vite.config.ts`), so the httpOnly JWT cookie works with no CORS changes.
Point it elsewhere with `VITE_API_TARGET=http://host:port npm run dev`.

## Accounts

New sign-ups are shoppers (`customer`). To manage the catalog, make a user an admin:

```
php artisan tinker --execute="App\Models\User::where('email','you@example.com')->update(['role'=>'admin']);"
```

## Map

| Area | Routes | API |
|---|---|---|
| Store | `/`, `/shop`, `/products/:id` | all-categories, all-products (search, filter, sort, page), products/{id} |
| Auth | `/login`, `/register` | login, register, refresh (automatic on 401), logout |
| Bag | `/cart` (shoppers) | cart, cart/items add / update / remove, clear |
| Account | `/account`, `/account/addresses` | profile get/put, addresses CRUD + default |
| Admin | `/admin/products`, `/admin/categories` | admin products & categories create / update / delete |

All server state lives in TanStack Query hooks in `src/lib/queries.ts`; raw fetch calls are in `src/lib/api.ts`.
