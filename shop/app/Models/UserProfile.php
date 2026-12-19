<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserProfile extends Model
{
    //
  
    protected $fillable = [

    "user_id",
    "phone",
    "date_of_birth",
    "gender",
    "profile_image"
    ];
    public function user():BelongsTo{
        return $this->belongsTo(User::class);
    }
}
