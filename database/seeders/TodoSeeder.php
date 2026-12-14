<?php

namespace Database\Seeders;

use App\Models\Todo;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Run with: php artisan db:seed --class=TodoSeeder
 * Creates a demo user (demo@example.com / password) with 25 todos.
 */
class TodoSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::firstOrCreate(
            ['email' => 'demo@example.com'],
            ['name' => 'Demo User', 'password' => 'password'],
        );

        Todo::factory()->count(18)->for($user)->create();
        Todo::factory()->count(7)->completed()->for($user)->create();
    }
}
