<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * For PUT/PATCH: every field is "sometimes", so the client can send only
 * the fields it wants to change (partial update).
 */
class UpdateTodoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // ownership is checked by TodoPolicy in the controller
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'completed' => ['sometimes', 'boolean'],
            'due_date' => ['sometimes', 'nullable', 'date'],
        ];
    }
}
