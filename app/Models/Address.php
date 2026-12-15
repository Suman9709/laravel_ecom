<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class Address extends Model
{
      protected $table = 'address';
    //
    protected $fillable = [
        "fullname",
        "phone",
        "address_line1",
        "address_line2",
        "city",
        "state",
        "postal_code",
        "country",
        "address_type",
        "is_default",
    ];

    protected $casts = [
    "is_default"=> "boolean",
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
