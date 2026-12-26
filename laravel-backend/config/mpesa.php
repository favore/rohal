<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Safaricom Daraja M-Pesa Environment
    |--------------------------------------------------------------------------
    | Accepted values: "sandbox" or "production"
    */
    'environment' => env('MPESA_ENVIRONMENT', 'production'),

    /*
    |--------------------------------------------------------------------------
    | Daraja API Credentials (Server-Side Only — Never Expose to Frontend)
    |--------------------------------------------------------------------------
    */
    'consumer_key' => env('MPESA_CONSUMER_KEY', ''),
    'consumer_secret' => env('MPESA_CONSUMER_SECRET', ''),
    'passkey' => env('MPESA_PASSKEY', ''),

    /*
    |--------------------------------------------------------------------------
    | Business Shortcode & Type
    |--------------------------------------------------------------------------
    | shortcode_type: "paybill" (CustomerPayBillOnline) or "till" (CustomerBuyGoodsOnline)
    | For Till numbers, party_b can differ from shortcode (store head-office vs till).
    */
    'shortcode' => env('MPESA_SHORTCODE', '4114283'),
    'shortcode_type' => strtolower(env('MPESA_SHORTCODE_TYPE', 'paybill')),
    'party_b' => env('MPESA_PARTY_B', env('MPESA_SHORTCODE', '4114283')),

    /*
    |--------------------------------------------------------------------------
    | Reference, Description & Callback
    |--------------------------------------------------------------------------
    */
    'account_reference' => env('MPESA_ACCOUNT_REFERENCE', 'ROHALTECH'),
    'transaction_desc' => env('MPESA_TRANSACTION_DESC', 'Rohal Tech Online Purchase'),
    'callback_url' => env('MPESA_CALLBACK_URL', ''),

    /*
    |--------------------------------------------------------------------------
    | Optional Webhook Token for Extra Callback Verification
    |--------------------------------------------------------------------------
    | If set, Safaricom must call:
    |   {MPESA_CALLBACK_URL}?token={MPESA_CALLBACK_TOKEN}
    | (Or omit to keep standard Safaricom callback URL without query token.)
    */
    'callback_token' => env('MPESA_CALLBACK_TOKEN', ''),
];
