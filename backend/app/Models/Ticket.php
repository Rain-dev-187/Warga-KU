<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ticket extends Model
{
    public const STATUSES = [
        'Diajukan',
        'Diterima',
        'Diproses',
        'Perlu Perbaikan/Menunggu Informasi',
        'Selesai',
        'Ditolak',
    ];

    protected $fillable = [
        'number',
        'user_id',
        'type',
        'title',
        'description',
        'location',
        'status',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(TicketHistory::class)
            ->orderBy('created_at')
            ->orderBy('id');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(TicketAttachment::class);
    }
}
