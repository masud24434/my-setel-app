<?php

namespace Tests\Feature;

use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SetelImportTest extends TestCase
{
    use RefreshDatabase;

    public function test_setel_import_requires_a_valid_token(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson(route('api.setel.transactions.import', ['user' => $user]), [
            'transactions' => [
                ['receipt_no' => 'R001'],
            ],
        ]);

        $response->assertForbidden();
    }

    public function test_setel_import_stores_transactions_and_skips_duplicates(): void
    {
        config(['services.setel.import_token' => 'secret-token']);

        $user = User::factory()->create();

        $payload = [
            'transactions' => [
                [
                    'transaction_id' => 'txn-001',
                    'receipt_no' => 'R001',
                    'transaction_date' => '2026-07-08',
                    'transaction_time' => '14:30',
                    'station_name' => 'PETRONAS Demo',
                    'fuel_type' => 'RON95',
                    'litres' => '20.5 L',
                    'price_per_litre' => 'RM 2.05',
                    'total' => 'RM 42.03',
                ],
                [
                    'transaction_id' => 'txn-001',
                    'receipt_no' => 'R001',
                    'transaction_date' => '2026-07-08',
                    'total' => 'RM 42.03',
                ],
            ],
        ];

        $response = $this
            ->withToken('secret-token')
            ->postJson(route('api.setel.transactions.import', ['user' => $user]), $payload);

        $response
            ->assertOk()
            ->assertJsonPath('imported', 1)
            ->assertJsonPath('duplicates', 1)
            ->assertJsonPath('failed', 0);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $user->id,
            'transaction_id' => 'txn-001',
            'receipt_no' => 'R001',
            'station_name' => 'PETRONAS Demo',
        ]);

        $this->assertSame(1, Transaction::query()->count());
    }
}
