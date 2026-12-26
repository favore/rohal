<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class RohalAdminSeeder extends Seeder
{
    public function run(): void
    {
        $initialPassword = env('ADMIN_INITIAL_PASSWORD', '');
        if ($initialPassword === '') {
            $this->command?->warn('Set ADMIN_INITIAL_PASSWORD in .env before running RohalAdminSeeder.');
            return;
        }

        $owners = [
            [
                'email' => 'info@rohal.co.ke',
                'name' => 'Rohal Technologies (Primary Super Admin)',
                'role_title' => 'Primary Super Administrator & Store Owner',
                'phone' => '+254 735 576 324',
            ],
            [
                'email' => 'technologiesrohal@gmail.com',
                'name' => 'Rohal Technologies Gmail (Super Admin & Owner)',
                'role_title' => 'Store Owner & Super Administrator',
                'phone' => '+254 791 972 139',
            ],
        ];

        foreach ($owners as $owner) {
            DB::table('users')->updateOrInsert(
                ['email' => $owner['email']],
                [
                    'name' => $owner['name'],
                    'password' => Hash::make($initialPassword),
                    'role' => 'admin',
                    'role_title' => $owner['role_title'],
                    'phone' => $owner['phone'],
                    'is_active' => true,
                    'is_approved' => true,
                    'is_owner' => true,
                    'permissions' => json_encode(['all']),
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }
    }
}
