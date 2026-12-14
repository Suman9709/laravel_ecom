# Learn Laravel by building a Todo REST API

Work through the lessons in order. Each one points to a file in this project. Open the file, read the comments, then try the request in **Postman**, **Thunder Client** (a VS Code extension) or `curl`.

Start the server first:

```bash
php artisan serve          # API is now at http://127.0.0.1:8000/api
```

Always send this header, so Laravel replies with JSON instead of HTML:

```
Accept: application/json
```

---

## Level 1 — Basics

### Lesson 0: Your first JSON response
File: `routes/api.php`, the `/hello` route.

```
GET /api/hello
```
```json
{ "message": "Hello from Laravel!", "time": "2026-12-13T12:10:24+00:00" }
```
`response()->json([...])` turns a PHP array into JSON. If you return an array from a route directly, Laravel converts it to JSON for you too.

### Lesson 1: Migrations
File: `database/migrations/*_create_todos_table.php`

| Command | What it does |
|---|---|
| `php artisan migrate` | create tables that don't exist yet |
| `php artisan migrate:rollback` | undo the last batch |
| `php artisan migrate:fresh --seed` | drop everything, rebuild and fill with demo data ⚠️ deletes all data |

### Lesson 2: Eloquent model
File: `app/Models/Todo.php`. Try it in the interactive shell:

```bash
php artisan tinker
>>> App\Models\Todo::count()
>>> App\Models\Todo::where('priority', 'high')->get()
>>> App\Models\User::first()->todos
```

### Lesson 3: Factories and seeders
Files: `database/factories/TodoFactory.php`, `database/seeders/TodoSeeder.php`

```bash
php artisan db:seed --class=TodoSeeder   # demo@example.com / password + 25 todos
```

---

## Level 2 — A real REST API

### Lesson 4: Resource controller, routes and validation
Files: `app/Http/Controllers/Api/V1/TodoController.php`, `app/Http/Requests/StoreTodoRequest.php`

`Route::apiResource('todos', ...)` creates 5 routes in one line. See them with:

```bash
php artisan route:list --path=api
```

| Method | URL | Action | Success code |
|---|---|---|---|
| GET | /api/v1/todos | list | 200 |
| POST | /api/v1/todos | create | **201** |
| GET | /api/v1/todos/{id} | show one | 200 |
| PATCH | /api/v1/todos/{id} | update | 200 |
| DELETE | /api/v1/todos/{id} | delete | 200 |

When validation fails, Laravel returns **422** automatically:
```json
{
  "message": "Every todo needs a title. (and 1 more error)",
  "errors": {
    "title": ["Every todo needs a title."],
    "priority": ["The selected priority is invalid."]
  }
}
```

### Lesson 5: API Resources (shaping the JSON)
File: `app/Http/Resources/TodoResource.php`

Never return a raw model. The resource decides exactly which fields go out and formats them (dates as ISO strings, a computed `is_overdue` field, and so on).

```json
{
  "data": {
    "id": 1, "title": "Buy milk", "description": null, "priority": "high",
    "completed": false, "is_overdue": false, "due_date": "2026-12-20",
    "completed_at": null, "created_at": "...", "updated_at": "..."
  },
  "message": "Todo created successfully."
}
```

---

## Level 3 — Advanced

### Lesson 6: Filtering, search, sorting and pagination
`index()` in the controller, plus the `scope...` methods in the model.

```
GET /api/v1/todos?completed=false
GET /api/v1/todos?priority=high
GET /api/v1/todos?search=milk
GET /api/v1/todos?overdue=true
GET /api/v1/todos?sort=-due_date          (- means descending)
GET /api/v1/todos?per_page=5&page=2
GET /api/v1/todos?include=user
```
Paginated responses add `links` (first, last, prev, next) and `meta` (current_page, total, ...).
Every query parameter is validated, so `?sort=password` returns 422 instead of being passed into your SQL.

### Lesson 7: Authentication with Sanctum tokens
File: `app/Http/Controllers/Api/V1/AuthController.php`

```
POST /api/v1/register   { "name", "email", "password", "password_confirmation" }
POST /api/v1/login      { "email": "demo@example.com", "password": "password" }
```
Both return a `token`. Send it on every protected request:
```
Authorization: Bearer 1|abc123...
```
`GET /api/v1/me` returns the logged-in user. `POST /api/v1/logout` revokes the token.
Without a token you get **401** `{"message": "Unauthenticated."}`.

### Lesson 8: Authorization with a Policy
File: `app/Policies/TodoPolicy.php`

Users only ever see their own todos. Opening someone else's todo returns **403 Forbidden**.

### Lesson 9: Custom endpoints
```
PATCH /api/v1/todos/{id}/toggle     flip completed
DELETE /api/v1/todos/{id}            soft delete (moves it to the trash)
GET   /api/v1/todos/trashed         list the trash
POST  /api/v1/todos/{id}/restore    restore from the trash
GET   /api/v1/todos/stats           totals, completion rate, counts by priority
```

### Lesson 10: Consistent error responses
File: `bootstrap/app.php`

| Code | Meaning | Example |
|---|---|---|
| 401 | no or invalid token | `{"message":"Unauthenticated."}` |
| 403 | not your todo | `{"message":"This action is unauthorized."}` |
| 404 | not found | `{"message":"Todo not found."}` |
| 422 | validation failed | `{"message":"...","errors":{...}}` |
| 429 | too many requests (rate limit) | `{"message":"Too Many Attempts."}` |

Rate limits are set in `routes/api.php`: 10 per minute for login and register, 60 per minute for everything else.

### Lesson 11: Automated tests
Files: `tests/Feature/Api/*.php`

```bash
php artisan test
php artisan test --filter=TodoApiTest
```
The tests run on a throwaway in-memory database, so your real `shop` data is never touched.

---

## Practice exercises (do them yourself!)
1. Add a `tags` column (JSON array) to todos, and a `?tag=work` filter.
2. Add `DELETE /api/v1/todos/{id}/force` that deletes permanently (`forceDelete()`).
3. Add a `Category` model (a user has many categories, a category has many todos) with its own CRUD.
4. Add a bulk endpoint: `PATCH /api/v1/todos/bulk-complete` with `{ "ids": [1,2,3] }`.
5. Write a test for each of the above before you write the code.
