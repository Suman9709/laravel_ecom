<?php

namespace App\Policies;

use App\Models\Todo;
use App\Models\User;

/**
 * LESSON 8 — Policy: "is this user allowed to touch this todo?"
 * Used in the controller via Gate::authorize('update', $todo).
 * A failed check returns 403 Forbidden.
 */
class TodoPolicy
{
    public function view(User $user, Todo $todo): bool
    {
        return $this->owns($user, $todo);
    }

    public function update(User $user, Todo $todo): bool
    {
        return $this->owns($user, $todo);
    }

    public function delete(User $user, Todo $todo): bool
    {
        return $this->owns($user, $todo);
    }

    public function restore(User $user, Todo $todo): bool
    {
        return $this->owns($user, $todo);
    }

    private function owns(User $user, Todo $todo): bool
    {
        // ->is() compares primary keys without an extra query
        return $todo->user()->is($user);
    }
}
