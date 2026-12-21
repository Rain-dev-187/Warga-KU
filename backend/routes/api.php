<?php

use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CashController;
use App\Http\Controllers\Api\DueController;
use App\Http\Controllers\Api\PublicationController;
use App\Http\Controllers\Api\TicketController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::get('/announcements', [PublicationController::class, 'index'])->defaults('type', 'announcement');
Route::get('/announcements/{publication}', [PublicationController::class, 'show'])->defaults('type', 'announcement');
Route::get('/agendas', [PublicationController::class, 'index'])->defaults('type', 'agenda');
Route::get('/agendas/{publication}', [PublicationController::class, 'show'])->defaults('type', 'agenda');

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::middleware('role:Pengurus RT,Admin RT')->group(function () {
        Route::post('/announcements', [PublicationController::class, 'store'])->defaults('type', 'announcement');
        Route::match(['put', 'patch'], '/announcements/{publication}', [PublicationController::class, 'update'])->defaults('type', 'announcement');
        Route::post('/announcements/{publication}/archive', [PublicationController::class, 'archive'])->defaults('type', 'announcement');
        Route::post('/agendas', [PublicationController::class, 'store'])->defaults('type', 'agenda');
        Route::match(['put', 'patch'], '/agendas/{publication}', [PublicationController::class, 'update'])->defaults('type', 'agenda');
        Route::post('/agendas/{publication}/archive', [PublicationController::class, 'archive'])->defaults('type', 'agenda');

        Route::get('/dues', [DueController::class, 'index']);
        Route::post('/dues', [DueController::class, 'store']);
        Route::patch('/dues/{due}', [DueController::class, 'update']);
        Route::post('/dues/{due}/payments', [DueController::class, 'payment']);

        Route::post('/cash/transactions', [CashController::class, 'store']);
        Route::patch('/cash/transactions/{transaction}', [CashController::class, 'update']);

        Route::patch('/tickets/{ticket}/status', [TicketController::class, 'updateStatus']);
    });

    Route::get('/cash/summary', [CashController::class, 'summary']);
    Route::get('/cash/transactions', [CashController::class, 'index']);
    Route::get('/cash/transactions/{transaction}', [CashController::class, 'show']);

    Route::get('/dues/mine', [DueController::class, 'mine']);
    Route::get('/dues/{due}', [DueController::class, 'show']);

    Route::get('/tickets', [TicketController::class, 'index']);
    Route::post('/tickets', [TicketController::class, 'store'])->middleware('role:Warga');
    Route::get('/tickets/number/{number}', [TicketController::class, 'byNumber']);
    Route::get('/tickets/{ticket}', [TicketController::class, 'show']);
    Route::get('/ticket-attachments/{attachment}/download', [TicketController::class, 'download'])
        ->whereNumber('attachment')
        ->name('ticket-attachments.download');

    Route::middleware('role:Admin RT')->prefix('admin')->group(function () {
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::patch('/users/{user}', [AdminUserController::class, 'update']);
    });
});
