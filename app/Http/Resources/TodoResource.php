<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * LESSON 5 — API Resource: controls exactly what JSON the client sees.
 * Never return raw models from an API — a Resource keeps your JSON stable
 * even if the database columns change.
 */
class TodoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'priority' => $this->priority,
            'completed' => $this->completed,
            'is_overdue' => ! $this->completed && $this->due_date?->isPast() && ! $this->due_date->isToday(),
            'due_date' => $this->due_date?->toDateString(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            // Only included when the relationship was eager-loaded (?include=user)
            'user' => new UserResource($this->whenLoaded('user')),
        ];
    }
}
