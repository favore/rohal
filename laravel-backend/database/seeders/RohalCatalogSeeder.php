<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RohalCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('seeders/data/products_db.json');
        if (!file_exists($path)) {
            $this->command?->error("Catalog file not found at {$path}");
            return;
        }

        $items = json_decode(file_get_contents($path), true);
        if (!is_array($items)) {
            $this->command?->error('Invalid JSON in products_db.json');
            return;
        }

        $now = now();
        $count = 0;
        foreach ($items as $p) {
            if (empty($p['id']) || empty($p['name'])) {
                continue;
            }

            $exists = DB::table('rohal_products')->where('id', $p['id'])->exists();
            $row = [
                'sku' => substr((string) ($p['sku'] ?? 'ROH-' . $count), 0, 128),
                'name' => substr((string) $p['name'], 0, 255),
                'brand' => substr((string) ($p['brand'] ?? 'Rohal'), 0, 120),
                'category' => substr((string) ($p['category'] ?? 'Computer Accessories'), 0, 120),
                'subcategory' => substr((string) ($p['subcategory'] ?? 'Hardware'), 0, 120),
                'price' => (float) ($p['price'] ?? 0),
                'original_price' => isset($p['originalPrice']) ? (float) $p['originalPrice'] : null,
                'discount_percent' => isset($p['discountPercent']) ? (int) $p['discountPercent'] : null,
                'condition' => substr((string) ($p['condition'] ?? 'Brand New'), 0, 64),
                'in_stock' => (bool) ($p['inStock'] ?? true),
                'stock_units' => (int) ($p['stockUnits'] ?? 10),
                'sold_units' => (int) ($p['soldUnits'] ?? 0),
                'rating' => (float) ($p['rating'] ?? 0),
                'reviews_count' => (int) ($p['reviewsCount'] ?? 0),
                'is_flash_sale' => (bool) ($p['isFlashSale'] ?? false),
                'is_express_delivery' => (bool) ($p['isExpressDelivery'] ?? true),
                'description' => (string) ($p['description'] ?? ''),
                'images' => json_encode($p['images'] ?? []),
                'specs' => json_encode($p['specs'] ?? []),
                'variables' => json_encode($p['variables'] ?? []),
                'tags' => json_encode($p['tags'] ?? []),
                'warranty' => substr((string) ($p['warranty'] ?? '1 Year Official Rohal Warranty'), 0, 255),
                'barcode_data_url' => $p['barcodeDataUrl'] ?? null,
                'barcode_format' => $p['barcodeFormat'] ?? null,
                'updated_at' => $now,
            ];

            if ($exists) {
                DB::table('rohal_products')->where('id', $p['id'])->update($row);
            } else {
                DB::table('rohal_products')->insert(array_merge(['id' => $p['id'], 'created_at' => $now], $row));
            }
            $count++;
        }

        $this->command?->info("Seeded {$count} Rohal catalog products into rohal_products.");
    }
}
