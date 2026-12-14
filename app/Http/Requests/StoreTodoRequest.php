<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * LESSON 4 — Form Request: validation lives here, not in the controller.
 * If validation fails, Laravel automatically returns 422 JSON with the errors.
 */
class StoreTodoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // any logged-in user may create todos
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'completed' => ['sometimes', 'boolean'],
            'due_date' => ['nullable', 'date', 'after_or_equal:today'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Every todo needs a title.',
            'due_date.after_or_equal' => 'The due date cannot be in the past.',
        ];
    }
}
