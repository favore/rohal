import React from 'react';
import {
  ShieldCheck,
  Palette,
  Smartphone,
  ClipboardList,
  LogOut,
  User,
  Sliders,
  PlusCircle,
  Clock,
  Truck,
  Package,
  FileSpreadsheet,
  Puzzle,
  ExternalLink,
  Globe,
  Award,
  Server,
} from 'lucide-react';
import { StaffUser } from '../types';
import { WP_THEMES, WordPressThemeId } from '../data/wordpressTheme';
import { DataStorageStatus } from './DataStorageStatus';

interface AdminBarProps {
  staffUser?: StaffUser | null;
  activeThemeId: WordPressThemeId;
  pendingPaymentCount?: number;
  ordersCount?: number;
  onOpenWordPressCMS: () => void;
  onOpenMpesaApi: () => void;
  onOpenOrders: () => void;
  onOpenAddProduct: () => void;
  onOpenUploadProducts?: () => void;
  onOpenPlugins?: () => void;
  onOpenSliderDesigner?: () => void;
  onOpenSettings: () => void;
  onOpenLoyaltySettings?: () => void;
  onOpenCpanelDeploy?: () => void;
  onLogout: () => void;
  siteUrl?: string;
}

export const AdminBar: React.FC<AdminBarProps> = ({
  staffUser,
  activeThemeId,
  pendingPaymentCount = 0,
  ordersCount = 0,
  onOpenWordPressCMS,
  onOpenMpesaApi,
  onOpenOrders,
  onOpenAddProduct,
  onOpenUploadProducts,
  onOpenPlugins,
  onOpenSliderDesigner,
  onOpenSettings,
  onOpenLoyaltySettings,
  onOpenCpanelDeploy,
  onLogout,
  siteUrl = 'https://rohal.co.ke',
}) => {
  if (!staffUser) return null;
  const activeTheme = WP_THEMES[activeThemeId] || WP_THEMES['flatsome'];

  return (
    <div
      id="rohal-admin-bar"
      className="bg-slate-950 text-white border-b-2 border-amber-500 text-xs py-1.5 px-2 sm:px-4 shadow-lg sticky top-0 z-50 animate-fade-in"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 overflow-x-auto scrollbar-none py-0.5">
        {/* Left: Staff Identity */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <div className="flex items-center gap-1 bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded text-[10px] tracking-wider uppercase shadow-xs">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Staff</span>
          </div>

          <div className="flex items-center gap-1 text-slate-200">
            <User className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span className="font-bold truncate max-w-[90px] sm:max-w-none text-xs">{staffUser?.name || 'Staff User'}</span>
            <span className="hidden xl:inline-block bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded-full border border-slate-700 ml-1">
              {staffUser?.roleTitle || 'Authorized'}
            </span>
          </div>

          {/* Quick Visible Log Out on Left */}
          <button
            type="button"
            id="admin-bar-quick-logout"
            onClick={onLogout}
            className="flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded font-black transition-colors cursor-pointer text-xs whitespace-nowrap shadow-xs ml-0.5 sm:ml-1"
            title="Log Out & Lock System from Unauthorized Personnel"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>

        {/* Center/Right: Management Tool Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap flex-shrink-0">
          {/* Real-time Storage Sync Status Indicator */}
          <DataStorageStatus variant="admin" />

          {/* Settings & Configuration */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-100 px-2 sm:px-2.5 py-1.5 rounded border border-slate-700 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
            title="Configure Store Settings, Delivery Fees, KRA e-TIMS Tax & SEO"
          >
            <Sliders className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span>Settings</span>
          </button>

          {/* cPanel Live Production Deployment */}
          {onOpenCpanelDeploy && (
            <button
              onClick={onOpenCpanelDeploy}
              className="flex items-center gap-1 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white px-2 sm:px-2.5 py-1.5 rounded border border-orange-400/60 font-black transition-all cursor-pointer text-xs whitespace-nowrap min-h-[34px] shadow-xs"
              title="Download Live Production cPanel Files (.zip / .tar.gz) & View Installation Steps"
            >
              <Server className="w-3.5 h-3.5 text-white flex-shrink-0" />
              <span className="hidden sm:inline">cPanel Deploy</span>
              <span className="sm:hidden">cPanel</span>
            </button>
          )}

          {/* Upload Products (CSV) */}
          <button
            onClick={onOpenUploadProducts || onOpenSettings}
            className="flex items-center gap-1 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 px-2 sm:px-2.5 py-1.5 rounded border border-emerald-700/60 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
            title="Bulk CSV Product Import & Catalog Management"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span className="hidden sm:inline">Upload CSV</span>
            <span className="sm:hidden">Upload</span>
          </button>

          {/* Add Product Form */}
          <button
            onClick={onOpenAddProduct}
            className="flex items-center gap-1 bg-blue-900/70 hover:bg-blue-800 text-blue-100 px-2 sm:px-2.5 py-1.5 rounded border border-blue-600/60 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
            title="Add New Single Product with Variations & Stock"
          >
            <PlusCircle className="w-3.5 h-3.5 text-blue-300 flex-shrink-0" />
            <span className="hidden sm:inline">+ Add Product</span>
            <span className="sm:hidden">+Product</span>
          </button>

          {/* Add Plugins & Extensions */}
          <button
            onClick={onOpenPlugins || onOpenSettings}
            className="flex items-center gap-1 bg-sky-950/80 hover:bg-sky-900 text-sky-200 px-2 sm:px-2.5 py-1.5 rounded border border-sky-700/60 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
            title="Plugins & Extensions Hub (M-Pesa, e-TIMS, SMS & Analytics)"
          >
            <Puzzle className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
            <span className="hidden md:inline">Plugins</span>
            <span className="md:hidden">Plugins</span>
          </button>

          {/* Orders, Pending Payments & Delivery Modal */}
          <button
            onClick={onOpenOrders}
            className="flex items-center gap-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 px-2 sm:px-2.5 py-1.5 rounded border border-amber-500/40 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
            title="Orders, Pending Payments, Logistics & Delivery Dispatch"
          >
            <ClipboardList className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span className="hidden lg:inline">Orders &amp; Deliveries</span>
            <span className="lg:hidden">Orders</span>
            {pendingPaymentCount > 0 && (
              <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-1.5 py-0.2 rounded-full flex items-center gap-0.5">
                <Clock className="w-2.5 h-2.5" />
                <span>{pendingPaymentCount}</span>
              </span>
            )}
            {ordersCount > 0 && pendingPaymentCount === 0 && (
              <span className="bg-slate-800 text-gray-300 text-[10px] px-1.5 py-0.2 rounded-full">
                {ordersCount}
              </span>
            )}
          </button>

          {/* Safaricom M-Pesa API Gateway */}
          <button
            onClick={onOpenMpesaApi}
            className="flex items-center gap-1 bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 px-2 py-1.5 rounded border border-emerald-700/50 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
            title="Configure Safaricom Daraja Lipa na M-Pesa Gateway"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
            <span className="hidden md:inline">M-Pesa Gateway</span>
            <span className="md:hidden">M-Pesa</span>
          </button>

          {/* Loyalty Rewards Program Settings */}
          {onOpenLoyaltySettings && (
            <button
              onClick={onOpenLoyaltySettings}
              className="flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 px-2 py-1.5 rounded border border-amber-500/40 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
              title="Configure Customer Loyalty Rewards Program, Point Ratios & Shilling Valuation"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden lg:inline">Loyalty Settings</span>
              <span className="lg:hidden">Loyalty</span>
            </button>
          )}

          {/* WordPress CMS & Themes */}
          <button
            onClick={onOpenWordPressCMS}
            className="flex items-center gap-1.5 bg-indigo-900/60 hover:bg-indigo-800 text-indigo-100 px-2 sm:px-2.5 py-1.5 rounded border border-indigo-700/60 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
            title="Configure WordPress CMS Headless API, Banners, Headlines & Themes"
          >
            <div className="w-3.5 h-3.5 rounded-full bg-blue-500 text-white font-black text-[8px] flex items-center justify-center">
              W
            </div>
            <span className="hidden sm:inline">WordPress CMS</span>
            <span className="sm:hidden">WP CMS</span>
          </button>

          {/* Direct WP-Admin External Link */}
          <a
            href={`${siteUrl.replace(/\/+$/, '')}/wp-admin`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-2 py-1.5 rounded border border-slate-700 text-xs font-medium transition-colors whitespace-nowrap min-h-[34px]"
            title="Open WordPress Admin Dashboard (/wp-admin) in a new tab"
          >
            <ExternalLink className="w-3 h-3 text-slate-400" />
            <span>wp-admin</span>
          </a>

          {/* Sliders & Banners Designer */}
          {onOpenSliderDesigner && (
            <button
              onClick={onOpenSliderDesigner}
              className="flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 px-2 sm:px-2.5 py-1.5 rounded border border-amber-500/40 font-bold transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px]"
              title="Design Carousel Sliders, Upload Banners, and Set Product URLs or Purchase Links"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              <span className="hidden sm:inline">Sliders Studio</span>
              <span className="sm:hidden">Sliders</span>
            </button>
          )}

          {/* Sign Out / Lock Console */}
          <button
            type="button"
            id="admin-bar-logout-btn"
            onClick={onLogout}
            className="flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 rounded font-black transition-colors cursor-pointer text-xs whitespace-nowrap min-h-[34px] shadow-sm"
            title="Log Out & Lock System from Unauthorized Personnel"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
