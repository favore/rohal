# Rohal Online — Laravel + AdminLTE v3 Backend Setup (cPanel PHP / MySQL)

This folder (`laravel-backend/`) provides a ready-to-deploy **Laravel 10 + `jeroennoten/laravel-adminlte` v3** backend scaffold and REST API for **Rohal Online**.

> **Important Note:** The files you uploaded (`.editorconfig`, `composer.json`, `README.md`) belong to **`jeroennoten/laravel-adminlte`**, which is a Laravel Blade admin UI theme package rather than a standalone API server. Because AI Studio runs Node.js/Vite (not PHP/MySQL), deploy this backend on your PHP 8.1+ cPanel hosting and point the React storefront to its API URL.

## 1. Install Laravel & Copy These Files
On your cPanel server (via SSH/Terminal) or locally with Composer:

```bash
composer create-project laravel/laravel rohal-backend
cd rohal-backend
composer require jeroennoten/laravel-adminlte laravel/sanctum
php artisan adminlte:install --force
php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider"
```

Then copy these files from `laravel-backend/` into your Laravel project:
- `config/adminlte.php`
- `config/mpesa.php`
- `.env.example` (reference for required environment variables)
- `database/migrations/2026_01_01_000001_create_rohal_ecommerce_tables.php`
- `database/seeders/RohalAdminSeeder.php`
- `app/Http/Controllers/Api/StorefrontApiController.php`
- `app/Http/Controllers/Api/MpesaController.php`
- `app/Http/Controllers/Admin/DashboardController.php`
- `resources/views/admin/dashboard.blade.php`
- `routes/api.php`
- `routes/web.php`

## 2. Configure `.env` & Migrate Database
In your Laravel `.env` (keep all Safaricom M-Pesa secrets here — never in the React frontend):
```env
APP_URL=https://api.rohal.co.ke
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=your_cpanel_db
DB_USERNAME=your_cpanel_user
DB_PASSWORD=your_cpanel_password
ADMIN_INITIAL_PASSWORD=YourStrongPrivatePassword

# Safaricom Daraja M-Pesa (Server-Side Only)
MPESA_ENVIRONMENT=production
MPESA_CONSUMER_KEY=your_daraja_consumer_key
MPESA_CONSUMER_SECRET=your_daraja_consumer_secret
MPESA_PASSKEY=your_lipa_na_mpesa_online_passkey
MPESA_SHORTCODE=4114283
MPESA_SHORTCODE_TYPE=paybill
MPESA_PARTY_B=4114283
MPESA_ACCOUNT_REFERENCE=ROHALTECH
MPESA_TRANSACTION_DESC="Rohal Tech Online Purchase"
MPESA_CALLBACK_URL=https://api.rohal.co.ke/api/v1/mpesa/callback
MPESA_CALLBACK_TOKEN=optional_random_secret_token
```

Run migrations and seed your two owner admin accounts (`info@rohal.co.ke` & `technologiesrohal@gmail.com`) plus the imported catalog (`rohal_products`):
```bash
php artisan migrate
php artisan db:seed --class=RohalAdminSeeder
php artisan db:seed --class=RohalCatalogSeeder
php artisan config:clear
```

> **Keep Product Images Live:** Imported product images reference `https://rohal.co.ke/wp-content/uploads/...`. Before switching `public_html`, keep your existing `public_html/wp-content/uploads/` folder intact so every product photo stays online.

## 3. Enable CORS for Your React Storefront
In `config/cors.php`, allow your storefront domain (e.g., `https://rohal.co.ke`):
```php
'paths' => ['api/*', 'sanctum/csrf-cookie'],
'allowed_origins' => ['https://rohal.co.ke'],
'allowed_headers' => ['*'],
'allowed_methods' => ['*'],
```

## 4. Connect the React Storefront
- Set `VITE_LARAVEL_API_URL=https://api.rohal.co.ke` before running `npm run cpanel:build`, **OR**
- Log in to the storefront → **Admin Settings → cPanel Deploy** → enter your Laravel API URL and click **Test & Save Laravel Backend**.
- Once connected, the storefront automatically routes M-Pesa STK Push, status polling, and credential checks to `https://api.rohal.co.ke/api/v1/mpesa/*`. No Daraja keys are ever stored in the browser.

## 5. M-Pesa & Storefront API Endpoints
- `GET  /api/v1/mpesa/status` — non-secret `.env` readiness check (`configured`, `missingKeys`, `environment`, `shortcode`, `shortcodeType`)
- `POST /api/v1/mpesa/test-credentials` (`auth:sanctum`) — verifies OAuth token with Safaricom using Laravel `.env`
- `POST /api/v1/mpesa/stkpush` — initiates STK Push and saves transaction row in `rohal_mpesa_transactions`
- `GET  /api/v1/mpesa/query/{checkoutRequestId}` — polled by checkout for payment confirmation
- `GET  /api/v1/mpesa/verify-receipt/{receiptCode}` — confirms manual SMS receipt codes against completed transactions/orders
- `POST /api/v1/mpesa/callback` — Safaricom webhook; confirms payment and updates `rohal_orders`
- `GET/POST/DELETE /api/v1/products`, `GET/POST /api/v1/settings`, `GET/POST/PUT /api/v1/orders`, `GET /api/v1/orders/track?q=`
- `GET /api/v1/reviews`, `POST /api/v1/products/{id}/reviews`, `PATCH /api/v1/reviews/{id}/moderate`, `DELETE /api/v1/reviews/{id}`
- `GET/POST/DELETE /api/v1/plugins`, `POST/GET/PATCH/DELETE /api/v1/inquiries`

