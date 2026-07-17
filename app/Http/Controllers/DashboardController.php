<?php

namespace App\Http\Controllers;

use App\Models\ImportHistory;
use App\Models\TeamInvitation;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $email = strtolower($user->email);
        $now = now();

        $baseTransactions = Transaction::query()->where('user_id', $user->id);
        $lifetimeSpending = (clone $baseTransactions)->sum('total');
        $thisMonthSpending = (clone $baseTransactions)
            ->whereYear('transaction_date', $now->year)
            ->whereMonth('transaction_date', $now->month)
            ->sum('total');
        $thisYearSpending = (clone $baseTransactions)
            ->whereYear('transaction_date', $now->year)
            ->sum('total');
        $totalLitres = (clone $baseTransactions)->sum('litres');
        $averagePrice = (clone $baseTransactions)->whereNotNull('price_per_litre')->avg('price_per_litre');
        $monthExpression = match (DB::connection()->getDriverName()) {
            'mysql', 'mariadb' => "date_format(transaction_date, '%Y-%m')",
            'pgsql' => "to_char(transaction_date, 'YYYY-MM')",
            default => "strftime('%Y-%m', transaction_date)",
        };
        $favouriteStation = (clone $baseTransactions)
            ->selectRaw('station_name, count(*) as visits')
            ->whereNotNull('station_name')
            ->groupBy('station_name')
            ->orderByDesc('visits')
            ->first();

        $pendingInvitations = TeamInvitation::query()
            ->with(['inviter', 'team'])
            ->whereRaw('LOWER(email) = ?', [$email])
            ->whereNull('accepted_at')
            ->where(fn ($query) => $query
                ->whereNull('expires_at')
                ->orWhere('expires_at', '>=', now()))
            ->latest()
            ->get()
            ->map(fn (TeamInvitation $invitation) => [
                'code' => $invitation->code,
                'inviterName' => $invitation->inviter->name,
                'team' => [
                    'name' => $invitation->team->name,
                    'slug' => $invitation->team->slug,
                ],
            ]);

        return Inertia::render('dashboard', [
            'pendingInvitations' => $pendingInvitations,
            'stats' => [
                'lifetimeSpending' => (float) $lifetimeSpending,
                'thisMonthSpending' => (float) $thisMonthSpending,
                'thisYearSpending' => (float) $thisYearSpending,
                'totalLitres' => (float) $totalLitres,
                'averagePrice' => $averagePrice ? (float) $averagePrice : null,
                'favouriteStation' => $favouriteStation?->station_name,
                'transactionCount' => (clone $baseTransactions)->count(),
            ],
            'monthlySpending' => (clone $baseTransactions)
                ->selectRaw("{$monthExpression} as month, sum(total) as total")
                ->whereNotNull('transaction_date')
                ->where('transaction_date', '>=', now()->subMonths(11)->startOfMonth()->toDateString())
                ->groupBy('month')
                ->orderBy('month')
                ->get()
                ->map(fn ($row) => ['month' => $row->month, 'total' => (float) $row->total]),
            'recentTransactions' => (clone $baseTransactions)
                ->latest('transaction_date')
                ->latest('transaction_time')
                ->limit(8)
                ->get()
                ->map(fn (Transaction $transaction) => [
                    'id' => $transaction->id,
                    'date' => $transaction->transaction_date?->toDateString(),
                    'station' => $transaction->station_name,
                    'fuelType' => $transaction->fuel_type,
                    'litres' => $transaction->litres,
                    'total' => $transaction->total,
                ]),
            'latestImport' => ImportHistory::query()
                ->where('user_id', $user->id)
                ->latest('started_at')
                ->first()?->only([
                    'started_at',
                    'finished_at',
                    'records_imported',
                    'duplicates',
                    'failed',
                    'status',
                ]),
        ]);
    }
}
