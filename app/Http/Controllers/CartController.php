<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CartController extends Controller
{
    //
    public function store(Request $request)
{
    // 1. Validate request
    $validated = $request->validate([
        'product_id' => 'required|integer',
        'quantity' => 'required|integer|min:1',
    ]);

    $user = auth('api')->user();

    try {
        $cartItem = DB::transaction(function () use ($user, $validated) {

            // 2. Lock user row to serialize cart creation/updates
            $lockedUser = User::whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            // 3. Find and lock product
            $product = Product::whereKey($validated['product_id'])
                ->lockForUpdate()
                ->first();

            if (!$product || !$product->is_active) {
                abort(404, 'Product not found or unavailable');
            }

            // 4. Create cart if it doesn't exist
            $cart = $lockedUser->cart()->firstOrCreate([]);

            // 5. Find existing product in cart
            $item = $cart->items()
                ->where('product_id', $product->id)
                ->lockForUpdate()
                ->first();

            // 6. Calculate new quantity
            $newQuantity = ($item?->quantity ?? 0)
                + $validated['quantity'];

            // 7. Check available stock
            if ($newQuantity > $product->stock) {
                abort(422, 'Insufficient product stock');
            }

            // 8. Update or create cart item
            if ($item) {
                $item->update([
                    'quantity' => $newQuantity,
                ]);
            } else {
                $item = $cart->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $newQuantity,
                ]);
            }

            return $item;
        });

        return response()->json([
            'message' => 'Product added to cart successfully',
            'cart_item' => $cartItem->load('product'),
        ], 201);

    } catch (\Symfony\Component\HttpKernel\Exception\HttpException $e) {
        return response()->json([
            'message' => $e->getMessage(),
        ], $e->getStatusCode());
    }
}


public function index()
{
    // 1. Get logged-in user
    /** @var User $user */
    $user = auth('api')->user();

    // 2. Fetch cart with products
    $cart = $user->cart()
        ->with('items.product')
        ->first();

    // 3. If cart doesn't exist
    if (!$cart) {
        return response()->json([
            'message' => 'Cart is empty',
            'items' => [],
            'total' => 0,
        ]);
    }

    // 4. Calculate item subtotals
    $items = $cart->items->map(function ($item) {
        return [
            'id' => $item->id,
            'product_id' => $item->product_id,
            'product_name' => $item->product->name,
            'image' => $item->product->image,
            'price' => (float) $item->product->price,
            'quantity' => $item->quantity,
            'subtotal' => round(
                (float) $item->product->price * $item->quantity,
                2
            ),
        ];
    });

    // 5. Calculate total
    $total = $items->sum('subtotal');

    // 6. Return response
    return response()->json([
        'message' => 'Cart fetched successfully',
        'cart_id' => $cart->id,
        'items' => $items,
        'total' => round($total, 2),
    ]);
}

// Update cart item quantity ($id is the cart item id, not the product id)
public function update(Request $request, $id)
{
    // 1. Validate request
    $validated = $request->validate([
        'quantity' => 'required|integer|min:1',
    ]);

    $user = auth('api')->user();

    try {
        $cartItem = DB::transaction(function () use ($user, $validated, $id) {

            // 2. Lock user row, same as store(), so cart changes happen one at a time
            User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            // 3. Find the item, only inside this user's own cart
            $item = $this->findUserItem($user->id, $id);

            if (!$item) {
                abort(404, 'Cart item not found');
            }

            // 4. Find and lock product
            $product = Product::whereKey($item->product_id)
                ->lockForUpdate()
                ->first();

            if (!$product || !$product->is_active) {
                abort(404, 'Product not found or unavailable');
            }

            // 5. Check available stock
            if ($validated['quantity'] > $product->stock) {
                abort(422, 'Insufficient product stock');
            }

            // 6. Set the new quantity (replaces the old one, does not add to it)
            $item->update([
                'quantity' => $validated['quantity'],
            ]);

            return $item;
        });

        return response()->json([
            'message' => 'Cart item updated successfully',
            'cart_item' => $cartItem->load('product'),
        ]);

    } catch (\Symfony\Component\HttpKernel\Exception\HttpException $e) {
        return response()->json([
            'message' => $e->getMessage(),
        ], $e->getStatusCode());
    }
}

// Remove one item from the cart
public function destroy($id)
{
    $item = $this->findUserItem(auth('api')->id(), $id);

    if (!$item) {
        return response()->json([
            'message' => 'Cart item not found',
        ], 404);
    }

    $item->delete();

    return response()->json([
        'message' => 'Cart item removed successfully',
    ]);
}

// Remove all items from the cart (the empty cart itself is kept)
public function clear()
{
    /** @var User $user */
    $user = auth('api')->user();

    $user->cart?->items()->delete();

    return response()->json([
        'message' => 'Cart cleared successfully',
    ]);
}

// Find a cart item that belongs to this user, so nobody can change another user's cart
private function findUserItem($userId, $itemId): ?CartItem
{
    return CartItem::whereKey($itemId)
        ->whereHas('cart', fn ($query) => $query->where('user_id', $userId))
        ->first();
}
}
