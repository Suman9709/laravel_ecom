<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Category;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    //

    public function store(Request $request)
    {
        $validated = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'name' => 'required|string|max:255',
            'sku' => 'required|string|max:100|unique:products,sku',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'compare_at_price' => 'nullable|numeric|gt:price',
            'stock' => 'required|integer|min:0',
            'image' => 'nullable|url:http,https|max:2048', // a full link to the image
            'is_active' => 'sometimes|boolean',
        ]);
        // 2. Generate slug
        $slug = Str::slug($validated['name']);
        // 3. Check slug uniqueness
        if (Product::where('slug', $slug)->exists()) {
            return response()->json([
                'message' => 'A product with a similar name already exists.',
            ], 422);
        }
        // 4. Create product
        try {
            $product = Product::create([
                ...$validated,
                'slug' => $slug,
            ]);
        } catch (UniqueConstraintViolationException $e) {
            // Another request saved the same sku or slug between our checks and this insert
            return response()->json([
                'message' => 'A product with this SKU or a similar name already exists.',
            ], 422);
        }
        // 5. Return response
        return response()->json([
            'message' => 'Product created successfully',
            'product' => $product->load('category'),
        ], 201);
    }


    public function index(Request $request)
    {
        // 1 start with active products
        $query = Product::with('category')->where('is_active', true);
        // search b yproduct name or description
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'Like', "%{$search}%")->orWhere('description', 'Like', "%{$search}%");
            });
        }

        // filter by category
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        // filter by min_price
        if ($request->filled('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }
        // 5. Filter by maximum price
        if ($request->filled('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }

        // 6. Sorting
        $sortBy = $request->query('sort_by', 'created_at');
        $sortOrder = $request->query('sort_order', 'desc');

        $allowedSortColumns = [
            'name',
            'price',
            'created_at',
        ];
        if (!in_array($sortBy, $allowedSortColumns, true)) {
            $sortBy = 'created_at';
        }
        if (!in_array($sortOrder, ['asc', 'desc'], true)) {
            $sortOrder = 'desc';
        }

        $query->orderBy($sortBy, $sortOrder);

        //  pagination

        $products = $query->paginate(10)->withQueryString();

        return response()->json([
            'message' => 'Products fetched successfully',
            'products' => $products,
        ], 200);
    }

    // get single product (public, so only active products)
    public function show($id)
    {
        $product = Product::with('category')->where('is_active', true)->find($id);
        if (!$product) {
            return response()->json([
                'message' => 'Product not found',
            ], 404);
        }

        return response()->json([
            'message' => 'Product fetched successfully',
            'product' => $product,
        ], 200);
    }

    // update product: only the fields that are sent get changed
    public function update(Request $request, $id)
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json([
                'message' => 'Product not found',
            ], 404);
        }

        $validated = $request->validate([
            'category_id' => 'sometimes|required|exists:categories,id',
            'name' => 'sometimes|required|string|max:255',
            // ignore this product's own sku, otherwise re-sending it fails as "already taken"
            'sku' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('products', 'sku')->ignore($product->id)],
            'description' => 'sometimes|nullable|string',
            'price' => 'sometimes|required|numeric|min:0',
            'compare_at_price' => 'sometimes|nullable|numeric|min:0',
            'stock' => 'sometimes|required|integer|min:0',
            'image' => 'sometimes|nullable|url:http,https|max:2048',
            'is_active' => 'sometimes|boolean',
        ]);

        // The request may contain only one of the two prices,
        // so put the new values on the model (not saved yet) and compare the final result
        $product->fill($validated);
        if ($product->compare_at_price !== null && (float) $product->compare_at_price <= (float) $product->price) {
            return response()->json([
                'message' => 'The compare at price must be greater than the price.',
            ], 422);
        }

        // Generate a new slug if name changes
        if (isset($validated['name'])) {
            $slug = Str::slug($validated['name']);

            if (Product::where('slug', $slug)->where('id', '!=', $product->id)->exists()) {
                return response()->json([
                    'message' => 'A product with a similar name already exists.',
                ], 422);
            }
            $product->slug = $slug;
        }

        try {
            $product->save();
        } catch (UniqueConstraintViolationException $e) {
            // Another request saved the same sku or slug between our checks and this save
            return response()->json([
                'message' => 'A product with this SKU or a similar name already exists.',
            ], 422);
        }

        return response()->json([
            'message' => 'Product updated successfully',
            'product' => $product->fresh('category'),
        ], 200);
    }

    // delete product
    public function destroy($id)
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json([
                'message' => 'Product not found',
            ], 404);
        }
        $product->delete();

        return response()->json([
            'message' => 'Product deleted successfully',
        ], 200);
    }
}
