<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Publication extends Model
{
    protected $fillable = [
        'type',
        'category',
        'title',
        'content',
        'published_at',
        'publisher',
        'activity',
        'event_date',
        'event_time',
        'place',
        'created_by',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'event_date' => 'date',
            'archived_at' => 'datetime',
        ];
    }
}
