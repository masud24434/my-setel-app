<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ImportHistory;
use App\Models\User;
use App\Services\SetelImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SetelTransactionImportController extends Controller
{
    public function __invoke(Request $request, User $user, SetelImportService $importer): JsonResponse
    {
        abort_unless($this->hasValidToken($request), 403, 'A valid import token is required.');

        $validated = $request->validate([
            'transactions' => ['required', 'array', 'min:1'],
            'transactions.*' => ['array'],
            'metadata' => ['array'],
        ]);

        $history = ImportHistory::query()->create([
            'user_id' => $user->id,
            'provider' => 'setel',
            'started_at' => now(),
            'status' => 'running',
            'metadata' => $validated['metadata'] ?? null,
        ]);

        $summary = $importer->import($user, $validated['transactions'], $history);

        return response()->json([
            'status' => $summary['failed'] > 0 ? 'completed_with_errors' : 'completed',
            ...$summary,
        ]);
    }

    private function hasValidToken(Request $request): bool
    {
        $token = config('services.setel.import_token');

        return is_string($token)
            && $token !== ''
            && hash_equals($token, (string) $request->bearerToken());
    }
}
