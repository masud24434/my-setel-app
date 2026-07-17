<?php

namespace App\Http\Controllers\Setel;

use App\Http\Controllers\Controller;
use App\Models\ImportHistory;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ImportHistoryController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('imports/index', [
            'imports' => ImportHistory::query()
                ->where('user_id', $user->id)
                ->latest('started_at')
                ->paginate(15)
                ->through(fn (ImportHistory $import) => [
                    'id' => $import->id,
                    'provider' => $import->provider,
                    'started_at' => $import->started_at?->toISOString(),
                    'finished_at' => $import->finished_at?->toISOString(),
                    'records_imported' => $import->records_imported,
                    'duplicates' => $import->duplicates,
                    'failed' => $import->failed,
                    'status' => $import->status,
                    'message' => $import->message,
                ]),
            'endpoint' => route('api.setel.transactions.import', ['user' => $user]),
        ]);
    }
}
