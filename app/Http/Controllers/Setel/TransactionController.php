<?php

namespace App\Http\Controllers\Setel;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $query = Transaction::query()
            ->where('user_id', $user->id)
            ->latest('transaction_date')
            ->latest('transaction_time');

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($query) use ($search) {
                $query->where('station_name', 'like', "%{$search}%")
                    ->orWhere('receipt_no', 'like', "%{$search}%")
                    ->orWhere('transaction_id', 'like', "%{$search}%")
                    ->orWhere('fuel_type', 'like', "%{$search}%")
                    ->orWhere('vehicle', 'like', "%{$search}%")
                    ->orWhere('plate_number', 'like', "%{$search}%");
            });
        }

        if ($fuelType = $request->string('fuel_type')->trim()->toString()) {
            $query->where('fuel_type', $fuelType);
        }

        return Inertia::render('transactions/index', [
            'transactions' => $query->paginate(15)->withQueryString()->through(fn (Transaction $transaction) => [
                'id' => $transaction->id,
                'transaction_id' => $transaction->transaction_id,
                'receipt_no' => $transaction->receipt_no,
                'transaction_date' => $transaction->transaction_date?->toDateString(),
                'transaction_time' => $transaction->transaction_time,
                'station_name' => $transaction->station_name,
                'fuel_type' => $transaction->fuel_type,
                'litres' => $transaction->litres,
                'price_per_litre' => $transaction->price_per_litre,
                'total' => $transaction->total,
                'payment_method' => $transaction->payment_method,
                'vehicle' => $transaction->vehicle,
                'plate_number' => $transaction->plate_number,
            ]),
            'filters' => [
                'search' => $search ?? '',
                'fuel_type' => $fuelType ?? '',
            ],
            'fuelTypes' => Transaction::query()
                ->where('user_id', $user->id)
                ->whereNotNull('fuel_type')
                ->distinct()
                ->orderBy('fuel_type')
                ->pluck('fuel_type'),
        ]);
    }
}
