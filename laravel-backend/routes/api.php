<?php

use App\Http\Controllers\Api\MpesaController;
use App\Http\Controllers\Api\StorefrontApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public health & storefront endpoints
    Route::get('/health', [StorefrontApiController::class, 'health']);
    Route::get('/products', [StorefrontApiController::class, 'listProducts']);
    Route::get('/settings', [StorefrontApiController::class, 'getSettings']);
    Route::get('/plugins', [StorefrontApiController::class, 'listPlugins']);
    Route::post('/orders', [StorefrontApiController::class, 'createOrder']);
    Route::get('/orders/track', [StorefrontApiController::class, 'trackOrders']);
    Route::get('/reviews', [StorefrontApiController::class, 'listReviews']);
    Route::post('/products/{productId}/reviews', [StorefrontApiController::class, 'submitReview']);
    Route::post('/inquiries', [StorefrontApiController::class, 'createInquiry']);

    // Server-side M-Pesa Daraja endpoints (all credentials read from Laravel .env)
    Route::prefix('mpesa')->group(function () {
        Route::get('/status', [MpesaController::class, 'status']);
        Route::post('/stkpush', [MpesaController::class, 'stkPush'])->middleware('throttle:10,1');
        Route::get('/query/{checkoutRequestId}', [MpesaController::class, 'query'])->middleware('throttle:60,1');
        Route::get('/verify-receipt/{receiptCode}', [MpesaController::class, 'verifyReceipt'])->middleware('throttle:30,1');
        Route::post('/callback', [MpesaController::class, 'callback']);
    });

    // Sanctum token authentication
    Route::post('/auth/login', [StorefrontApiController::class, 'login']);

    // Protected staff/admin endpoints
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [StorefrontApiController::class, 'me']);
        Route::post('/auth/logout', [StorefrontApiController::class, 'logout']);

        Route::post('/mpesa/test-credentials', [MpesaController::class, 'testCredentials']);

        Route::post('/products', [StorefrontApiController::class, 'saveProduct']);
        Route::delete('/products/{productId}', [StorefrontApiController::class, 'deleteProduct']);

        Route::get('/orders', [StorefrontApiController::class, 'listOrders']);
        Route::put('/orders/{orderId}', [StorefrontApiController::class, 'updateOrder']);

        Route::post('/settings', [StorefrontApiController::class, 'saveSettings']);
        Route::post('/plugins/{pluginId}', [StorefrontApiController::class, 'savePlugin']);
        Route::delete('/plugins/{pluginId}', [StorefrontApiController::class, 'deletePlugin']);

        Route::patch('/reviews/{reviewId}/moderate', [StorefrontApiController::class, 'moderateReview']);
        Route::delete('/reviews/{reviewId}', [StorefrontApiController::class, 'deleteReview']);

        Route::get('/inquiries', [StorefrontApiController::class, 'listInquiries']);
        Route::patch('/inquiries/{inquiryId}', [StorefrontApiController::class, 'updateInquiry']);
        Route::delete('/inquiries/{inquiryId}', [StorefrontApiController::class, 'deleteInquiry']);
    });
});
