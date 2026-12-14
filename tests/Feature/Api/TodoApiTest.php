<?php

namespace Tests\Feature\Api;

use App\Models\Todo;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * LESSON 11 — Feature tests: call the API like a client would.
 * Run with: php artisan test
 */
class TodoApiTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user); // log in for every test
    }

    public function test_it_lists_only_the_users_own_todos(): void
    {
        Todo::factory()->count(3)->for($this->user)->create();
        Todo::factory()->count(2)->create(); // someone else's

        $this->getJson('/api/v1/todos')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonStructure(['data', 'links', 'meta' => ['current_page', 'total']]);
    }

    public function test_it_creates_a_todo(): void
    {
        $this->postJson('/api/v1/todos', ['title' => 'Buy milk', 'priority' => 'high'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Buy milk')
            ->assertJsonPath('data.completed', false)
            ->assertJsonPath('message', 'Todo created successfully.');

        $this->assertDatabaseHas('todos', ['title' => 'Buy milk', 'user_id' => $this->user->id]);
    }

    public function test_it_validates_input(): void
    {
        $this->postJson('/api/v1/todos', ['priority' => 'urgent'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'priority']);
    }

    public function test_it_updates_a_todo_partially(): void
    {
        $todo = Todo::factory()->for($this->user)->create(['title' => 'Old']);

        $this->patchJson("/api/v1/todos/{$todo->id}", ['completed' => true])
            ->assertOk()
            ->assertJsonPath('data.title', 'Old')
            ->assertJsonPath('data.completed', true);

        $this->assertNotNull($todo->fresh()->completed_at);
    }

    public function test_it_cannot_touch_another_users_todo(): void
    {
        $other = Todo::factory()->create();

        $this->getJson("/api/v1/todos/{$other->id}")->assertForbidden();
        $this->patchJson("/api/v1/todos/{$other->id}", ['title' => 'Hacked'])->assertForbidden();
        $this->deleteJson("/api/v1/todos/{$other->id}")->assertForbidden();
    }

    public function test_missing_todo_returns_friendly_404(): void
    {
        $this->getJson('/api/v1/todos/999')
            ->assertNotFound()
            ->assertJsonPath('message', 'Todo not found.');
    }

    public function test_it_soft_deletes_and_restores(): void
    {
        $todo = Todo::factory()->for($this->user)->create();

        $this->deleteJson("/api/v1/todos/{$todo->id}")->assertOk();
        $this->assertSoftDeleted($todo);

        $this->getJson('/api/v1/todos/trashed')->assertJsonCount(1, 'data');

        $this->postJson("/api/v1/todos/{$todo->id}/restore")->assertOk();
        $this->assertNotSoftDeleted($todo);
    }

    public function test_it_toggles_completion(): void
    {
        $todo = Todo::factory()->for($this->user)->create();

        $this->patchJson("/api/v1/todos/{$todo->id}/toggle")->assertJsonPath('data.completed', true);
        $this->patchJson("/api/v1/todos/{$todo->id}/toggle")->assertJsonPath('data.completed', false);
    }

    public function test_it_filters_searches_and_sorts(): void
    {
        Todo::factory()->for($this->user)->create(['title' => 'Buy milk', 'priority' => 'low']);
        Todo::factory()->for($this->user)->create(['title' => 'Buy bread', 'priority' => 'high']);
        Todo::factory()->for($this->user)->completed()->create(['title' => 'Walk dog', 'priority' => 'high']);

        $this->getJson('/api/v1/todos?search=buy&sort=-priority')
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.title', 'Buy bread');

        $this->getJson('/api/v1/todos?completed=true')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Walk dog');

        $this->getJson('/api/v1/todos?per_page=1')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 3);

        $this->getJson('/api/v1/todos?sort=password')->assertUnprocessable();
    }

    public function test_it_returns_stats(): void
    {
        Todo::factory()->count(3)->for($this->user)->create(['priority' => 'low']);
        Todo::factory()->for($this->user)->completed()->create(['priority' => 'high']);

        $this->getJson('/api/v1/todos/stats')
            ->assertOk()
            ->assertJsonPath('data.total', 4)
            ->assertJsonPath('data.completed', 1)
            ->assertJsonPath('data.completion_rate', 25)
            ->assertJsonPath('data.by_priority.low', 3);
    }
}
