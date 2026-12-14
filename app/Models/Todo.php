<?php

namespace App\Models;

use Database\Factories\TodoFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * LESSON 2 — Eloquent model: one PHP class = one database table ("todos").
 */
class Todo extends Model
{
    /** @use HasFactory<TodoFactory> */
    use HasFactory, SoftDeletes;

    // Mass-assignment protection: only these columns may be filled from request data.
    protected $fillable = [
        'title',
        'description',
        'priority',
        'completed',
        'due_date',
    ];

    // Casts convert DB values into proper PHP types (and back).
    protected function casts(): array
    {
        return [
            'completed' => 'boolean',
            'due_date' => 'date',
            'completed_at' => 'datetime',
        ];
    }

    // Model event: keep completed_at in sync whenever "completed" changes.
    protected static function booted(): void
    {
        static::saving(function (Todo $todo) {
            if ($todo->isDirty('completed')) {
                $todo->completed_at = $todo->completed ? now() : null;
            }
        });
    }

    /** Relationship: $todo->user */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /* ---------------------------------------------------------------
     | LESSON 6 — Query scopes: reusable filters.
     | Usage: Todo::completed()->get(), Todo::search('milk')->get()
     * --------------------------------------------------------------- */

    public function scopeCompleted(Builder $query, bool $completed = true): Builder
    {
        return $query->where('completed', $completed);
    }

    public function scopePriority(Builder $query, string $priority): Builder
    {
        return $query->where('priority', $priority);
    }

    public function scopeSearch(Builder $query, string $term): Builder
    {
        return $query->where(function (Builder $q) use ($term) {
            $q->where('title', 'like', "%{$term}%")
                ->orWhere('description', 'like', "%{$term}%");
        });
    }

    public function scopeOverdue(Builder $query): Builder
    {
        return $query->where('completed', false)
            ->whereDate('due_date', '<', today());
    }
}
