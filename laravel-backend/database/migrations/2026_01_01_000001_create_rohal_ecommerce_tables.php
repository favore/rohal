<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'role')) {
                    $table->string('role', 32)->default('staff')->after('email');
                }
                if (!Schema::hasColumn('users', 'role_title')) {
                    $table->string('role_title', 120)->nullable()->after('role');
                }
                if (!Schema::hasColumn('users', 'phone')) {
                    $table->string('phone', 40)->nullable()->after('role_title');
                }
                if (!Schema::hasColumn('users', 'is_active')) {
                    $table->boolean('is_active')->default(true)->after('phone');
                }
                if (!Schema::hasColumn('users', 'is_approved')) {
                    $table->boolean('is_approved')->default(false)->after('is_active');
                }
                if (!Schema::hasColumn('users', 'is_owner')) {
                    $table->boolean('is_owner')->default(false)->after('is_approved');
                }
                if (!Schema::hasColumn('users', 'permissions')) {
                    $table->json('permissions')->nullable()->after('is_owner');
                }
            });
        }

        Schema::create('rohal_products', function (Blueprint $table) {
            $table->string('id', 128)->primary();
            $table->string('sku', 128)->index();
            $table->string('name');
            $table->string('brand', 120)->index();
            $table->string('category', 120)->index();
            $table->string('subcategory', 120)->nullable();
            $table->decimal('price', 12, 2)->default(0);
            $table->decimal('original_price', 12, 2)->nullable();
            $table->unsignedInteger('discount_percent')->nullable();
            $table->string('condition', 64)->default('Brand New');
            $table->boolean('in_stock')->default(true);
            $table->integer('stock_units')->default(0);
            $table->unsignedInteger('sold_units')->default(0);
            $table->decimal('rating', 3, 2)->default(0);
            $table->unsignedInteger('reviews_count')->default(0);
            $table->boolean('is_flash_sale')->default(false);
            $table->boolean('is_express_delivery')->default(false);
            $table->text('description')->nullable();
            $table->json('images')->nullable();
            $table->json('specs')->nullable();
            $table->json('variables')->nullable();
            $table->json('tags')->nullable();
            $table->string('warranty', 255)->nullable();
            $table->text('barcode_data_url')->nullable();
            $table->string('barcode_format', 32)->nullable();
            $table->timestamps();
        });

        Schema::create('rohal_orders', function (Blueprint $table) {
            $table->string('id', 128)->primary();
            $table->string('order_number', 64)->unique();
            $table->string('status', 32)->default('placed')->index();
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('delivery_fee', 12, 2)->default(0);
            $table->decimal('discount', 12, 2)->default(0);
            $table->decimal('total', 12, 2)->default(0);
            $table->string('payment_status', 32)->default('pending')->index();
            $table->string('mpesa_receipt', 64)->nullable();
            $table->json('customer');
            $table->json('items');
            $table->json('payment');
            $table->json('timeline')->nullable();
            $table->timestamps();
        });

        Schema::create('rohal_reviews', function (Blueprint $table) {
            $table->string('id', 128)->primary();
            $table->string('product_id', 128)->index();
            $table->string('author', 120);
            $table->string('location', 120)->default('Kenya');
            $table->unsignedTinyInteger('rating');
            $table->text('comment');
            $table->boolean('verified_purchase')->default(false);
            $table->unsignedInteger('helpful_count')->default(0);
            $table->string('moderation_status', 32)->default('published')->index();
            $table->timestamps();
        });

        Schema::create('rohal_plugins', function (Blueprint $table) {
            $table->string('id', 128)->primary();
            $table->string('slug', 128)->index();
            $table->string('name');
            $table->string('category', 64)->default('utilities');
            $table->string('version', 32)->default('1.0.0');
            $table->boolean('is_installed')->default(true);
            $table->boolean('is_enabled')->default(true);
            $table->json('payload');
            $table->timestamps();
        });

        Schema::create('rohal_system_docs', function (Blueprint $table) {
            $table->string('key', 128)->primary();
            $table->json('value');
            $table->timestamps();
        });

        Schema::create('rohal_inquiries', function (Blueprint $table) {
            $table->string('id', 128)->primary();
            $table->string('inquiry_number', 64)->unique();
            $table->string('service_id', 128)->nullable();
            $table->string('service_title');
            $table->string('service_category', 64)->nullable();
            $table->string('customer_name', 120);
            $table->string('phone_number', 40);
            $table->string('business_name', 160)->nullable();
            $table->string('destination_email', 160)->nullable();
            $table->text('details');
            $table->text('admin_notes')->nullable();
            $table->string('status', 32)->default('new')->index();
            $table->timestamps();
        });

        Schema::create('rohal_mpesa_transactions', function (Blueprint $table) {
            $table->string('checkout_request_id', 128)->primary();
            $table->string('merchant_request_id', 128)->nullable();
            $table->string('order_number', 64)->index();
            $table->string('phone', 20);
            $table->decimal('amount', 12, 2);
            $table->string('status', 24)->default('pending')->index();
            $table->string('mpesa_receipt', 64)->nullable()->index();
            $table->integer('result_code')->nullable();
            $table->string('result_desc', 255)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rohal_mpesa_transactions');
        Schema::dropIfExists('rohal_inquiries');
        Schema::dropIfExists('rohal_system_docs');
        Schema::dropIfExists('rohal_plugins');
        Schema::dropIfExists('rohal_reviews');
        Schema::dropIfExists('rohal_orders');
        Schema::dropIfExists('rohal_products');
    }
};
