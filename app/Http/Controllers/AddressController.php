<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    //
    public function store(Request $request){
        $validated = $request->validate([
            'fullname'=>'required|string|max:255',
            'phone'=>'required|string|max:20',
            'address_line1'=>'required|string|max:255',
            'address_line2'=>'nullable|string|max:255',
            'city'=>'required|string|max:100',
            'state'=>'required|string|max:100',
            'postal_code'=>'required|digits:6',
            'country'=>'required|string|max:100',
            'address_type'=>'required|in:home,work,other',
            
        ]);
        /** @var User $user */
        $user = auth('api')->user();
        $address = $user->address()->create($validated);     

        return response()->json([
            'message'=>'Address created successfully',
            'address'=>$address,
        ],201);
    }
    
    // A address
    public function index(){

        /** @var User $user */
        $user = auth('api')->user();
        $addresses = $user->address()->latest()->get();

        return response()->json([
            'message'=> 'Address fetch successfully',
            'addresses'=>$addresses,
        ]);
    }
    public function show($id){
        /** @var User $user */
        $user = auth('api')->user();
        $address = $user->address()->find($id);

        if(!$address){
            return response()->json([
                'message'=> 'Address not found'
            ],404);
        }
        return response()->json([
            'message'=> 'Address fetch successfully',
            'address'=>$address,
        ]);
    }
    public function update(Request $request, $id){
        /** @var User $user */
        $user = auth('api')->user();
        $addresses = $user->address()->find($id);

        if(!$addresses){
            return response()->json([
                'message'=> 'Address not found'
            ],404);
        }
       $validated = $request->validate([
    'fullname'      => 'sometimes|required|string|max:255',
    'phone'         => 'sometimes|required|string|max:20',
    'address_line1' => 'sometimes|required|string|max:255',
    'address_line2' => 'sometimes|nullable|string|max:255',
    'city'          => 'sometimes|required|string|max:100',
    'state'         => 'sometimes|required|string|max:100',
    'postal_code'   => 'sometimes|required|digits:6',
    'country'       => 'sometimes|required|string|max:100',
    'address_type'  => 'sometimes|required|in:home,work,other',
]);
        $addresses->update($validated);
        return response()->json([
            'message'=> 'Address updated successful',
            'addresses'=>$addresses->fresh()
        ]);
    }

    public function destroy($id){
        /** @var User $user */
        $user = auth('api')->user();
        $address = $user->address()->find($id);
        if(!$address){
            return response()->json([
                'message'=> 'Address not found'
            ],404);

        }
        $address->delete();
        return response()->json([
            'message'=> 'Address deleted successfully',
            
            ]);
    }

    public function setDefault($id)
{
    /** @var User $user */
        $user = auth('api')->user();

    // Find address belonging to logged-in user
    $address = $user->address()->find($id);

    if (!$address) {
        return response()->json([
            'message' => 'Address not found'
        ], 404);
    }

    DB::transaction(function () use ($user, $address) {

        // Lock the user row to serialize default-address changes
        $user->newQuery()
            ->whereKey($user->id)
            ->lockForUpdate()
            ->first();

        // Make all user's addresses non-default
        $user->address()->update([
            'is_default' => false
        ]);

        // Set selected address as default. This is a direct query because $address->update()
        // skips saving when the loaded model already says is_default = true.
        $user->address()->whereKey($address->id)->update([
            'is_default' => true
        ]);
    });

    return response()->json([
        'message' => 'Default address updated successfully',
        'address' => $address->fresh()
    ]);
}
}
