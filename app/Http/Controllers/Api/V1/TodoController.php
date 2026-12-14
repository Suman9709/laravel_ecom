<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTodoRequest;
use App\Http\Requests\UpdateTodoRequest;
use App\Http\Resources\TodoResource;
use App\Models\Todo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * LESSON 4–9 — A RESTful resource controller.
 *
 *   GET    /api/v1/todos            index    list (paginated, filterable)
 *   POST   /api/v1/todos            store    create
 *   GET    /api/v1/todos/{todo}     show     read one
 *   PATCH  /api/v1/todos/{todo}     update   change some fields
 *   DELETE /api/v1/todos/{todo}     destroy  soft delete
 */
class TodoController extends Controller
{
    /**
     * LESSON 6 — Filtering, searching, sorting and pagination.
     * Example: /api/v1/todos?completed=false&priority=high&search=milk&sort=-due_date&per_page=5
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'completed' => ['sometimes', Rule::in(['true', 'false', '1', '0'])],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'search' => ['sometimes', 'string', 'max:100'],
            'overdue' => ['sometimes', Rule::in(['true', '1'])],
            'sort' => ['sometimes', Rule::in([
                'created_at', '-created_at', 'due_date', '-due_date',
                'priority', '-priority', 'title', '-title',
            ])],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'include' => ['sometimes', Rule::in(['user'])],
        ]);

        $query = $request->user()->todos();

        // when($condition, $callback) only applies the filter if the param was sent
        $query
            ->when($request->has('completed'), fn ($q) => $q->completed($request->boolean('completed')))
            ->when($validated['priority'] ?? null, fn ($q, $p) => $q->priority($p))
            ->when($validated['search'] ?? null, fn ($q, $s) => $q->search($s))
            ->when($request->boolean('overdue'), fn ($q) => $q->overdue())
            ->when(($validated['include'] ?? null) === 'user', fn ($q) => $q->with('user'));

        // "-field" = descending, "field" = ascending
        $sort = $validated['sort'] ?? '-created_at';
        $direction = str_starts_with($sort, '-') ? 'desc' : 'asc';
        $column = ltrim($sort, '-');

        if ($column === 'priority') {
            // Sort by meaning (high > medium > low), not alphabetically
            $query->orderByRaw("CASE priority WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END {$direction}");
        } else {
            $query->orderBy($column, $direction);
        }

        $todos = $query->paginate($validated['per_page'] ?? 15)->withQueryString();

        // A resource collection automatically adds "links" and "meta" for pagination
        return TodoResource::collection($todos);
    }

    public function store(StoreTodoRequest $request): JsonResponse
    {
        $todo = $request->user()->todos()->create($request->validated());

        return (new TodoResource($todo->refresh()))
            ->additional(['message' => 'Todo created successfully.'])
            ->response()
            ->setStatusCode(201); // 201 Created
    }

    public function show(Todo $todo): TodoResource
    {
        Gate::authorize('view', $todo);

        return new TodoResource($todo->load('user'));
    }

    public function update(UpdateTodoRequest $request, Todo $todo): TodoResource
    {
        Gate::authorize('update', $todo);

        $todo->update($request->validated());

        return (new TodoResource($todo))
            ->additional(['message' => 'Todo updated successfully.']);
    }

    public function destroy(Todo $todo): JsonResponse
    {
        Gate::authorize('delete', $todo);

        $todo->delete(); // soft delete — sets deleted_at

        return response()->json(['message' => 'Todo deleted successfully.']);
    }

    /* ---------------- LESSON 9 — Extra (non-CRUD) endpoints ---------------- */

    /** PATCH /api/v1/todos/{todo}/toggle — flip completed on/off */
    public function toggle(Todo $todo): TodoResource
    {
        Gate::authorize('update', $todo);

        $todo->update(['completed' => ! $todo->completed]);

        return new TodoResource($todo);
    }

    /** GET /api/v1/todos/trashed — list soft-deleted todos */
    public function trashed(Request $request): AnonymousResourceCollection
    {
        $todos = $request->user()->todos()->onlyTrashed()->latest('deleted_at')->paginate(15);

        return TodoResource::collection($todos);
    }

    /** POST /api/v1/todos/{id}/restore — bring a deleted todo back */
    public function restore(int $id): TodoResource
    {
        $todo = Todo::onlyTrashed()->findOrFail($id);
        Gate::authorize('restore', $todo);

        $todo->restore();

        return (new TodoResource($todo))
            ->additional(['message' => 'Todo restored successfully.']);
    }

    /** GET /api/v1/todos/stats — aggregate numbers for a dashboard */
    public function stats(Request $request): JsonResponse
    {
        $todos = $request->user()->todos();

        $total = (clone $todos)->count();
        $completed = (clone $todos)->completed()->count();

        return response()->json([
            'data' => [
                'total' => $total,
                'completed' => $completed,
                'pending' => $total - $completed,
                'overdue' => (clone $todos)->overdue()->count(),
                'completion_rate' => $total ? round($completed / $total * 100, 1) : 0,
                'by_priority' => (clone $todos)
                    ->selectRaw('priority, count(*) as count')
                    ->groupBy('priority')
                    ->pluck('count', 'priority'),
            ],
        ]);
    }
}
