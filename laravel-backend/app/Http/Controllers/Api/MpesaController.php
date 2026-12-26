<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MpesaController extends Controller
{
    /**
     * GET /api/v1/mpesa/status
     * Returns non-secret configuration status so the admin UI can verify .env setup.
     * Never exposes consumer_key, consumer_secret, passkey, or callback_token.
     */
    public function status(): JsonResponse
    {
        $missing = $this->getMissingEnvKeys();
        $callbackUrl = trim((string) config('mpesa.callback_url'));

        return response()->json([
            'configured' => count($missing) === 0,
            'missingKeys' => $missing,
            'environment' => $this->getEnvironment(),
            'shortcode' => (string) config('mpesa.shortcode'),
            'shortcodeType' => $this->getShortcodeType(),
            'accountReference' => (string) config('mpesa.account_reference', 'ROHALTECH'),
            'hasCallbackUrl' => $callbackUrl !== '' && str_starts_with(strtolower($callbackUrl), 'https://'),
            'hasCallbackToken' => trim((string) config('mpesa.callback_token')) !== '',
        ]);
    }

    /**
     * POST /api/v1/mpesa/test-credentials (auth:sanctum)
     * Verifies Daraja OAuth credentials directly from Laravel .env against Safaricom.
     */
    public function testCredentials(): JsonResponse
    {
        $missing = $this->getMissingEnvKeys();
        if (count($missing) > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Missing required Laravel .env variables: ' . implode(', ', $missing),
                'missingKeys' => $missing,
            ], 422);
        }

        try {
            $token = $this->fetchAccessToken(true);
            return response()->json([
                'success' => true,
                'environment' => $this->getEnvironment(),
                'shortcode' => (string) config('mpesa.shortcode'),
                'shortcodeType' => $this->getShortcodeType(),
                'message' => sprintf(
                    'Safaricom Daraja %s OAuth verified using Laravel .env credentials.',
                    strtoupper($this->getEnvironment())
                ),
                'details' => 'Access token issued (length: ' . strlen($token) . ' chars). Secrets stay strictly on the server.',
            ]);
        } catch (\Throwable $e) {
            Log::warning('M-Pesa Daraja credential test failed', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 502);
        }
    }

    /**
     * POST /api/v1/mpesa/stkpush
     * Initiates a Lipa na M-Pesa Online STK Push using server-side .env credentials.
     */
    public function stkPush(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:24'],
            'amount' => ['required', 'numeric', 'min:1', 'max:250000'],
            'orderNumber' => ['required', 'string', 'max:64'],
            'accountReference' => ['nullable', 'string', 'max:32'],
            'transactionDesc' => ['nullable', 'string', 'max:64'],
        ]);

        $missing = $this->getMissingEnvKeys();
        if (count($missing) > 0) {
            return response()->json([
                'success' => false,
                'error' => 'M-Pesa server configuration is incomplete. Set ' . implode(', ', $missing) . ' in Laravel .env.',
            ], 503);
        }

        $phone = $this->normalizeKenyanPhone($data['phone']);
        if ($phone === null) {
            return response()->json([
                'success' => false,
                'error' => 'Enter a valid Kenyan M-Pesa phone number (e.g. 07XX XXX XXX or 2547XXXXXXXX).',
            ], 422);
        }

        $amount = (int) round((float) $data['amount']);
        $shortcode = trim((string) config('mpesa.shortcode'));
        $partyB = trim((string) config('mpesa.party_b', $shortcode)) ?: $shortcode;
        $passkey = trim((string) config('mpesa.passkey'));
        $shortcodeType = $this->getShortcodeType();
        $transactionType = $shortcodeType === 'till'
            ? 'CustomerBuyGoodsOnline'
            : 'CustomerPayBillOnline';

        $accountRef = substr(
            preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($data['accountReference'] ?? config('mpesa.account_reference', 'ROHALTECH'))),
            0,
            12
        ) ?: 'ROHALTECH';

        $description = substr(
            trim((string) ($data['transactionDesc'] ?? config('mpesa.transaction_desc', 'Rohal Purchase'))),
            0,
            13
        ) ?: 'RohalOrder';

        $callbackUrl = $this->buildCallbackUrl();
        $timestamp = now('Africa/Nairobi')->format('YmdHis');
        $password = base64_encode($shortcode . $passkey . $timestamp);

        try {
            $token = $this->fetchAccessToken();
            $response = Http::withToken($token)
                ->timeout(20)
                ->acceptJson()
                ->post($this->getBaseUrl() . '/mpesa/stkpush/v1/processrequest', [
                    'BusinessShortCode' => $shortcode,
                    'Password' => $password,
                    'Timestamp' => $timestamp,
                    'TransactionType' => $transactionType,
                    'Amount' => $amount,
                    'PartyA' => $phone,
                    'PartyB' => $partyB,
                    'PhoneNumber' => $phone,
                    'CallBackURL' => $callbackUrl,
                    'AccountReference' => $accountRef,
                    'TransactionDesc' => $description,
                ]);

            $payload = $response->json() ?? [];
            $responseCode = (string) ($payload['ResponseCode'] ?? '');
            $checkoutId = (string) ($payload['CheckoutRequestID'] ?? '');

            if (!$response->successful() || $responseCode !== '0' || $checkoutId === '') {
                $errMsg = $payload['errorMessage'] ?? $payload['ResponseDescription'] ?? 'Safaricom rejected the STK Push request.';
                Log::warning('M-Pesa STK Push rejected', [
                    'order_number' => $data['orderNumber'],
                    'status' => $response->status(),
                    'message' => $errMsg,
                ]);
                return response()->json([
                    'success' => false,
                    'error' => $errMsg,
                ], 502);
            }

            DB::table('rohal_mpesa_transactions')->updateOrInsert(
                ['checkout_request_id' => $checkoutId],
                [
                    'merchant_request_id' => $payload['MerchantRequestID'] ?? null,
                    'order_number' => $data['orderNumber'],
                    'phone' => $phone,
                    'amount' => $amount,
                    'status' => 'pending',
                    'result_code' => null,
                    'result_desc' => $payload['CustomerMessage'] ?? 'Awaiting M-Pesa PIN entry.',
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );

            return response()->json([
                'success' => true,
                'checkoutRequestId' => $checkoutId,
                'merchantRequestId' => $payload['MerchantRequestID'] ?? null,
                'customerMessage' => $payload['CustomerMessage'] ?? "STK Push sent to {$phone}. Enter your M-Pesa PIN to complete payment.",
                'phone' => $phone,
            ]);
        } catch (\Throwable $e) {
            Log::error('M-Pesa STK Push exception', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'error' => 'Could not connect to Safaricom Daraja API. Please try again or pay via Paybill QR.',
            ], 502);
        }
    }

    /**
     * GET /api/v1/mpesa/query/{checkoutRequestId}
     * Returns payment status for checkout polling (no customer PII returned).
     */
    public function query(string $checkoutRequestId): JsonResponse
    {
        if (!preg_match('/^[A-Za-z0-9._-]{4,128}$/', $checkoutRequestId)) {
            return response()->json(['status' => 'failed', 'resultDesc' => 'Invalid checkout reference.'], 422);
        }

        $tx = DB::table('rohal_mpesa_transactions')
            ->where('checkout_request_id', $checkoutRequestId)
            ->first();

        if (!$tx) {
            return response()->json(['status' => 'pending', 'resultDesc' => 'Transaction not yet recorded.']);
        }

        if ($tx->status === 'completed') {
            return response()->json([
                'status' => 'completed',
                'receiptNumber' => $tx->mpesa_receipt,
                'resultDesc' => $tx->result_desc ?? 'Payment confirmed.',
            ]);
        }

        if ($tx->status === 'failed') {
            return response()->json([
                'status' => 'failed',
                'resultDesc' => $tx->result_desc ?? 'Payment was cancelled or failed.',
            ]);
        }

        return response()->json([
            'status' => 'pending',
            'resultDesc' => $tx->result_desc ?? 'Awaiting M-Pesa PIN confirmation.',
        ]);
    }

    /**
     * GET /api/v1/mpesa/verify-receipt/{receiptCode}
     * Confirms a Safaricom M-Pesa receipt code against finalized server records (no PII exposed).
     */
    public function verifyReceipt(string $receiptCode): JsonResponse
    {
        $code = strtoupper(trim($receiptCode));
        if (!preg_match('/^[A-Z0-9]{8,12}$/', $code)) {
            return response()->json([
                'verified' => false,
                'message' => 'Enter a valid Safaricom M-Pesa transaction code (8-12 alphanumeric characters).',
            ], 422);
        }

        $tx = DB::table('rohal_mpesa_transactions')
            ->where('mpesa_receipt', $code)
            ->where('status', 'completed')
            ->first();

        if ($tx) {
            return response()->json([
                'verified' => true,
                'receipt' => $code,
                'orderNumber' => $tx->order_number,
                'message' => 'M-Pesa receipt confirmed on server.',
            ]);
        }

        $order = DB::table('rohal_orders')
            ->where('mpesa_receipt', $code)
            ->where('payment_status', 'completed')
            ->first();

        if ($order) {
            return response()->json([
                'verified' => true,
                'receipt' => $code,
                'orderNumber' => $order->order_number,
                'message' => 'M-Pesa receipt confirmed on order records.',
            ]);
        }

        return response()->json([
            'verified' => false,
            'message' => 'Receipt code was not found as a completed payment yet. Wait a moment for Safaricom confirmation and retry.',
        ], 404);
    }

    /**
     * POST /api/v1/mpesa/callback
     * Safaricom STK Push webhook callback. Updates transaction & matching order safely.
     */
    public function callback(Request $request): JsonResponse
    {
        $configuredToken = trim((string) config('mpesa.callback_token'));
        if ($configuredToken !== '') {
            $providedToken = (string) ($request->query('token') ?? $request->header('X-Mpesa-Token') ?? '');
            if (!hash_equals($configuredToken, $providedToken)) {
                Log::warning('M-Pesa callback rejected due to invalid token.');
                return response()->json(['ResultCode' => 1, 'ResultDesc' => 'Unauthorized callback token'], 403);
            }
        }

        $stk = $request->input('Body.stkCallback');
        if (!is_array($stk) || empty($stk['CheckoutRequestID'])) {
            return response()->json(['ResultCode' => 1, 'ResultDesc' => 'Invalid callback payload'], 400);
        }

        $checkoutId = (string) $stk['CheckoutRequestID'];
        $resultCode = (int) ($stk['ResultCode'] ?? 1);
        $resultDesc = substr((string) ($stk['ResultDesc'] ?? ''), 0, 255);

        $tx = DB::table('rohal_mpesa_transactions')
            ->where('checkout_request_id', $checkoutId)
            ->first();

        if (!$tx) {
            Log::warning('M-Pesa callback for unknown CheckoutRequestID', ['checkout_id' => $checkoutId]);
            return response()->json(['ResultCode' => 0, 'ResultDesc' => 'Accepted']);
        }

        // Prevent replay overwrites once finalized
        if ($tx->status === 'completed') {
            return response()->json(['ResultCode' => 0, 'ResultDesc' => 'Already processed']);
        }

        $metadataItems = $stk['CallbackMetadata']['Item'] ?? [];
        $receipt = null;
        $paidAmount = null;
        if (is_array($metadataItems)) {
            foreach ($metadataItems as $item) {
                $name = $item['Name'] ?? '';
                if ($name === 'MpesaReceiptNumber' && isset($item['Value'])) {
                    $receipt = substr((string) $item['Value'], 0, 64);
                } elseif ($name === 'Amount' && isset($item['Value']) && is_numeric($item['Value'])) {
                    $paidAmount = (float) $item['Value'];
                }
            }
        }

        if ($resultCode === 0) {
            $expectedAmount = (float) $tx->amount;
            $amountValid = $paidAmount === null || $paidAmount >= ($expectedAmount - 1);

            if (!$amountValid) {
                DB::table('rohal_mpesa_transactions')
                    ->where('checkout_request_id', $checkoutId)
                    ->update([
                        'status' => 'failed',
                        'mpesa_receipt' => $receipt,
                        'result_code' => $resultCode,
                        'result_desc' => 'Paid amount is below expected order total.',
                        'updated_at' => now(),
                    ]);
                return response()->json(['ResultCode' => 0, 'ResultDesc' => 'Accepted']);
            }

            DB::table('rohal_mpesa_transactions')
                ->where('checkout_request_id', $checkoutId)
                ->update([
                    'status' => 'completed',
                    'mpesa_receipt' => $receipt,
                    'result_code' => 0,
                    'result_desc' => $resultDesc ?: 'Payment confirmed.',
                    'updated_at' => now(),
                ]);

            $this->markOrderPaid((string) $tx->order_number, $receipt, $checkoutId);
        } else {
            DB::table('rohal_mpesa_transactions')
                ->where('checkout_request_id', $checkoutId)
                ->update([
                    'status' => 'failed',
                    'result_code' => $resultCode,
                    'result_desc' => $resultDesc ?: 'Payment cancelled or failed.',
                    'updated_at' => now(),
                ]);
        }

        return response()->json(['ResultCode' => 0, 'ResultDesc' => 'Accepted']);
    }

    private function markOrderPaid(string $orderNumber, ?string $receipt, string $checkoutId): void
    {
        $order = DB::table('rohal_orders')->where('order_number', $orderNumber)->first();
        if (!$order) {
            return;
        }

        $payment = json_decode($order->payment ?? '{}', true) ?: [];
        $payment['status'] = 'completed';
        if ($receipt) {
            $payment['mpesaReceipt'] = $receipt;
        }
        $payment['checkoutRequestId'] = $checkoutId;
        $payment['paidAt'] = now()->toIso8601String();

        $timeline = json_decode($order->timeline ?? '[]', true) ?: [];
        $timeline[] = [
            'status' => 'confirmed',
            'timestamp' => now()->toIso8601String(),
            'note' => $receipt
                ? "M-Pesa payment confirmed automatically ({$receipt})."
                : 'M-Pesa payment confirmed automatically.',
        ];

        DB::table('rohal_orders')
            ->where('id', $order->id)
            ->update([
                'status' => $order->status === 'placed' ? 'confirmed' : $order->status,
                'payment_status' => 'completed',
                'mpesa_receipt' => $receipt ?? $order->mpesa_receipt,
                'payment' => json_encode($payment),
                'timeline' => json_encode($timeline),
                'updated_at' => now(),
            ]);
    }

    private function fetchAccessToken(bool $forceRefresh = false): string
    {
        $cacheKey = 'rohal_mpesa_oauth_' . $this->getEnvironment();
        if (!$forceRefresh && Cache::has($cacheKey)) {
            $cached = (string) Cache::get($cacheKey);
            if ($cached !== '') {
                return $cached;
            }
        }

        $key = trim((string) config('mpesa.consumer_key'));
        $secret = trim((string) config('mpesa.consumer_secret'));

        $response = Http::withBasicAuth($key, $secret)
            ->timeout(15)
            ->acceptJson()
            ->get($this->getBaseUrl() . '/oauth/v1/generate', ['grant_type' => 'client_credentials']);

        $json = $response->json() ?? [];
        $token = (string) ($json['access_token'] ?? '');

        if (!$response->successful() || $token === '') {
            $msg = $json['errorMessage'] ?? $json['error_description'] ?? 'Safaricom rejected MPESA_CONSUMER_KEY / MPESA_CONSUMER_SECRET.';
            throw new \RuntimeException($msg);
        }

        $ttlSeconds = max(60, ((int) ($json['expires_in'] ?? 3599)) - 120);
        Cache::put($cacheKey, $token, $ttlSeconds);

        return $token;
    }

    private function getEnvironment(): string
    {
        return strtolower((string) config('mpesa.environment', 'production')) === 'sandbox'
            ? 'sandbox'
            : 'production';
    }

    private function getShortcodeType(): string
    {
        return strtolower((string) config('mpesa.shortcode_type', 'paybill')) === 'till'
            ? 'till'
            : 'paybill';
    }

    private function getBaseUrl(): string
    {
        // Strict allowlist — never accepts URL from client input
        return $this->getEnvironment() === 'sandbox'
            ? 'https://sandbox.safaricom.co.ke'
            : 'https://api.safaricom.co.ke';
    }

    private function buildCallbackUrl(): string
    {
        $url = trim((string) config('mpesa.callback_url'));
        $token = trim((string) config('mpesa.callback_token'));
        if ($token !== '' && !str_contains($url, 'token=')) {
            $separator = str_contains($url, '?') ? '&' : '?';
            $url .= $separator . 'token=' . urlencode($token);
        }
        return $url;
    }

    private function getMissingEnvKeys(): array
    {
        $required = [
            'MPESA_CONSUMER_KEY' => config('mpesa.consumer_key'),
            'MPESA_CONSUMER_SECRET' => config('mpesa.consumer_secret'),
            'MPESA_PASSKEY' => config('mpesa.passkey'),
            'MPESA_SHORTCODE' => config('mpesa.shortcode'),
            'MPESA_CALLBACK_URL' => config('mpesa.callback_url'),
        ];

        $missing = [];
        foreach ($required as $envName => $value) {
            if (trim((string) $value) === '') {
                $missing[] = $envName;
            }
        }
        return $missing;
    }

    private function normalizeKenyanPhone(string $raw): ?string
    {
        $digits = preg_replace('/\D+/', '', $raw) ?? '';
        if (str_starts_with($digits, '0') && strlen($digits) === 10) {
            $digits = '254' . substr($digits, 1);
        } elseif (strlen($digits) === 9 && (str_starts_with($digits, '7') || str_starts_with($digits, '1'))) {
            $digits = '254' . $digits;
        }

        return preg_match('/^254[17]\d{8}$/', $digits) ? $digits : null;
    }
}
