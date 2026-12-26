@extends('adminlte::page')

@section('title', 'Rohal Online Dashboard')

@section('content_header')
    <h1>Rohal Online — AdminLTE v3 Control Center</h1>
@stop

@section('content')
    <div class="row">
        <div class="col-lg-3 col-6">
            <div class="small-box bg-info">
                <div class="inner">
                    <h3>{{ $productsCount }}</h3>
                    <p>Catalog Products</p>
                </div>
                <div class="icon"><i class="fas fa-laptop"></i></div>
                <a href="{{ url('admin/products') }}" class="small-box-footer">Manage Products <i class="fas fa-arrow-circle-right"></i></a>
            </div>
        </div>
        <div class="col-lg-3 col-6">
            <div class="small-box bg-success">
                <div class="inner">
                    <h3>{{ $ordersCount }}</h3>
                    <p>Total Orders</p>
                </div>
                <div class="icon"><i class="fas fa-shopping-bag"></i></div>
                <a href="{{ url('admin/orders') }}" class="small-box-footer">View Orders <i class="fas fa-arrow-circle-right"></i></a>
            </div>
        </div>
        <div class="col-lg-3 col-6">
            <div class="small-box bg-warning">
                <div class="inner">
                    <h3>{{ $pendingPaymentsCount }}</h3>
                    <p>Pending M-Pesa Payments</p>
                </div>
                <div class="icon"><i class="fas fa-mobile-alt"></i></div>
                <a href="{{ url('admin/orders') }}" class="small-box-footer">Verify Payments <i class="fas fa-arrow-circle-right"></i></a>
            </div>
        </div>
        <div class="col-lg-3 col-6">
            <div class="small-box bg-primary">
                <div class="inner">
                    <h3>{{ $reviewsCount }}</h3>
                    <p>Customer Reviews</p>
                </div>
                <div class="icon"><i class="fas fa-star"></i></div>
                <a href="{{ url('admin/reviews') }}" class="small-box-footer">Moderate Reviews <i class="fas fa-arrow-circle-right"></i></a>
            </div>
        </div>
    </div>

    <div class="card">
        <div class="card-header">
            <h3 class="card-title">Recent Storefront Orders</h3>
        </div>
        <div class="card-body table-responsive p-0">
            <table class="table table-hover text-nowrap">
                <thead>
                    <tr>
                        <th>Order #</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>M-Pesa Receipt</th>
                        <th>Total (KSh)</th>
                        <th>Created</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($recentOrders as $order)
                        <tr>
                            <td><strong>{{ $order->order_number }}</strong></td>
                            <td>{{ strtoupper(str_replace('_', ' ', $order->status)) }}</td>
                            <td>{{ strtoupper($order->payment_status) }}</td>
                            <td>{{ $order->mpesa_receipt ?? '—' }}</td>
                            <td>{{ number_format((float) $order->total, 2) }}</td>
                            <td>{{ $order->created_at }}</td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="text-center text-muted py-4">No orders received yet.</td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@stop
