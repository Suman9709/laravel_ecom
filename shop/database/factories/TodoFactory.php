<?php

namespace Database\Factories;

use App\Models\Todo;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * LESSON 3 — Factories generate fake rows for seeding and tests.
 *
 * @extends Factory<Todo>
 */
class TodoFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->paragraph(),
            'priority' => fake()->randomElement(['low', 'medium', 'high']),
            'completed' => false,
            'due_date' => fake()->optional()->dateTimeBetween('-1 week', '+1 month'),
        ];
    }

    /** State: Todo::factory()->completed()->create() */
    public function completed(): static
    {
        return $this->state(fn () => ['completed' => true]);
    }
}
