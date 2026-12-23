<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MaterialUnit extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
    ];

    public function materials(): HasMany
    {
        return $this->hasMany(Material::class, 'unit_id');
    }
}
