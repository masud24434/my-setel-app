<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ImportHistory;
use App\Models\User;
use App\Services\SetelImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;

class SetelTransactionImportController extends Controller
{
    public function __invoke(Request $request, User $user, SetelImportService $importer): JsonResponse
    {
        // abort_unless($this->hasValidAccess($request, $user), 403, 'A valid import token is required.');

        $validated = $request->validate([
            'transactions' => ['nullable', 'array', 'min:1'],
            'transactions.*' => ['nullable', 'array'],
            'metadata' => ['nullable'],
            'file' => ['nullable', 'file', 'mimetypes:text/csv,text/plain,application/csv,application/vnd.ms-excel'],
        ]);

        $records = [];
        $metadata = $this->normalizeMetadata($validated['metadata'] ?? null);

        if ($request->hasFile('file') && $request->file('file') instanceof UploadedFile && $request->file('file')->isValid()) {
            $file = $request->file('file');
            $records = $this->parseCsvTransactions($file);
            $metadata = array_merge($metadata, [
                'source' => 'csv_upload',
                'filename' => $file->getClientOriginalName(),
            ]);
        } elseif (! empty($validated['transactions']) && is_array($validated['transactions'])) {
            $records = $validated['transactions'];
        } else {
            return response()->json([
                'message' => 'Please provide either a CSV file or a transactions payload.',
            ], 422);
        }

        $history = ImportHistory::query()->create([
            // 'user_id' => $user->id,
            'provider' => 'setel',
            'started_at' => now(),
            'status' => 'running',
            'metadata' => $metadata,
        ]);

        $summary = $importer->import($user, $records, $history);

        return response()->json([
            'status' => $summary['failed'] > 0 ? 'completed_with_errors' : 'completed',
            'records' => count($records),
            ...$summary,
        ]);
    }

    private function hasValidAccess(Request $request, User $user): bool
    {
        $token = config('services.setel.import_token');

        if (is_string($token) && $token !== '' && hash_equals($token, (string) $request->bearerToken())) {
            return true;
        }

        return Auth::check() && (int) Auth::id() === (int) $user->id;
    }

    private function normalizeMetadata(mixed $metadata): array
    {
        if (is_array($metadata)) {
            return $metadata;
        }

        if (is_string($metadata) && $metadata !== '') {
            $decoded = json_decode($metadata, true);

            if (is_array($decoded)) {
                return $decoded;
            }
        }

        return [];
    }

    private function parseCsvTransactions(UploadedFile $file): array
    {
        $path = $file->getRealPath();

        if (! is_string($path) || ! is_file($path)) {
            return [];
        }

        $handle = fopen($path, 'rb');

        if ($handle === false) {
            return [];
        }

        $records = [];

        while (($row = fgetcsv($handle)) !== false) {
            if ($row === [null] || $row === false) {
                continue;
            }

            $row = array_map(fn ($value) => $value === null ? null : trim((string) $value), $row);

            if (count($row) < 4) {
                continue;
            }

            if (count($row) >= 4 && $this->looksLikeStatementHeader($row)) {
                continue;
            }

            if (! $this->looksLikeTransactionRow($row)) {
                continue;
            }

            $records[] = $this->normalizeCsvRow($row);
        }

        fclose($handle);

        return $records;
    }

    private function looksLikeStatementHeader(array $row): bool
    {
        $joined = implode(' ', array_filter($row));

        return str_contains($joined, 'Statement period')
            || str_contains($joined, 'Customer name')
            || str_contains($joined, 'Starting Setel wallet balance')
            || str_contains($joined, 'Total Spent')
            || str_contains($joined, 'When,Transaction details,Payment Method,Amount (RM)');
    }

    private function looksLikeTransactionRow(array $row): bool
    {
        $dateValue = $row[0] ?? '';

        return preg_match('/^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}/', (string) $dateValue) === 1;
    }

    private function normalizeCsvRow(array $row): array
    {
        $dateTimeValue = (string) ($row[0] ?? '');
        $details = (string) ($row[1] ?? '');
        $paymentMethod = (string) ($row[2] ?? '');
        $amount = $this->parseAmount($row[3] ?? '0');

        $carbon = Carbon::parse($dateTimeValue);
        $transactionId = $this->extractTransactionId($details);

        return [
            'transaction_id' => $transactionId,
            'receipt_no' => $transactionId,
            'transaction_date' => $carbon->toDateString(),
            'transaction_time' => $carbon->format('H:i:s'),
            'station_name' => $this->extractStationName($details),
            'fuel_type' => $this->extractFuelType($details),
            'litres' => $this->extractLitres($details),
            'price_per_litre' => $this->extractPricePerLitre($details),
            'total' => $amount,
            'payment_method' => $paymentMethod !== '' ? $paymentMethod : null,
            'raw_data' => [
                'source' => 'setel_csv',
                'when' => $dateTimeValue,
                'details' => $details,
                'payment_method' => $paymentMethod,
                'amount' => $amount,
            ],
        ];
    }

    private function parseAmount(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }

        $clean = preg_replace('/[^0-9.-]/', '', (string) $value);

        if ($clean === '' || $clean === '-') {
            return null;
        }

        $amount = (float) $clean;

        return $amount < 0 ? abs($amount) : $amount;
    }

    private function extractTransactionId(string $details): ?string
    {
        preg_match('/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i', $details, $matches);

        return $matches[0] ?? null;
    }

    private function extractStationName(string $details): ?string
    {
        if (preg_match('/^Fuel -\s*(.+)$/m', $details, $matches)) {
            return trim($matches[1]);
        }

        if (preg_match('/^Automated Parking -\s*(.+)$/m', $details, $matches)) {
            return trim($matches[1]);
        }

        return null;
    }

    private function extractFuelType(string $details): ?string
    {
        if (preg_match('/^([A-Za-z0-9 .]+?)\s*\(/m', $details, $matches)) {
            return trim($matches[1]);
        }

        return null;
    }

    private function extractLitres(string $details): ?float
    {
        if (preg_match('/\*\s*([0-9]+(?:\.[0-9]+)?)\s*L/i', $details, $matches)) {
            return (float) $matches[1];
        }

        return null;
    }

    private function extractPricePerLitre(string $details): ?float
    {
        if (preg_match('/\(RM([0-9]+(?:\.[0-9]+)?)\/L\)/i', $details, $matches)) {
            return (float) $matches[1];
        }

        return null;
    }
}
