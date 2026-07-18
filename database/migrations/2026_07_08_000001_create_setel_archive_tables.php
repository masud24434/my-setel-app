<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('provider')->default('setel');
            $table->string('transaction_id')->nullable();
            $table->string('receipt_no')->nullable();
            $table->date('transaction_date')->nullable();
            $table->time('transaction_time')->nullable();
            $table->string('station_name')->nullable();
            $table->text('station_address')->nullable();
            $table->string('fuel_type')->nullable();
            $table->string('pump_number')->nullable();
            $table->decimal('litres', 10, 3)->nullable();
            $table->decimal('price_per_litre', 10, 3)->nullable();
            $table->decimal('subtotal', 10, 2)->nullable();
            $table->decimal('discount', 10, 2)->nullable();
            $table->string('voucher')->nullable();
            $table->decimal('cashback', 10, 2)->nullable();
            $table->decimal('total', 10, 2)->nullable();
            $table->string('payment_method')->nullable();
            $table->integer('mesra_earned')->nullable();
            $table->integer('mesra_redeemed')->nullable();
            $table->string('vehicle')->nullable();
            $table->string('plate_number')->nullable();
            $table->json('raw_data')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'provider', 'transaction_id']);
            $table->unique(['user_id', 'provider', 'receipt_no', 'transaction_date']);
            $table->index(['user_id', 'transaction_date']);
        });

        Schema::create('import_histories', function (Blueprint $table) {
            $table->id();
            // $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->integer('user_id')->default(0);
            $table->string('provider')->default('setel');
            $table->timestamp('started_at');
            $table->timestamp('finished_at')->nullable();
            $table->unsignedInteger('records_imported')->default(0);
            $table->unsignedInteger('duplicates')->default(0);
            $table->unsignedInteger('failed')->default(0);
            $table->string('status')->default('running');
            $table->text('message')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'started_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('import_histories');
        Schema::dropIfExists('transactions');
    }
};
