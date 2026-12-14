# Shop project: setup notes

My notes on everything installed and set up in this Laravel project, in order.

---

## 1. Tools used

| Tool | Version | What it's for |
|---|---|---|
| PHP | 8.5 | runs Laravel |
| Composer | — | installs PHP packages (like npm for PHP) |
| Laravel | 13 | the framework |
| XAMPP | — | gives me MySQL (MariaDB 10.11) and phpMyAdmin |
| VS Code | — | editor |
| Postman / Thunder Client | — | testing the API |

---

## 2. Create the Laravel project

```bash
cd d:\php\laravel
composer create-project laravel/laravel shop
cd shop
php artisan serve        # starts the app at http://127.0.0.1:8000
```

Main folders:
- `app/Models` holds the database models (User, Todo)
- `app/Http/Controllers` holds the controllers (the code that runs for each URL)
- `routes/api.php` holds the API URLs (everything in it starts with `/api`)
- `database/migrations` holds the table definitions
- `config/` holds the settings files
- `.env` holds my local settings: database, secrets (**never share or commit this file**)

---

## 3. Connect to MySQL (XAMPP)

### Problem 2: `Access denied for user 'root'@'localhost' (using password: YES)`
- **Cause:** `.env` still had the old MySQL 26.10 password. XAMPP's root user has **no password**.
- **Fix:** in `.env`, leave the password empty:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=shop_db
DB_USERNAME=root
DB_PASSWORD=
```

Create the database in phpMyAdmin (http://localhost/phpmyadmin), then run:

```bash
php artisan config:clear   # reload .env changes
php artisan migrate        # create the tables
php artisan db:show        # check the connection works
```

---

## 4. Install API support (Sanctum)

```bash
php artisan install:api
```
- Creates `routes/api.php` and installs **Laravel Sanctum** (token login).
- Adds the `personal_access_tokens` migration.
- Adds `use HasApiTokens` to `app/Models/User.php`.

---

## 5. Todo REST API (learning example, version 1)

Files created with artisan:

```bash
php artisan make:model Todo -mfs                     # model + migration + factory + seeder
php artisan make:controller Api/V1/TodoController --api --model=Todo
php artisan make:request StoreTodoRequest            # validation for create
php artisan make:request UpdateTodoRequest           # validation for update
php artisan make:resource TodoResource               # shapes the JSON output
php artisan make:policy TodoPolicy --model=Todo      # who can edit which todo
php artisan make:test Api/TodoApiTest --phpunit
```

What each part teaches:
1. **Migration:** the `todos` table (title, description, priority, completed, due_date, soft deletes)
2. **Model:** `Todo.php`, relationships (`$user->todos`) and filters (scopes)
3. **Factory + seeder:** fake demo data: `php artisan db:seed --class=TodoSeeder`
4. **Controller:** list, create, show, update and delete (CRUD)
5. **Form Request:** validation; failures return **422** automatically
6. **API Resource:** controls exactly which fields go out in the JSON
7. **Filtering, sorting, pagination:** `?priority=high&sort=-due_date&per_page=5`
8. **Policy:** users can only touch their own todos (otherwise **403**)
9. **Tests:** `php artisan test`

Full lesson guide: `docs/TODO-API-GUIDE.md`

> Note: the `/api/v1` routes are currently **commented out** in `routes/api.php`.
> Uncomment them to use the Todo API again. Until then, `php artisan test` shows failures (404s).

---

## 6. JWT authentication (my own AuthController)

### 6.1 Install the package
```bash
composer require php-open-source-saver/jwt-auth
php artisan vendor:publish --provider="PHPOpenSourceSaver\JWTAuth\Providers\LaravelServiceProvider"   # creates config/jwt.php
php artisan jwt:secret      # adds JWT_SECRET to .env
```

### 6.2 Make the User model JWT-ready (`app/Models/User.php`)
```php
use PHPOpenSourceSaver\JWTAuth\Contracts\JWTSubject;

class User extends Authenticatable implements JWTSubject
{
    public function getJWTIdentifier() { return $this->getKey(); }
    public function getJWTCustomClaims(): array { return []; }
}
```

### 6.3 Add the `api` guard (`config/auth.php`)
```php
'guards' => [
    'web' => ['driver' => 'session', 'provider' => 'users'],
    'api' => ['driver' => 'jwt',     'provider' => 'users'],
],
```
⚠️ **Mistake I made:** I wrote a second `'guards'` array at the top of the file. In PHP, the later
duplicate key **overwrites** the earlier one, so I got `Auth guard [api] is not defined`.
Keep only **one** `'guards'` array.

### 6.4 Controller (`app/Http/Controllers/AuthController.php`)
```bash
php artisan make:controller AuthController
```
| Method | What it does |
|---|---|
| `register()` | validates input, creates the user (password hashed) |
| `login()` | `auth('api')->attempt()` creates a JWT and stores it in an **HttpOnly cookie** `access_token` |
| `profile()` | returns the logged-in user |
| `refresh()` | swaps the token for a new one; the old one stops working |
| `logout()` | invalidates the token and deletes the cookie |

Editor showed red `Undefined method 'attempt' / 'factory' / 'logout' / 'refresh'`.
That's only the editor: `auth('api')` is declared as a generic Guard. **Fix** (type hint):
```php
/** @var \PHPOpenSourceSaver\JWTAuth\JWTGuard $guard */
$guard = auth('api');
```

### 6.5 Let JWT read the token from the cookie (`app/Providers/AppServiceProvider.php`)
By default JWT only checks the `Authorization: Bearer` header, `?token=` and a body `token` field, **not cookies**.
```php
use PHPOpenSourceSaver\JWTAuth\Http\Parser\Cookies;

public function boot(): void
{
    app('tymon.jwt.parser')->addParser((new Cookies(false))->setKey('access_token'));
}
```

### 6.6 Routes (`routes/api.php`)
```php
use App\Http\Controllers\AuthController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login',    [AuthController::class, 'login']);
Route::get('/profile',   [AuthController::class, 'profile'])->middleware('auth:api');
Route::post('/logout',   [AuthController::class, 'logout'])->middleware('auth:api');
Route::post('/refresh',  [AuthController::class, 'refresh']);   // no auth:api, so it works after the token expires
```
⚠️ **Mistake I made:** two controllers are both called `AuthController` (`App\Http\Controllers` and
`App\Http\Controllers\Api\V1`). The `use` line at the top decides which one a route calls.
If both are needed, import one with an alias:
`use App\Http\Controllers\Api\V1\AuthController as V1AuthController;`

---

## 7. Testing the API in Postman

Always add the header `Accept: application/json` (so errors come back as JSON, not HTML).

| Step | Request | Body (raw JSON) | Expected |
|---|---|---|---|
| 1 | `POST /api/register` | `{"name":"Suman","email":"suman@example.com","password":"password123"}` | 201 |
| 2 | `POST /api/login` | `{"email":"suman@example.com","password":"password123"}` | 200 + cookie |
| 3 | `GET /api/profile` | — | 200 |
| 4 | `POST /api/refresh` | — | 200 + new cookie |
| 5 | `POST /api/logout` | — | 200 |
| 6 | `GET /api/profile` | — | 401 (logged out) |

Postman stores the cookie and sends it automatically.

### Common errors
| Error | Meaning / fix |
|---|---|
| 405 Method Not Allowed | used GET (e.g. opened the URL in the browser) on a POST route |
| 422 + `errors` | validation failed: read the message (missing field, email taken, password too short) |
| `password field confirmation does not match` | the `confirmed` rule needs a `password_confirmation` field; remove `confirmed` if not wanted |
| 401 Unauthenticated | no or invalid token, or logged out |
| 500 Call to undefined method | the route points to a controller method that doesn't exist |
| `Access denied for user 'root'` | wrong `DB_PASSWORD` in `.env` |

---

## 8. Commands I use a lot

```bash
php artisan serve                      # run the app
php artisan route:list --path=api      # see all API routes and which controller they call
php artisan migrate                    # create new tables
php artisan migrate:fresh --seed       # ⚠️ wipe the DB and rebuild with demo data
php artisan make:model Name -mfs       # model + migration + factory + seeder
php artisan make:controller NameController
php artisan config:clear               # after changing .env or config files
php artisan tinker                     # try PHP/Eloquent code interactively
php artisan test                       # run the tests
```
