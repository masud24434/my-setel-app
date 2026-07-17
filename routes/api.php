<?php

use App\Http\Controllers\Api\SetelTransactionImportController;
use Illuminate\Support\Facades\Route;

Route::post('users/{user}/setel/transactions', SetelTransactionImportController::class)
    ->name('api.setel.transactions.import');
