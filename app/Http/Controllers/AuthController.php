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
                'id'=> $guard->user()->id,
                'name'=> $guard->user()->name,
                'email'=> $guard->user()->email,

            ],
        ])->withCookie($cookie);
    }

    public function profile(){
    $user = auth('api')->user();

    return response()->json([
        "message"=>"user profile",
        "user"=>[
            'id'=>$user->id,
            'name'=>$user->name,
            'email'=>$user->email,
        ]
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
