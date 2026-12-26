<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function index(): View
    {
        return view('admin.dashboard', [
            'productsCount' => DB::table('rohal_products')->count(),
            'ordersCount' => DB::table('rohal_orders')->count(),
            'pendingPaymentsCount' => DB::table('rohal_orders')->where('payment_status', 'pending')->count(),
            'reviewsCount' => DB::table('rohal_reviews')->count(),
            'inquiriesCount' => DB::table('rohal_inquiries')->where('status', 'new')->count(),
            'pluginsCount' => DB::table('rohal_plugins')->where('is_enabled', true)->count(),
            'recentOrders' => DB::table('rohal_orders')->orderByDesc('created_at')->limit(10)->get(),
        ]);
    }

    public function products(): View
    {
        return view('admin.products', [
            'products' => DB::table('rohal_products')->orderByDesc('updated_at')->paginate(25),
        ]);
    }

    public function orders(): View
    {
        return view('admin.orders', [
            'orders' => DB::table('rohal_orders')->orderByDesc('created_at')->paginate(25),
        ]);
    }

    public function reviews(): View
    {
        return view('admin.reviews', [
            'reviews' => DB::table('rohal_reviews')->orderByDesc('created_at')->paginate(25),
        ]);
    }

    public function inquiries(): View
    {
        return view('admin.inquiries', [
            'inquiries' => DB::table('rohal_inquiries')->orderByDesc('created_at')->paginate(25),
        ]);
    }

    public function plugins(): View
    {
        return view('admin.plugins', [
            'plugins' => DB::table('rohal_plugins')->orderBy('name')->get(),
        ]);
    }

    public function settings(): View
    {
        $row = DB::table('rohal_system_docs')->where('key', 'settings')->first();
        return view('admin.settings', [
            'settings' => $row ? json_decode($row->value, true) : [],
        ]);
    }

    public function staff(): View
    {
        return view('admin.staff', [
            'users' => DB::table('users')->orderBy('email')->get(),
        ]);
    }
}
