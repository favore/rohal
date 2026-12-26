<?php

return [
    'title' => 'Rohal Online Admin',
    'title_prefix' => '',
    'title_postfix' => ' | Rohal Technologies Ltd',

    'use_ico_only' => false,
    'use_full_favicon' => false,

    'logo' => '<b>Rohal</b> Online',
    'logo_img' => 'vendor/adminlte/dist/img/AdminLTELogo.png',
    'logo_img_class' => 'brand-image img-circle elevation-3',
    'logo_img_alt' => 'Rohal Technologies Logo',

    'auth_logo' => [
        'enabled' => false,
    ],

    'dashboard_url' => 'admin',
    'logout_url' => 'logout',
    'login_url' => 'login',

    'layout_fixed_sidebar' => true,
    'layout_fixed_navbar' => true,
    'classes_body' => 'text-sm',
    'classes_sidebar' => 'sidebar-dark-primary elevation-4',
    'classes_topnav' => 'navbar-white navbar-light',

    'menu' => [
        [
            'text' => 'Storefront Dashboard',
            'url'  => 'admin',
            'icon' => 'fas fa-fw fa-tachometer-alt',
        ],
        ['header' => 'CATALOG & SALES'],
        [
            'text' => 'Products Catalog',
            'url'  => 'admin/products',
            'icon' => 'fas fa-fw fa-laptop',
        ],
        [
            'text' => 'Customer Orders',
            'url'  => 'admin/orders',
            'icon' => 'fas fa-fw fa-shopping-bag',
        ],
        [
            'text' => 'Product Reviews',
            'url'  => 'admin/reviews',
            'icon' => 'fas fa-fw fa-star',
        ],
        [
            'text' => 'Service Inquiries',
            'url'  => 'admin/inquiries',
            'icon' => 'fas fa-fw fa-envelope-open-text',
        ],
        ['header' => 'STORE CONFIGURATION'],
        [
            'text' => 'Plugins & Extensions',
            'url'  => 'admin/plugins',
            'icon' => 'fas fa-fw fa-puzzle-piece',
        ],
        [
            'text' => 'Settings & SEO Meta',
            'url'  => 'admin/settings',
            'icon' => 'fas fa-fw fa-cogs',
        ],
        [
            'text' => 'Staff & RBAC',
            'url'  => 'admin/staff',
            'icon' => 'fas fa-fw fa-users-cog',
        ],
    ],

    'plugins' => [
        'Datatables' => ['active' => false],
        'Select2' => ['active' => false],
        'Chartjs' => ['active' => false],
        'Sweetalert2' => ['active' => false],
        'Pace' => ['active' => false],
    ],
];
