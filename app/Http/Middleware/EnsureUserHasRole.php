<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles ): Response
    {
        $user = $request->user();
        if(!$user){
            return response()->json([
                'message'=>'unauthenticated',
            ],401);
            
        }

        // check user role

        if(!in_array($user->role, $roles, true )){
            return response()->json([
                'message'=>'You don not have permisssion to access the resource'
            ],403);
        }
        return $next($request);
    }
}
