<?php

use App\Http\Controllers\Admin\DashboardController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => redirect('/admin'));

Auth::routes(['register' => false]);

Route::middleware(['auth'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/products', [DashboardController::class, 'products'])->name('products');
    Route::get('/orders', [DashboardController::class, 'orders'])->name('orders');
    Route::get('/reviews', [DashboardController::class, 'reviews'])->name('reviews');
    Route::get('/inquiries', [DashboardController::class, 'inquiries'])->name('inquiries');
    Route::get('/plugins', [DashboardController::class, 'plugins'])->name('plugins');
    Route::get('/settings', [DashboardController::class, 'settings'])->name('settings');
    Route::get('/staff', [DashboardController::class, 'staff'])->name('staff');
});
