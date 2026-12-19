<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Str;
use App\Models\Category;
use Illuminate\Database\QueryException;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    //create a new category

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:categories,name',
            'description' => 'nullable|string',
            'image' => 'nullable|url:http,https|max:2048',
            'is_active' => 'sometimes|boolean',
        ]);
        $validated['slug'] = Str::slug($validated['name']);
        // check slug uniqueness
        if (Category::where('slug', $validated['slug'])->exists()) {
            return response()->json([
                'message' => 'Category slug already exists',
            ], 422);
        }
        // create category
        $category = Category::create($validated);
        return response()->json([
            'message' => 'Category created successfully',
            'category' => $category,
        ], 201);
    }

    public function index()
    {
        $categories = Category::where('is_active', true)->latest()->get();

        return response()->json([
            'message' => 'Categories fetched successfully',
            'categories' => $categories,
        ], 200);
    }

    public function show($id)
    {
        $category = Category::where('is_active', true)->find($id);
        if (!$category) {
            return response()->json([
                'message' => 'Category not found',
            ], 404);
        }
        return response()->json([
            'message' => 'Category fetched successfully',
            'category' => $category,
        ], 200);
    }

    public function update(Request $request, $id)
    {
        $category = Category::find($id);
        if (!$category) {
            return response()->json([
                'message' => 'Category not found',
            ], 404);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255|unique:categories,name,' . $id,
            'description' => 'sometimes|nullable|string',
            'image' => 'sometimes|nullable|url:http,https|max:2048',
            'is_active' => 'sometimes|boolean',
        ]);

        // 3. Generate a new slug if name changes
        if (isset($validated['name'])) {
            $slug = Str::slug($validated['name']);

            $slugExists = Category::where('slug', $slug)->where('id', '!=', $id)->exists();
            if ($slugExists) {
                return response()->json([
                    'message' => 'Category slug already exists',
                ], 422);
            }
            $validated['slug'] = $slug;
        }
        // update category
        $category->update($validated);
        return response()->json([
            'message' => 'Category updated successfully',
            'category' => $category->fresh(),
        ], 200);
    }

    public function destroy($id)
    {
        $category = Category::find($id);
        if (!$category) {
            return response()->json([
                'message' => 'Category not found',
            ], 404);
        }
        // A category that still has products cannot be deleted (the database blocks it)
        if ($category->products()->exists()) {
            return response()->json([
                'message' => 'Cannot delete a category that has products. Move or delete its products first.',
            ], 409);
        }

        try {
            $category->delete();
        } catch (QueryException $e) {
            // A product was added between the check above and the delete
            if ($e->getCode() === '23000') {
                return response()->json([
                    'message' => 'Cannot delete a category that has products. Move or delete its products first.',
                ], 409);
            }
            throw $e; // any other database error is a real bug, let Laravel handle it
        }

        return response()->json([
            'message' => 'Category deleted successfully',
        ], 200);
    }
}
