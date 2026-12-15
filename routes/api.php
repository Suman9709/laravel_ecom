<?php

use App\Http\Controllers\Api\V1\AuthController as V1AuthController; // Sanctum tokens, used by /api/v1/*
use App\Http\Controllers\Api\V1\TodoController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AddressController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\CartController;


/*
|--------------------------------------------------------------------------
| Every route in this file is automatically prefixed with /api
| See them all with:  php artisan route:list --path=api
|--------------------------------------------------------------------------
*/


// public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/refresh', [AuthController::class, 'refresh'])->middleware('throttle:60,1');
Route::get('/all-categories', [CategoryController::class, 'index']);
Route::get('/categories/{id}', [CategoryController::class, 'show']);
Route::get('/all-products', [ProductController::class, 'index']);
Route::get('/products/{id}', [ProductController::class, 'show']);



Route::middleware('auth:api')->group(function () {
    Route::get('/profile', [AuthController::class, 'profile']);
    Route::put('/profile', [AuthController::class, 'updateUserProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // address routes
    Route::post('/addresses', [AddressController::class, 'store']);
    Route::get('/all-addresses', [AddressController::class, 'index']);
    Route::get('/addresses/{id}', [AddressController::class, 'show'])->whereNumber('id');
    Route::put('/addresses/{id}', [AddressController::class, 'update']);
    Route::delete('/addresses/{id}', [AddressController::class, 'destroy']);
    Route::patch('/addresses/{id}/default', [AddressController::class, 'setDefault']);
});
// Admin routes

Route::middleware('auth:api')->group(function () {
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::patch('/categories/{id}', [CategoryController::class, 'update']);
        Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);


        Route::post('/products', [ProductController::class, 'store']);
        Route::patch('/products/{id}', [ProductController::class, 'update']);
        Route::delete('/products/{id}', [ProductController::class, 'destroy']);
    });


    Route::middleware('role:customer')->group(function () {
        Route::post('/cart/items', [CartController::class, 'store']);
        Route::get('/cart', [CartController::class, 'index']);
        Route::patch('/cart/items/{id}', [CartController::class, 'update']);
        Route::delete('/cart/items/{id}', [CartController::class, 'destroy']);
        Route::delete('/cart', [CartController::class, 'clear']);
    });
});



Route::middleware(['auth:api', 'role:customer'])->prefix('customer')->group(function () {
    Route::get('/dashboard', function () {
        return response()->json([
            'message' => 'Welcome to the customer dashboard',
        ]);
    });
});





/* LESSON 0 — The simplest possible JSON response: GET /api/hello */
Route::get('/hello', fn() => response()->json([
    'message' => 'Hello from Laravel!',
    'time' => now()->toIso8601String(),
]));

// Route::get('/user', function (Request $request) {
//     return $request->user();
// })->middleware('auth:sanctum');

/* Version 1 of the API: /api/v1/... */
// Route::prefix('v1')->group(function () {

//     // Public routes — limited to 10 attempts per minute to slow down password guessing
//     Route::middleware('throttle:10,1')->group(function () {
//         Route::post('/register', [V1AuthController::class, 'register']);
//         Route::post('/login', [V1AuthController::class, 'login']);
//     });

//     // Protected routes — need "Authorization: Bearer <token>"
//     Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function () {
//         Route::get('/me', [V1AuthController::class, 'me']);
//         Route::post('/logout', [V1AuthController::class, 'logout']);

//         // Custom routes must come BEFORE apiResource, or "stats" would be treated as a {todo} id
//         Route::get('/todos/stats', [TodoController::class, 'stats']);
//         Route::get('/todos/trashed', [TodoController::class, 'trashed']);
//         Route::patch('/todos/{todo}/toggle', [TodoController::class, 'toggle']);
//         Route::post('/todos/{id}/restore', [TodoController::class, 'restore'])->whereNumber('id');

//         // One line = index, store, show, update, destroy
//         Route::apiResource('todos', TodoController::class);
//     });
// });
