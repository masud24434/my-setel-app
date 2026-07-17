<?php

namespace App\Services;

use App\Models\ImportHistory;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;

class SetelImportService
{
    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return array{imported: int, duplicates: int, failed: int, errors: array<int, string>}
     */
    public function import(User $user, array $records, ?ImportHistory $history = null): array
    {
        $summary = [
            'imported' => 0,
            'duplicates' => 0,
            'failed' => 0,
            'errors' => [],
        ];

        foreach ($records as $index => $record) {
            try {
                $data = $this->normalize($record);

                if ($this->isDuplicate($user, $data)) {
                    $summary['duplicates']++;

                    continue;
                }

                Transaction::query()->create([
                    ...$data,
                    'user_id' => $user->id,
                    'provider' => 'setel',
                    'raw_data' => $record,
                ]);

                $summary['imported']++;
            } catch (\Throwable $exception) {
                $summary['failed']++;
                $summary['errors'][] = 'Record '.($index + 1).': '.$exception->getMessage();
            }
        }

        if ($history) {
            $history->update([
                'finished_at' => now(),
                'records_imported' => $summary['imported'],
                'duplicates' => $summary['duplicates'],
                'failed' => $summary['failed'],
                'status' => $summary['failed'] > 0 ? 'completed_with_errors' : 'completed',
                'message' => $summary['errors'] === [] ? null : implode("\n", array_slice($summary['errors'], 0, 10)),
            ]);
        }

        return $summary;
    }

    /**
     * @param  array<string, mixed>  $record
     * @return array<string, mixed>
     */
    private function normalize(array $record): array
    {
        $date = Arr::get($record, 'transaction_date', Arr::get($record, 'date'));
        $time = Arr::get($record, 'transaction_time', Arr::get($record, 'time'));

        return [
            'transaction_id' => $this->stringOrNull($record, 'transaction_id'),
            'receipt_no' => $this->stringOrNull($record, 'receipt_no'),
            'transaction_date' => $date ? Carbon::parse((string) $date)->toDateString() : null,
            'transaction_time' => $time ? Carbon::parse((string) $time)->format('H:i:s') : null,
            'station_name' => $this->stringOrNull($record, 'station_name'),
            'station_address' => $this->stringOrNull($record, 'station_address'),
            'fuel_type' => $this->stringOrNull($record, 'fuel_type'),
            'pump_number' => $this->stringOrNull($record, 'pump_number'),
            'litres' => $this->numberOrNull($record, 'litres'),
            'price_per_litre' => $this->numberOrNull($record, 'price_per_litre'),
            'subtotal' => $this->numberOrNull($record, 'subtotal'),
            'discount' => $this->numberOrNull($record, 'discount'),
            'voucher' => $this->stringOrNull($record, 'voucher'),
            'cashback' => $this->numberOrNull($record, 'cashback'),
            'total' => $this->numberOrNull($record, 'total'),
            'payment_method' => $this->stringOrNull($record, 'payment_method'),
            'mesra_earned' => $this->integerOrNull($record, 'mesra_earned'),
            'mesra_redeemed' => $this->integerOrNull($record, 'mesra_redeemed'),
            'vehicle' => $this->stringOrNull($record, 'vehicle'),
            'plate_number' => $this->stringOrNull($record, 'plate_number'),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function isDuplicate(User $user, array $data): bool
    {
        return Transaction::query()
            ->where('user_id', $user->id)
            ->where('provider', 'setel')
            ->where(function ($query) use ($data) {
                $query->when($data['transaction_id'], fn ($query) => $query->orWhere('transaction_id', $data['transaction_id']))
                    ->when(
                        $data['receipt_no'] && $data['transaction_date'],
                        fn ($query) => $query->orWhere(fn ($query) => $query
                            ->where('receipt_no', $data['receipt_no'])
                            ->where('transaction_date', $data['transaction_date']))
                    );
            })
            ->exists();
    }

    /**
     * @param  array<string, mixed>  $record
     */
    private function stringOrNull(array $record, string $key): ?string
    {
        $value = Arr::get($record, $key);

        return filled($value) ? trim((string) $value) : null;
    }

    /**
     * @param  array<string, mixed>  $record
     */
    private function numberOrNull(array $record, string $key): ?float
    {
        $value = Arr::get($record, $key);

        if (! filled($value)) {
            return null;
        }

        return (float) preg_replace('/[^0-9.-]/', '', (string) $value);
    }

    /**
     * @param  array<string, mixed>  $record
     */
    private function integerOrNull(array $record, string $key): ?int
    {
        $value = $this->numberOrNull($record, $key);

        return $value === null ? null : (int) $value;
    }
}
