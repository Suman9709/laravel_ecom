<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;

class AuthController extends Controller
{
    //
    public function register(Request $request){
        // validate incomming data

        $validate = $request->validate([
            'name'=>'required|string|max:255',
            'email'=>'required|email|unique:users,email',
            'password'=>'required|string|min:8',
        ]);

        // create user

        $user = User::create([
            'name'=>$validate['name'],
            'email'=>$validate['email'],
            'password'=>Hash::make($validate['password']),
        ]);

        // return response
        return response()->json([
            'message'=>'user register successful',
            'user'=>$user,
        ],201);
    }

    public function login(Request $request){
        // validate credentials

        $credentials = $request->validate([
            'email'=>'required|email',
            'password'=>'required|string',
        ]);

        // verify credentials and generate token

        /** @var \PHPOpenSourceSaver\JWTAuth\JWTGuard $guard */
        $guard = auth('api'); // tells the editor this is the JWT guard, so attempt()/factory() are known

        $token = $guard->attempt($credentials);

        if(!$token){
            return response()->json([
                'message'=>"invalid login credentials",
            ],401 );
        }

        // get jwt expiration time in minutes
   $minutes = config('jwt.refresh_ttl');

    // create httponly cookie

    $cookie = cookie(
        'access_token', 
        $token,
        $minutes,
        '/',
        null, //domain
        false,// Secure: false for local HTTP testing
        true,   // HttpOnly
        false, //raw:Normal cookie encoding
        'lax'  //same site: restrict cross site sending
        
        );

        // return response with cookie

        return response()->json([
            'message'=>"login successful",
            'user'=>[
                'id'=> auth('api')->user()->id,
                'name'=> auth('api')->user()->name,
                'email'=> auth('api')->user()->email,
                'role'=> auth('api')->user()->role,

            ],
        ])->withCookie($cookie);
    }

    public function profile(){
    /** @var User $user */
    $user = auth('api')->user(); // tells the editor this is our User model, so load() is known
    $user->load('profile'); // eager load the profile relationship
    return response()->json([
        "message"=>"user profile",
        "user"=>[
            'id'=>$user->id,
            'name'=>$user->name,
            'email'=>$user->email,
            'role'=> $user->role,
        ],
        "profile"=>$user->profile,
        "address"=>$user->address,
    ]);
    }

    public function updateUserProfile(Request $request){
        /** @var User $user */
        $user = auth('api')->user(); // so the editor knows profile() exists

        $validated= $request->validate([
        'phone' => 'nullable|string|max:20',
        'date_of_birth' => 'nullable|date',
        'gender' => 'nullable|in:male,female,other,prefer_not_to_say',
        'profile_image' => 'nullable|string|max:255',
        ]);

        $profile = $user->profile()->updateOrCreate([], $validated);
        return response()->json([
            'message'=>'profile updated successfully',
            'profile'=>$profile,
        ]);
    }

    public function logout(){
        // invalidate current jwt
        /** @var \PHPOpenSourceSaver\JWTAuth\JWTGuard $guard */
        $guard = auth('api');
        $guard->logout();

        // remove jwt cookie from browser
        $cookie = cookie()->forget('access_token');

        // return response with cookie
        return response()->json([
            "message"=>"logout successful",
        ])->withCookie($cookie);
    }


    public function refresh(){
        try{
            /** @var \PHPOpenSourceSaver\JWTAuth\JWTGuard $guard */
            $guard = auth('api');
            $token = $guard->refresh();
            $minutes = config('jwt.refresh_ttl');
            $cookie = cookie(
                'access_token', 
                $token,
                $minutes,
                '/',
                null, //domain
                false,// Secure: false for local HTTP testing
                true,   // HttpOnly
                false, //raw:Normal cookie encoding
                'lax'  //same site: restrict cross site sending
                
                );

                return response()->json([
                    "message"=>"token refreshed",
                    
                ])->withCookie($cookie);
        }
        catch(\PHPOpenSourceSaver\JWTAuth\Exceptions\JWTException $e){
            // refresh failer
            $cookie = cookie()->forget('access_token');
            return response()->json([
                "message"=>"token refresh failed",
            ], 401)->withCookie($cookie);
        

        }
    }
}
