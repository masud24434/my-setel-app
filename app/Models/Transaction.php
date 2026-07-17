<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'provider',
    'transaction_id',
    'receipt_no',
    'transaction_date',
    'transaction_time',
    'station_name',
    'station_address',
    'fuel_type',
    'pump_number',
    'litres',
    'price_per_litre',
    'subtotal',
    'discount',
    'voucher',
    'cashback',
    'total',
    'payment_method',
    'mesra_earned',
    'mesra_redeemed',
    'vehicle',
    'plate_number',
    'raw_data',
])]
class Transaction extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    protected function casts(): array
    {
        return [
            'transaction_date' => 'date',
            'litres' => 'decimal:3',
            'price_per_litre' => 'decimal:3',
            'subtotal' => 'decimal:2',
            'discount' => 'decimal:2',
            'cashback' => 'decimal:2',
            'total' => 'decimal:2',
            'raw_data' => 'array',
        ];
    }
}
