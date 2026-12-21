<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CashTransaction extends Model
{
    protected $fillable = [
        'date',
        'category',
        'type',
        'amount',
        'description',
        'attachment_path',
        'created_by',
    ];

    protected function casts(): array
    {
        return ['date' => 'date'];
    }

    public function audits(): HasMany
    {
        return $this->hasMany(CashTransactionAudit::class)
            ->orderBy('created_at')
            ->orderBy('id');
    }
}
