<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class StorefrontApiController extends Controller
{
    public function health(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'service' => 'Rohal Online Laravel AdminLTE API',
            'version' => '1.0.0',
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'error' => 'Invalid credentials. Access is restricted to authorized personnel.',
            ], 401);
        }

        if (isset($user->is_approved) && !$user->is_approved) {
            return response()->json([
                'success' => false,
                'isPendingApproval' => true,
                'error' => 'Account pending administrator approval.',
            ], 403);
        }

        if (isset($user->is_active) && !$user->is_active) {
            return response()->json([
                'success' => false,
                'error' => 'This staff account has been deactivated.',
            ], 403);
        }

        $token = $user->createToken('rohal-storefront')->plainTextToken;

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => $this->serializeStaff($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'authenticated' => true,
            'user' => $this->serializeStaff($request->user()),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();
        return response()->json(['success' => true]);
    }

    public function listProducts(): JsonResponse
    {
        $rows = DB::table('rohal_products')->orderByDesc('updated_at')->get();
        $reviewsByProduct = DB::table('rohal_reviews')
            ->where('moderation_status', 'published')
            ->orderByDesc('created_at')
            ->get()
            ->groupBy('product_id');

        $products = $rows->map(function ($r) use ($reviewsByProduct) {
            $product = $this->serializeProduct($r);
            $productReviews = $reviewsByProduct->get($r->id, collect());
            $product['reviews'] = $productReviews->map(fn ($rev) => $this->serializeReview($rev))->values()->all();
            return $product;
        })->values();

        return response()->json(['products' => $products]);
    }

    public function saveProduct(Request $request): JsonResponse
    {
        $this->requireAdminOrStaff($request);

        $data = $request->validate([
            'id' => ['required', 'string', 'max:128'],
            'sku' => ['nullable', 'string', 'max:128'],
            'name' => ['required', 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:120'],
            'category' => ['required', 'string', 'max:120'],
            'subcategory' => ['nullable', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'min:0'],
            'originalPrice' => ['nullable', 'numeric', 'min:0'],
            'discountPercent' => ['nullable', 'integer', 'min:0', 'max:100'],
            'condition' => ['nullable', 'string', 'max:64'],
            'inStock' => ['nullable', 'boolean'],
            'stockUnits' => ['nullable', 'integer', 'min:0'],
            'description' => ['nullable', 'string'],
            'images' => ['nullable', 'array'],
            'specs' => ['nullable', 'array'],
            'variables' => ['nullable', 'array'],
            'tags' => ['nullable', 'array'],
            'warranty' => ['nullable', 'string', 'max:255'],
            'barcodeDataUrl' => ['nullable', 'string'],
            'barcodeFormat' => ['nullable', 'string', 'max:32'],
        ]);

        $this->upsertPreserveCreatedAt('rohal_products', 'id', $data['id'], [
            'sku' => $data['sku'] ?? strtoupper(Str::random(8)),
            'name' => $data['name'],
            'brand' => $data['brand'] ?? 'Rohal',
            'category' => $data['category'],
            'subcategory' => $data['subcategory'] ?? 'Hardware',
            'price' => $data['price'],
            'original_price' => $data['originalPrice'] ?? null,
            'discount_percent' => $data['discountPercent'] ?? null,
            'condition' => $data['condition'] ?? 'Brand New',
            'in_stock' => $data['inStock'] ?? true,
            'stock_units' => $data['stockUnits'] ?? 0,
            'description' => $data['description'] ?? '',
            'images' => json_encode($data['images'] ?? []),
            'specs' => json_encode($data['specs'] ?? []),
            'variables' => json_encode($data['variables'] ?? []),
            'tags' => json_encode($data['tags'] ?? []),
            'warranty' => $data['warranty'] ?? '1 Year Official Rohal Warranty',
            'barcode_data_url' => $data['barcodeDataUrl'] ?? null,
            'barcode_format' => $data['barcodeFormat'] ?? null,
        ]);

        return response()->json(['success' => true, 'id' => $data['id']]);
    }

    public function deleteProduct(Request $request, string $productId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        DB::table('rohal_products')->where('id', $productId)->delete();
        return response()->json(['success' => true]);
    }

    public function listOrders(Request $request): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        $rows = DB::table('rohal_orders')->orderByDesc('created_at')->limit(200)->get();
        return response()->json(['orders' => $rows->map(fn ($r) => $this->serializeOrder($r))->values()]);
    }

    public function trackOrders(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q', ''));
        if ($query === '') {
            return response()->json(['orders' => []]);
        }

        $rows = DB::table('rohal_orders')
            ->where('order_number', $query)
            ->orWhere('customer->phoneNumber', $query)
            ->limit(10)
            ->get();

        return response()->json(['orders' => $rows->map(fn ($r) => $this->serializeOrder($r))->values()]);
    }

    public function createOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['required', 'string', 'max:128'],
            'orderNumber' => ['required', 'string', 'max:64'],
            'status' => ['nullable', 'string', 'max:32'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'deliveryFee' => ['nullable', 'numeric', 'min:0'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'total' => ['required', 'numeric', 'min:0'],
            'customer' => ['required', 'array'],
            'items' => ['required', 'array', 'min:1'],
            'payment' => ['required', 'array'],
            'timeline' => ['nullable', 'array'],
        ]);

        $this->upsertPreserveCreatedAt('rohal_orders', 'id', $data['id'], [
            'order_number' => $data['orderNumber'],
            'status' => $data['status'] ?? 'placed',
            'subtotal' => $data['subtotal'],
            'delivery_fee' => $data['deliveryFee'] ?? 0,
            'discount' => $data['discount'] ?? 0,
            'total' => $data['total'],
            'payment_status' => $data['payment']['status'] ?? 'pending',
            'mpesa_receipt' => $data['payment']['mpesaReceipt'] ?? null,
            'customer' => json_encode($data['customer']),
            'items' => json_encode($data['items']),
            'payment' => json_encode($data['payment']),
            'timeline' => json_encode($data['timeline'] ?? []),
        ]);

        return response()->json(['success' => true, 'orderNumber' => $data['orderNumber']], 201);
    }

    public function updateOrder(Request $request, string $orderId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        $data = $request->validate([
            'status' => ['required', 'string', 'max:32'],
            'payment' => ['nullable', 'array'],
            'timeline' => ['nullable', 'array'],
        ]);

        $update = [
            'status' => $data['status'],
            'updated_at' => now(),
        ];
        if (isset($data['payment'])) {
            $update['payment'] = json_encode($data['payment']);
            $update['payment_status'] = $data['payment']['status'] ?? 'pending';
            $update['mpesa_receipt'] = $data['payment']['mpesaReceipt'] ?? null;
        }
        if (isset($data['timeline'])) {
            $update['timeline'] = json_encode($data['timeline']);
        }

        DB::table('rohal_orders')->where('id', $orderId)->update($update);
        return response()->json(['success' => true]);
    }

    public function listReviews(Request $request): JsonResponse
    {
        $productId = $request->query('productId');
        $query = DB::table('rohal_reviews')
            ->where('moderation_status', 'published')
            ->orderByDesc('created_at');

        if (is_string($productId) && trim($productId) !== '') {
            $query->where('product_id', trim($productId));
        }

        $rows = $query->limit(500)->get();
        return response()->json([
            'reviews' => $rows->map(fn ($r) => $this->serializeReview($r))->values(),
        ]);
    }

    public function submitReview(Request $request, string $productId): JsonResponse
    {
        $data = $request->validate([
            'id' => ['required', 'string', 'max:128'],
            'author' => ['required', 'string', 'max:120'],
            'location' => ['nullable', 'string', 'max:120'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'max:5000'],
            'verifiedPurchase' => ['nullable', 'boolean'],
            'moderationStatus' => ['nullable', 'in:published,pending,rejected'],
        ]);

        $this->upsertPreserveCreatedAt('rohal_reviews', 'id', $data['id'], [
            'product_id' => $productId,
            'author' => $data['author'],
            'location' => $data['location'] ?? 'Kenya',
            'rating' => $data['rating'],
            'comment' => $data['comment'],
            'verified_purchase' => $data['verifiedPurchase'] ?? false,
            'moderation_status' => $data['moderationStatus'] ?? 'published',
        ]);

        return response()->json(['success' => true], 201);
    }

    public function moderateReview(Request $request, string $reviewId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        $data = $request->validate([
            'status' => ['required', 'in:published,pending,rejected'],
        ]);

        DB::table('rohal_reviews')->where('id', $reviewId)->update([
            'moderation_status' => $data['status'],
            'updated_at' => now(),
        ]);

        return response()->json(['success' => true]);
    }

    public function deleteReview(Request $request, string $reviewId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        DB::table('rohal_reviews')->where('id', $reviewId)->delete();
        return response()->json(['success' => true]);
    }

    public function listPlugins(): JsonResponse
    {
        $rows = DB::table('rohal_plugins')->get();
        return response()->json([
            'plugins' => $rows->map(fn ($r) => json_decode($r->payload, true))->values(),
        ]);
    }

    public function savePlugin(Request $request, string $pluginId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        $payload = $request->all();
        $this->upsertPreserveCreatedAt('rohal_plugins', 'id', $pluginId, [
            'slug' => $payload['slug'] ?? $pluginId,
            'name' => $payload['name'] ?? $pluginId,
            'category' => $payload['category'] ?? 'utilities',
            'version' => $payload['version'] ?? '1.0.0',
            'is_installed' => (bool) ($payload['isInstalled'] ?? true),
            'is_enabled' => (bool) ($payload['isEnabled'] ?? true),
            'payload' => json_encode($payload),
        ]);

        return response()->json(['success' => true]);
    }

    public function deletePlugin(Request $request, string $pluginId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        DB::table('rohal_plugins')->where('id', $pluginId)->delete();
        return response()->json(['success' => true]);
    }

    public function getSettings(): JsonResponse
    {
        $row = DB::table('rohal_system_docs')->where('key', 'settings')->first();
        return response()->json($row ? json_decode($row->value, true) : new \stdClass());
    }

    public function saveSettings(Request $request): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        $this->upsertPreserveCreatedAt('rohal_system_docs', 'key', 'settings', [
            'value' => json_encode($request->all()),
        ]);
        return response()->json(['success' => true]);
    }

    public function createInquiry(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['required', 'string', 'max:128'],
            'inquiryNumber' => ['required', 'string', 'max:64'],
            'serviceId' => ['nullable', 'string', 'max:128'],
            'serviceTitle' => ['required', 'string', 'max:255'],
            'serviceCategory' => ['nullable', 'string', 'max:64'],
            'customerName' => ['required', 'string', 'max:120'],
            'phoneNumber' => ['required', 'string', 'max:40'],
            'businessName' => ['nullable', 'string', 'max:160'],
            'destinationEmail' => ['nullable', 'email', 'max:160'],
            'details' => ['required', 'string', 'max:5000'],
        ]);

        $this->upsertPreserveCreatedAt('rohal_inquiries', 'id', $data['id'], [
            'inquiry_number' => $data['inquiryNumber'],
            'service_id' => $data['serviceId'] ?? null,
            'service_title' => $data['serviceTitle'],
            'service_category' => $data['serviceCategory'] ?? null,
            'customer_name' => $data['customerName'],
            'phone_number' => $data['phoneNumber'],
            'business_name' => $data['businessName'] ?? null,
            'destination_email' => $data['destinationEmail'] ?? 'enquire@rohal.co.ke',
            'details' => $data['details'],
            'status' => 'new',
        ]);

        return response()->json(['success' => true], 201);
    }

    public function listInquiries(Request $request): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        $rows = DB::table('rohal_inquiries')->orderByDesc('created_at')->limit(200)->get();
        return response()->json([
            'inquiries' => $rows->map(fn ($r) => $this->serializeInquiry($r))->values(),
        ]);
    }

    public function updateInquiry(Request $request, string $inquiryId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        $data = $request->validate([
            'status' => ['nullable', 'in:new,contacted,resolved'],
            'adminNotes' => ['nullable', 'string', 'max:5000'],
        ]);

        $update = ['updated_at' => now()];
        if (array_key_exists('status', $data) && $data['status'] !== null) {
            $update['status'] = $data['status'];
        }
        if (array_key_exists('adminNotes', $data)) {
            $update['admin_notes'] = $data['adminNotes'];
        }

        DB::table('rohal_inquiries')
            ->where('id', $inquiryId)
            ->orWhere('inquiry_number', $inquiryId)
            ->update($update);

        return response()->json(['success' => true]);
    }

    public function deleteInquiry(Request $request, string $inquiryId): JsonResponse
    {
        $this->requireAdminOrStaff($request);
        DB::table('rohal_inquiries')
            ->where('id', $inquiryId)
            ->orWhere('inquiry_number', $inquiryId)
            ->delete();

        return response()->json(['success' => true]);
    }

    private function requireAdminOrStaff(Request $request): void
    {
        $user = $request->user();
        if (!$user || (isset($user->is_active) && !$user->is_active)) {
            abort(403, 'Unauthorized staff action.');
        }
    }

    private function serializeStaff(User $user): array
    {
        return [
            'id' => (string) $user->id,
            'email' => $user->email,
            'name' => $user->name,
            'role' => $user->role ?? 'admin',
            'roleTitle' => $user->role_title ?? 'Store Administrator',
            'phone' => $user->phone ?? '',
            'permissions' => is_string($user->permissions ?? null)
                ? json_decode($user->permissions, true)
                : ($user->permissions ?? ['all']),
            'isActive' => (bool) ($user->is_active ?? true),
            'isApproved' => (bool) ($user->is_approved ?? true),
            'approvalStatus' => ($user->is_approved ?? true) ? 'approved' : 'pending',
            'isOwner' => (bool) ($user->is_owner ?? false),
            'createdAt' => optional($user->created_at)->toIso8601String(),
        ];
    }

    private function serializeProduct(object $r): array
    {
        return [
            'id' => $r->id,
            'sku' => $r->sku,
            'name' => $r->name,
            'brand' => $r->brand,
            'category' => $r->category,
            'subcategory' => $r->subcategory,
            'price' => (float) $r->price,
            'originalPrice' => $r->original_price !== null ? (float) $r->original_price : null,
            'discountPercent' => $r->discount_percent,
            'condition' => $r->condition,
            'inStock' => (bool) $r->in_stock,
            'stockUnits' => (int) $r->stock_units,
            'soldUnits' => (int) $r->sold_units,
            'rating' => (float) $r->rating,
            'reviewsCount' => (int) $r->reviews_count,
            'isFlashSale' => (bool) $r->is_flash_sale,
            'isExpressDelivery' => (bool) $r->is_express_delivery,
            'description' => $r->description,
            'images' => json_decode($r->images ?? '[]', true),
            'specs' => json_decode($r->specs ?? '{}', true),
            'variables' => json_decode($r->variables ?? '[]', true),
            'tags' => json_decode($r->tags ?? '[]', true),
            'warranty' => $r->warranty,
            'barcodeDataUrl' => $r->barcode_data_url,
            'barcodeFormat' => $r->barcode_format,
        ];
    }

    private function serializeOrder(object $r): array
    {
        return [
            'id' => $r->id,
            'orderNumber' => $r->order_number,
            'status' => $r->status,
            'subtotal' => (float) $r->subtotal,
            'deliveryFee' => (float) $r->delivery_fee,
            'discount' => (float) $r->discount,
            'total' => (float) $r->total,
            'customer' => json_decode($r->customer, true),
            'items' => json_decode($r->items, true),
            'payment' => json_decode($r->payment, true),
            'timeline' => json_decode($r->timeline ?? '[]', true),
            'createdAt' => (string) $r->created_at,
        ];
    }

    private function serializeReview(object $r): array
    {
        return [
            'id' => $r->id,
            'productId' => $r->product_id,
            'author' => $r->author,
            'location' => $r->location ?? 'Kenya',
            'rating' => (int) $r->rating,
            'comment' => $r->comment,
            'date' => (string) $r->created_at,
            'verifiedPurchase' => (bool) ($r->verified_purchase ?? false),
            'helpfulCount' => (int) ($r->helpful_count ?? 0),
            'moderationStatus' => $r->moderation_status ?? 'published',
        ];
    }

    private function serializeInquiry(object $r): array
    {
        return [
            'id' => $r->id,
            'inquiryNumber' => $r->inquiry_number,
            'serviceId' => $r->service_id ?? '',
            'serviceTitle' => $r->service_title,
            'serviceCategory' => $r->service_category ?? 'general',
            'customerName' => $r->customer_name,
            'phoneNumber' => $r->phone_number,
            'businessName' => $r->business_name ?? null,
            'destinationEmail' => $r->destination_email ?? 'enquire@rohal.co.ke',
            'details' => $r->details,
            'adminNotes' => $r->admin_notes ?? '',
            'status' => $r->status ?? 'new',
            'createdAt' => (string) $r->created_at,
        ];
    }

    private function upsertPreserveCreatedAt(string $table, string $keyCol, string $keyVal, array $values): void
    {
        $exists = DB::table($table)->where($keyCol, $keyVal)->exists();
        if ($exists) {
            DB::table($table)->where($keyCol, $keyVal)->update(array_merge($values, [
                'updated_at' => now(),
            ]));
        } else {
            DB::table($table)->insert(array_merge([$keyCol => $keyVal], $values, [
                'created_at' => now(),
                'updated_at' => now(),
            ]));
        }
    }
}
