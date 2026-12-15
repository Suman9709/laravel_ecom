<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Override;
use Illuminate\Support\Str;

class Category extends Model
{
    //
    protected $fillable = [
        'name','slug','description','image','is_active',
    ];

    protected $casts = [
        'is_active'=>'boolean',
    ];
    #[Override]
    
    // it created slug automatically when creating a new category if slug is not provided
    protected static function booted():void

    {
    static::creating(function(Category $category){
        if(blank($category->slug)){
            $category->slug = Str::slug($category->name);
        }
    });
    }
}
