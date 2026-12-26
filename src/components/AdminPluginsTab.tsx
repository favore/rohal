import React, { useState, useEffect } from 'react';
import {
  Puzzle,
  Plus,
  Check,
  Smartphone,
  FileText,
  FileSpreadsheet,
  Truck,
  MessageCircle,
  Mail,
  Barcode,
  Sparkles,
  ShoppingCart,
  Layers,
  Settings as SettingsIcon,
  Search,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  X,
  Save,
  ToggleLeft,
  ToggleRight,
  Code,
  RefreshCw,
  Trash2,
  Server,
  Download,
  Upload,
  Star,
  Globe,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';
import { StorePlugin, PluginCategory, Product, SystemSettings } from '../types';
import {
  getStoredPlugins,
  saveStoredPlugins,
  fetchInstalledPlugins,
  fetchPluginDirectory,
  installPluginFromDirectory,
  togglePluginStatus,
  savePluginSettingsApi,
  uploadPluginPackage,
  uninstallPluginApi,
} from '../utils/pluginsApi';
import {
  getReviewsPluginConfig,
  getMpesaPluginConfig,
  getWhatsAppPluginConfig,
  getBarcodePluginConfig,
  getKRAPluginConfig,
  getLogisticsPluginConfig,
  getSeoPluginConfig,
} from '../utils/pluginBridge';

interface AdminPluginsTabProps {
  onNotify?: (msg: string) => void;
  siteUrl?: string;
  products?: Product[];
  onModerateReview?: (
    productId: string,
    reviewId: string,
    status: 'published' | 'pending' | 'rejected'
  ) => void;
  onDeleteReview?: (productId: string, reviewId: string) => void;
  systemSettings?: SystemSettings;
}

export const AdminPluginsTab: React.FC<AdminPluginsTabProps> = ({
  onNotify,
  siteUrl = 'https://rohal.co.ke',
  products = [],
  onModerateReview,
  onDeleteReview,
  systemSettings,
}) => {
  const [plugins, setPlugins] = useState<StorePlugin[]>(() => getStoredPlugins());
  const [isLoadingServer, setIsLoadingServer] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmUninstallId, setConfirmUninstallId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'published' | 'rejected'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'directory' | 'upload' | 'custom'>('directory');
  const [configuringPlugin, setConfiguringPlugin] = useState<StorePlugin | null>(null);

  // Directory plugins state
  const [directoryPlugins, setDirectoryPlugins] = useState<StorePlugin[]>([]);
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(false);
  const [installingPluginId, setInstallingPluginId] = useState<string | null>(null);
  const [directorySearch, setDirectorySearch] = useState('');
  const [directoryCategory, setDirectoryCategory] = useState('all');

  // Upload plugin form state
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState<PluginCategory>('utilities');
  const [uploadVersion, setUploadVersion] = useState('v1.0.0');
  const [uploadAuthor, setUploadAuthor] = useState('Rohal Verified Developer');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Custom API Form State
  const [newPluginName, setNewPluginName] = useState('');
  const [newPluginCategory, setNewPluginCategory] = useState<PluginCategory>('payment');
  const [newPluginVersion, setNewPluginVersion] = useState('v1.0.0');
  const [newPluginAuthor, setNewPluginAuthor] = useState('Rohal Verified Partner');
  const [newPluginDesc, setNewPluginDesc] = useState('');
  const [newPluginEndpoint, setNewPluginEndpoint] = useState('');
  const [newPluginApiKey, setNewPluginApiKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Notification state
  const [actionNotification, setActionNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Sync with Cloud Firestore / local store on mount
  const syncWithServer = async () => {
    setIsLoadingServer(true);
    try {
      const serverPlugins = await fetchInstalledPlugins();
      if (serverPlugins) {
        setPlugins(serverPlugins);
      }
    } catch (err: any) {
      setActionNotification({
        message: err?.message || 'Failed to load plugins from store storage.',
        type: 'error',
      });
    } finally {
      setIsLoadingServer(false);
    }
  };

  const loadDirectory = async () => {
    setIsLoadingDirectory(true);
    try {
      const dir = await fetchPluginDirectory();
      setDirectoryPlugins(dir);
    } catch (err) {
      console.error('Error fetching plugin directory:', err);
    } finally {
      setIsLoadingDirectory(false);
    }
  };

  useEffect(() => {
    syncWithServer();
    loadDirectory();
  }, []);

  const handleOpenAddModal = (initialTab: 'directory' | 'upload' | 'custom' = 'directory') => {
    setAddModalTab(initialTab);
    setIsAddModalOpen(true);
    if (directoryPlugins.length === 0) {
      loadDirectory();
    }
  };

  // 1-Click install from Plugin Directory
  const handleInstallFromDirectory = async (pluginId: string) => {
    setInstallingPluginId(pluginId);
    setActionNotification(null);

    try {
      const res = await installPluginFromDirectory(pluginId);
      if (res.success && res.plugins) {
        setPlugins(res.plugins);
        setActionNotification({ message: res.message, type: 'success' });
        if (onNotify) onNotify(res.message);
      } else {
        setActionNotification({ message: res.message || 'Failed to install plugin', type: 'error' });
      }
    } catch (err: any) {
      setActionNotification({ message: err.message || 'Error installing plugin', type: 'error' });
    } finally {
      setInstallingPluginId(null);
      setTimeout(() => setActionNotification(null), 5000);
    }
  };

  // Toggle Plugin active status
  const handleTogglePlugin = async (pluginId: string) => {
    const target = plugins.find((p) => p.id === pluginId);
    const res = await togglePluginStatus(pluginId);
    if (res.success && res.plugins) {
      setPlugins(res.plugins);
    }

    if (onNotify && target) {
      onNotify(`${target.name} ${!target.isEnabled ? 'activated' : 'disabled'}`);
    }
  };

  // Upload Plugin Package (.zip / manifest)
  const handleUploadPluginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadName.trim() || !uploadDesc.trim()) return;

    setIsUploading(true);
    setActionNotification(null);

    try {
      const res = await uploadPluginPackage({
        name: uploadName.trim(),
        description: uploadDesc.trim(),
        category: uploadCategory,
        version: uploadVersion.trim(),
        author: uploadAuthor.trim() || 'Custom Uploaded Plugin',
        fileName: uploadFileName.trim() || 'custom-plugin.zip',
      });

      if (res.success && res.plugins) {
        setPlugins(res.plugins);
        setActionNotification({ message: res.message, type: 'success' });
        if (onNotify) onNotify(res.message);
        setUploadName('');
        setUploadDesc('');
        setUploadFileName('');
        setIsAddModalOpen(false);
      } else {
        setActionNotification({ message: res.message || 'Failed to upload plugin', type: 'error' });
      }
    } catch (err: any) {
      setActionNotification({ message: err.message || 'Upload error', type: 'error' });
    } finally {
      setIsUploading(false);
      setTimeout(() => setActionNotification(null), 5000);
    }
  };

  // Install custom API / webhook plugin
  const handleInstallCustomPlugin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPluginName.trim() || !newPluginDesc.trim()) return;

    setIsSubmitting(true);
    const res = await uploadPluginPackage({
      name: newPluginName.trim(),
      category: newPluginCategory,
      version: newPluginVersion.trim() || 'v1.0.0',
      description: newPluginDesc.trim(),
      author: newPluginAuthor.trim() || 'Custom Developer',
      settings: {
        endpoint: newPluginEndpoint,
        apiKey: newPluginApiKey,
      },
    });
    setIsSubmitting(false);

    if (res.success && res.plugins) {
      setPlugins(res.plugins);
      setActionNotification({ message: res.message, type: 'success' });
    }

    setNewPluginName('');
    setNewPluginDesc('');
    setNewPluginEndpoint('');
    setNewPluginApiKey('');
    setIsAddModalOpen(false);

    if (onNotify) {
      onNotify(`Plugin "${newPluginName.trim()}" successfully installed and activated!`);
    }
  };

  const handleConfirmUninstall = async (pluginId: string, pluginName: string) => {
    const res = await uninstallPluginApi(pluginId);
    if (res.success && res.plugins) {
      setPlugins(res.plugins);
    }
    setConfirmUninstallId(null);
    setActionNotification({ message: `Plugin "${pluginName}" uninstalled.`, type: 'success' });
    setTimeout(() => setActionNotification(null), 4000);
    if (onNotify) {
      onNotify(`Plugin "${pluginName}" uninstalled.`);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuringPlugin) return;

    const res = await savePluginSettingsApi(
      configuringPlugin.id,
      configuringPlugin.settings || {},
      configuringPlugin.configSummary
    );

    if (res.success && res.plugins) {
      setPlugins(res.plugins);
    } else {
      const updated = plugins.map((p) => (p.id === configuringPlugin.id ? configuringPlugin : p));
      setPlugins(updated);
      saveStoredPlugins(updated);
    }
    setActionNotification({
      message: `Configuration saved and synced for ${configuringPlugin.name}.`,
      type: 'success',
    });
    setTimeout(() => setActionNotification(null), 4000);
    setConfiguringPlugin(null);
    if (onNotify) {
      onNotify(`Configuration saved for ${configuringPlugin.name}`);
    }
  };

  // Filter installed plugins
  const filteredPlugins = plugins.filter((p) => {
    const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.author.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const getPluginIcon = (iconType?: string) => {
    switch (iconType) {
      case 'smartphone':
        return <Smartphone className="w-5 h-5 text-emerald-500" />;
      case 'file-text':
        return <FileText className="w-5 h-5 text-blue-500" />;
      case 'file-spreadsheet':
        return <FileSpreadsheet className="w-5 h-5 text-amber-500" />;
      case 'truck':
        return <Truck className="w-5 h-5 text-sky-500" />;
      case 'message-circle':
        return <MessageCircle className="w-5 h-5 text-emerald-600" />;
      case 'mail':
        return <Mail className="w-5 h-5 text-rose-500" />;
      case 'barcode':
        return <Barcode className="w-5 h-5 text-indigo-500" />;
      case 'sparkles':
        return <Sparkles className="w-5 h-5 text-amber-400" />;
      case 'shopping-cart':
        return <ShoppingCart className="w-5 h-5 text-purple-500" />;
      case 'layers':
        return <Layers className="w-5 h-5 text-teal-500" />;
      case 'star':
        return <Star className="w-5 h-5 text-amber-500" />;
      default:
        return <Puzzle className="w-5 h-5 text-amber-500" />;
    }
  };

  const reviewsBridge = getReviewsPluginConfig(plugins);
  const mpesaBridge = getMpesaPluginConfig(plugins);
  const whatsappBridge = getWhatsAppPluginConfig(plugins, systemSettings);
  const barcodeBridge = getBarcodePluginConfig(plugins, systemSettings);
  const kraBridge = getKRAPluginConfig(plugins, systemSettings);
  const logisticsBridge = getLogisticsPluginConfig(plugins, systemSettings);
  const seoBridge = getSeoPluginConfig(plugins);

  const allProductReviews = products.flatMap((prod) =>
    (prod.customerReviews || []).map((rev) => ({
      productId: prod.id,
      productName: prod.name,
      review: rev,
      status: rev.moderationStatus || 'published',
    }))
  );
  const filteredReviews = allProductReviews.filter((item) =>
    reviewFilter === 'all' ? true : item.status === reviewFilter
  );

  return (
    <div className="space-y-6">
      {/* Top Banner with Action Buttons */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white rounded-xl p-4 sm:p-5 border border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Puzzle className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">Storefront Plugins &amp; Reviews Bridge Hub</h3>
              <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] px-2 py-0.5 rounded font-mono font-bold">
                {plugins.filter((p) => p.isEnabled).length} Active
              </span>
              <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] px-2 py-0.5 rounded font-mono">
                Cloud &amp; Storefront Synced
              </span>
            </div>
            <p className="text-xs text-gray-300 max-w-xl">
              Install and manage official WordPress.org &amp; WooCommerce plugins, Kenyan payment gateways (M-Pesa Daraja), KRA e-TIMS signatures, and 47-county courier logistics.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <a
              href={`${siteUrl.replace(/\/+$/, '')}/wp-admin/plugin-install.php`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
              title="Open official WordPress plugin installer in wp-admin"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
              <span>wp-admin Plugins</span>
            </a>

            <button
              type="button"
              onClick={() => handleOpenAddModal('directory')}
              className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add / Install Plugin</span>
            </button>
          </div>
        </div>

        {/* 3-Step Guide on How Adding Plugins Works */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-white/5 border border-white/10 rounded-lg p-2.5 text-slate-200">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[11px] mb-0.5">
              <Globe className="w-3.5 h-3.5" />
              <span>1. Official WordPress Directory</span>
            </div>
            <p className="text-[11px] text-gray-400 leading-tight">
              Click <strong>Add / Install Plugin</strong> to browse Yoast, WooCommerce, LiteSpeed, and install with 1-click.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-2.5 text-slate-200">
            <div className="flex items-center gap-1.5 text-sky-400 font-bold text-[11px] mb-0.5">
              <Upload className="w-3.5 h-3.5" />
              <span>2. Upload Plugin Package (.zip)</span>
            </div>
            <p className="text-[11px] text-gray-400 leading-tight">
              Deploy custom WordPress extensions or third-party .zip archives directly to your live server.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-2.5 text-slate-200">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px] mb-0.5">
              <ExternalLink className="w-3.5 h-3.5" />
              <span>3. Traditional /wp-admin</span>
            </div>
            <p className="text-[11px] text-gray-400 leading-tight">
              Click <strong>wp-admin Plugins</strong> to install directly in WordPress. Syncs with this storefront automatically.
            </p>
          </div>
        </div>

        {/* Filter bar & Search */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
            {[
              'all',
              'reviews',
              'payment',
              'tax',
              'logistics',
              'inventory',
              'communication',
              'marketing',
              'seo',
              'security',
              'performance',
              'cms',
              'utilities',
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-md font-semibold capitalize whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-slate-800 text-gray-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {cat === 'all' ? 'All Installed Plugins' : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search installed plugins..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-400 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>
      </div>

      {/* Notification Banner */}
      {actionNotification && (
        <div
          className={`p-3 rounded-lg border text-xs font-semibold flex items-center justify-between animate-fade-in ${
            actionNotification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionNotification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{actionNotification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionNotification(null)}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Plugins Grid (Mobile Responsive) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPlugins.map((plugin) => (
          <div
            key={plugin.id}
            className={`bg-white rounded-xl border p-4 transition-all flex flex-col justify-between shadow-xs ${
              plugin.isEnabled
                ? 'border-emerald-200 ring-1 ring-emerald-100'
                : 'border-gray-200 bg-gray-50/50 opacity-80'
            }`}
          >
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                    {getPluginIcon(plugin.iconType)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {plugin.name}
                      </h4>
                      {plugin.badge && (
                        <span className="bg-amber-100 text-amber-900 font-extrabold text-[9px] px-1.5 py-0.2 rounded-full uppercase">
                          {plugin.badge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-gray-500">
                      <span>{plugin.version}</span>
                      <span>•</span>
                      <span>By {plugin.author}</span>
                    </div>
                  </div>
                </div>

                {/* Enable/Disable Toggle */}
                <button
                  type="button"
                  onClick={() => handleTogglePlugin(plugin.id)}
                  className="cursor-pointer text-slate-700"
                  title={plugin.isEnabled ? 'Click to disable' : 'Click to enable'}
                >
                  {plugin.isEnabled ? (
                    <ToggleRight className="w-7 h-7 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-7 h-7 text-gray-400" />
                  )}
                </button>
              </div>

              {/* Description */}
              <p className="text-xs text-gray-600 mt-2.5 leading-relaxed">
                {plugin.description}
              </p>

              {/* Config summary note */}
              {plugin.configSummary && (
                <div className="mt-2.5 bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-[11px] font-mono text-slate-700 truncate">
                  {plugin.configSummary}
                </div>
              )}
            </div>

            {/* Actions Footer */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    plugin.isEnabled ? 'bg-emerald-500' : 'bg-gray-300'
                  }`}
                />
                <span
                  className={`text-[11px] font-bold ${
                    plugin.isEnabled ? 'text-emerald-700' : 'text-gray-400'
                  }`}
                >
                  {plugin.isEnabled ? 'Active & Connected' : 'Disabled'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setConfiguringPlugin(plugin);
                  }}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <SettingsIcon className="w-3.5 h-3.5" />
                  <span>Configure</span>
                </button>

                {confirmUninstallId === plugin.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleConfirmUninstall(plugin.id, plugin.name)}
                      className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] font-bold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmUninstallId(null)}
                      className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-[10px] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmUninstallId(plugin.id)}
                    className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                    title="Uninstall plugin"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Connected Storefront Modules Overview */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0052cc]" />
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              Live Storefront Module Connections ({[reviewsBridge.enabled, mpesaBridge.enabled, whatsappBridge.enabled, barcodeBridge.enabled, kraBridge.enabled, logisticsBridge.enabled, seoBridge.enabled].filter(Boolean).length}/7 Active)
            </h4>
          </div>
          <span className="text-[11px] text-slate-500">
            Changes sync immediately to Product Detail, Checkout, Header &amp; Admin tools
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className={`p-3 rounded-lg border ${reviewsBridge.enabled ? 'bg-white border-emerald-200' : 'bg-gray-100 border-gray-200'}`}>
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-amber-500" />Reviews Engine</span>
              <span className={`text-[10px] font-bold ${reviewsBridge.enabled ? 'text-emerald-700' : 'text-gray-500'}`}>
                {reviewsBridge.enabled ? 'Connected' : 'Paused'}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Mode: {reviewsBridge.moderationMode === 'require_approval' ? 'Manual Approval' : 'Auto-Publish'} • Min {reviewsBridge.topRatedMinScore}★
            </p>
          </div>

          <div className={`p-3 rounded-lg border ${mpesaBridge.enabled ? 'bg-white border-emerald-200' : 'bg-gray-100 border-gray-200'}`}>
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-emerald-600" />M-Pesa Gateway</span>
              <span className={`text-[10px] font-bold ${mpesaBridge.enabled ? 'text-emerald-700' : 'text-gray-500'}`}>
                {mpesaBridge.enabled ? 'Connected' : 'Paused'}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              {mpesaBridge.shortcodeType === 'till' ? 'Till' : 'Paybill'} {mpesaBridge.shortcode}
            </p>
          </div>

          <div className={`p-3 rounded-lg border ${whatsappBridge.enabled ? 'bg-white border-emerald-200' : 'bg-gray-100 border-gray-200'}`}>
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-emerald-600" />WhatsApp Desk</span>
              <span className={`text-[10px] font-bold ${whatsappBridge.enabled ? 'text-emerald-700' : 'text-gray-500'}`}>
                {whatsappBridge.enabled ? 'Connected' : 'Paused'}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 font-mono truncate">{whatsappBridge.phoneNumber}</p>
          </div>

          <div className={`p-3 rounded-lg border ${barcodeBridge.enabled ? 'bg-white border-emerald-200' : 'bg-gray-100 border-gray-200'}`}>
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="flex items-center gap-1.5"><Barcode className="w-3.5 h-3.5 text-indigo-600" />SKU Barcodes</span>
              <span className={`text-[10px] font-bold ${barcodeBridge.enabled ? 'text-emerald-700' : 'text-gray-500'}`}>
                {barcodeBridge.enabled ? 'Connected' : 'Paused'}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 uppercase">Default: {barcodeBridge.defaultFormat}</p>
          </div>
        </div>
      </div>

      {/* Connected Customer Reviews Moderation & Plugin Bridge Queue */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-500" />
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                Connected Customer Reviews Queue ({allProductReviews.length})
              </h4>
              {reviewsBridge.activeReviewPluginNames.length > 0 && (
                <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded font-semibold">
                  {reviewsBridge.activeReviewPluginNames[0]}
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Approve, reject, or moderate customer product reviews synced through connected review plugins.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-[11px]">
            {(['all', 'pending', 'published', 'rejected'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setReviewFilter(statusKey)}
                className={`px-2.5 py-1 rounded font-bold capitalize cursor-pointer ${
                  reviewFilter === statusKey
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {statusKey}
              </button>
            ))}
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <div className="py-6 text-center text-xs text-gray-500">
            No {reviewFilter === 'all' ? '' : `${reviewFilter} `}customer reviews found across catalog products.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {filteredReviews.map(({ productId, productName, review, status }) => (
              <div
                key={`${productId}-${review.id}`}
                className="p-3 rounded-lg border border-gray-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">{review.author}</span>
                    {review.location && (
                      <span className="text-[10px] text-gray-500">• {review.location}</span>
                    )}
                    <span className="text-amber-600 font-bold">{'★'.repeat(review.rating)}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded capitalize ${
                        status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700">&ldquo;{review.comment}&rdquo;</p>
                  <span className="text-[10px] text-gray-500 block">
                    Product: <strong>{productName}</strong> • {review.date}
                  </span>
                </div>

                {onModerateReview && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {status !== 'published' && (
                      <button
                        type="button"
                        onClick={() => onModerateReview(productId, review.id, 'published')}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    {status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => onModerateReview(productId, review.id, 'rejected')}
                        className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-bold cursor-pointer"
                      >
                        Reject
                      </button>
                    )}
                    {onDeleteReview && (
                      <button
                        type="button"
                        onClick={() => onDeleteReview(productId, review.id)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded cursor-pointer"
                        title="Delete review"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL: ADD / INSTALL NEW PLUGIN (3 COMPLETE METHODS) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden my-auto border border-gray-200 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#0052cc] text-white flex items-center justify-center font-bold">
                  <Puzzle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Add / Install Plugins &amp; Extensions</h3>
                  <p className="text-[11px] text-gray-400">
                    Connect official WordPress plugins, upload zip packages, or configure custom APIs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-gray-400 hover:text-white rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Subtabs */}
            <div className="flex border-b border-gray-200 bg-gray-50 text-xs">
              <button
                type="button"
                onClick={() => setAddModalTab('directory')}
                className={`flex-1 py-2.5 px-3 font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  addModalTab === 'directory'
                    ? 'border-[#0052cc] text-[#0052cc] bg-white'
                    : 'border-transparent text-gray-500 hover:text-slate-800'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>WordPress Directory ({directoryPlugins.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAddModalTab('upload')}
                className={`flex-1 py-2.5 px-3 font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  addModalTab === 'upload'
                    ? 'border-[#0052cc] text-[#0052cc] bg-white'
                    : 'border-transparent text-gray-500 hover:text-slate-800'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Plugin (.zip)</span>
              </button>

              <button
                type="button"
                onClick={() => setAddModalTab('custom')}
                className={`flex-1 py-2.5 px-3 font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  addModalTab === 'custom'
                    ? 'border-[#0052cc] text-[#0052cc] bg-white'
                    : 'border-transparent text-gray-500 hover:text-slate-800'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>Custom API / Webhook</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto flex-1 text-xs">
              {/* SUBTAB 1: WORDPRESS DIRECTORY */}
              {addModalTab === 'directory' && (
                <div className="space-y-4">
                  {/* Search & Categories */}
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search WordPress &amp; WooCommerce plugins..."
                        value={directorySearch}
                        onChange={(e) => setDirectorySearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-xs text-slate-800"
                      />
                    </div>

                    <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                      {['all', 'reviews', 'payment', 'seo', 'security', 'performance', 'utilities'].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setDirectoryCategory(cat)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold capitalize whitespace-nowrap cursor-pointer ${
                            directoryCategory === cat
                              ? 'bg-slate-900 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isLoadingDirectory ? (
                    <div className="py-12 text-center text-gray-500">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0052cc] mb-2" />
                      <p className="text-xs font-semibold">Connecting to WordPress Plugin Directory API...</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {directoryPlugins
                        .filter((p) => {
                          const matchesCat =
                            directoryCategory === 'all' || p.category === directoryCategory;
                          const q = directorySearch.toLowerCase().trim();
                          const matchesQ =
                            !q ||
                            p.name.toLowerCase().includes(q) ||
                            p.description.toLowerCase().includes(q) ||
                            (p.author && p.author.toLowerCase().includes(q));
                          return matchesCat && matchesQ;
                        })
                        .map((plugin) => {
                          const isAlreadyInstalled = plugins.some(
                            (ip) => ip.id === plugin.id || (ip as any).slug === (plugin as any).slug
                          );
                          const isInstalling = installingPluginId === plugin.id;

                          return (
                            <div
                              key={plugin.id}
                              className="border border-gray-200 rounded-xl p-3 bg-white shadow-xs flex flex-col justify-between hover:border-[#0052cc]/50 transition-all"
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-2">
                                    <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold flex-shrink-0">
                                      <Puzzle className="w-4 h-4 text-blue-600" />
                                    </div>
                                    <div>
                                      <h4 className="font-bold text-xs text-slate-900 leading-tight">
                                        {plugin.name}
                                      </h4>
                                      <div className="text-[10px] text-gray-500 mt-0.5">
                                        By {plugin.author} • {plugin.version}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <p className="text-[11px] text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                                  {plugin.description}
                                </p>

                                <div className="mt-2.5 flex items-center gap-2 text-[10px] text-gray-500">
                                  <div className="flex items-center gap-0.5 text-amber-600 font-bold">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                    <span>{(plugin as any).rating ?? '-'}</span>
                                  </div>
                                  <span>•</span>
                                  <span className="text-emerald-700 font-medium">Tested WP 6.4+</span>
                                </div>
                              </div>

                              <div className="mt-3 pt-2.5 border-t border-gray-100">
                                {isAlreadyInstalled ? (
                                  <div className="w-full py-1 text-center bg-emerald-50 text-emerald-800 rounded text-[11px] font-bold border border-emerald-200">
                                    ✓ Already Installed
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isInstalling}
                                    onClick={() => handleInstallFromDirectory(plugin.id)}
                                    className="w-full py-1.5 px-3 bg-[#0052cc] hover:bg-[#0747a6] text-white rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                                  >
                                    {isInstalling ? (
                                      <>
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                        <span>Installing into WordPress...</span>
                                      </>
                                    ) : (
                                      <>
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Install &amp; Activate Now</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* SUBTAB 2: UPLOAD ZIP PACKAGE */}
              {addModalTab === 'upload' && (
                <form onSubmit={handleUploadPluginSubmit} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Plugin Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., PesaPal Pro Gateway, Custom Order Export"
                      value={uploadName}
                      onChange={(e) => setUploadName(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0052cc] text-slate-800 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Category</label>
                      <select
                        value={uploadCategory}
                        onChange={(e) => setUploadCategory(e.target.value as PluginCategory)}
                        className="w-full p-2 border border-gray-300 rounded bg-white text-slate-800 text-xs"
                      >
                        <option value="reviews">Customer Reviews &amp; Ratings</option>
                        <option value="payment">Payment Gateway</option>
                        <option value="logistics">Logistics &amp; Courier</option>
                        <option value="marketing">Marketing &amp; Sales</option>
                        <option value="seo">SEO &amp; Schema</option>
                        <option value="security">Security &amp; Audit</option>
                        <option value="performance">Speed &amp; Cache</option>
                        <option value="utilities">Utilities &amp; Tools</option>
                        <option value="tax">Tax &amp; Compliance</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Version</label>
                      <input
                        type="text"
                        placeholder="v1.0.0"
                        value={uploadVersion}
                        onChange={(e) => setUploadVersion(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded text-slate-800 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Author / Organization</label>
                    <input
                      type="text"
                      placeholder="e.g. Rohal Tech Labs / External Developer"
                      value={uploadAuthor}
                      onChange={(e) => setUploadAuthor(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded text-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Plugin Package File (.zip / manifest)</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-[#0052cc] transition-colors cursor-pointer bg-gray-50">
                      <Upload className="w-6 h-6 text-gray-400 mx-auto mb-1.5" />
                      <p className="text-[11px] font-semibold text-slate-700">
                        {uploadFileName || 'Click to select or drop plugin ZIP / manifest'}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Supports .zip, .tar.gz, .json plugin manifests</p>
                      <input
                        type="file"
                        accept=".zip,.tar.gz,.json"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setUploadFileName(e.target.files[0].name);
                          }
                        }}
                        className="hidden"
                        id="wp-admin-plugin-upload"
                      />
                      <label
                        htmlFor="wp-admin-plugin-upload"
                        className="inline-block mt-2 px-3 py-1 bg-white border border-gray-300 rounded text-[11px] font-bold text-slate-700 hover:bg-gray-50 cursor-pointer"
                      >
                        Browse File
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Description *</label>
                    <textarea
                      rows={2}
                      required
                      placeholder="Describe what features this plugin adds to your store..."
                      value={uploadDesc}
                      onChange={(e) => setUploadDesc(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded text-slate-800 text-xs"
                    />
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2 border border-gray-300 rounded text-slate-700 font-semibold hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isUploading}
                      className="px-5 py-2 bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-60 text-white rounded font-bold shadow-md transition-colors flex items-center gap-1.5"
                    >
                      {isUploading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload &amp; Install Plugin</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* SUBTAB 3: CUSTOM API INTEGRATION */}
              {addModalTab === 'custom' && (
                <form onSubmit={handleInstallCustomPlugin} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Integration Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newPluginName}
                      onChange={(e) => setNewPluginName(e.target.value)}
                      placeholder="e.g. Sendy Courier API, Twilio SMS Gateway"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0052cc] text-slate-800 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Category</label>
                      <select
                        value={newPluginCategory}
                        onChange={(e) => setNewPluginCategory(e.target.value as PluginCategory)}
                        className="w-full p-2 border border-gray-300 rounded bg-white text-slate-800 text-xs"
                      >
                        <option value="reviews">Customer Reviews &amp; Ratings</option>
                        <option value="payment">Payment Gateway</option>
                        <option value="tax">KRA Tax / e-TIMS</option>
                        <option value="logistics">Kenya Logistics</option>
                        <option value="inventory">Inventory &amp; Barcode</option>
                        <option value="communication">SMS &amp; WhatsApp</option>
                        <option value="marketing">Marketing &amp; SEO</option>
                        <option value="seo">SEO &amp; Schema</option>
                        <option value="cms">CMS &amp; API Sync</option>
                        <option value="security">Security &amp; Audit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Version</label>
                      <input
                        type="text"
                        value={newPluginVersion}
                        onChange={(e) => setNewPluginVersion(e.target.value)}
                        placeholder="v1.0.0"
                        className="w-full p-2 border border-gray-300 rounded text-slate-800 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Author / Partner</label>
                    <input
                      type="text"
                      value={newPluginAuthor}
                      onChange={(e) => setNewPluginAuthor(e.target.value)}
                      placeholder="e.g. Safaricom Partner / Sendy API"
                      className="w-full p-2 border border-gray-300 rounded text-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      API Endpoint / Webhook URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={newPluginEndpoint}
                      onChange={(e) => setNewPluginEndpoint(e.target.value)}
                      placeholder="https://api.partner.co.ke/v1/webhook"
                      className="w-full p-2 border border-gray-300 rounded text-slate-800 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      API Key / Secret Token (Optional)
                    </label>
                    <input
                      type="password"
                      value={newPluginApiKey}
                      onChange={(e) => setNewPluginApiKey(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded text-slate-800 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Description *</label>
                    <textarea
                      rows={2}
                      required
                      value={newPluginDesc}
                      onChange={(e) => setNewPluginDesc(e.target.value)}
                      placeholder="Describe what this integration handles in Rohal Online store..."
                      className="w-full p-2 border border-gray-300 rounded text-slate-800 text-xs"
                    />
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2 border border-gray-300 rounded text-slate-700 font-semibold hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white rounded font-bold shadow-md transition-colors"
                    >
                      Install &amp; Activate Plugin
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Configure Existing Plugin */}
      {configuringPlugin && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden my-auto border border-gray-200">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <SettingsIcon className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Configure: {configuringPlugin.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfiguringPlugin(null)}
                className="p-1 text-gray-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Configuration Summary / Note</label>
                <input
                  type="text"
                  value={configuringPlugin.configSummary || ''}
                  onChange={(e) =>
                    setConfiguringPlugin({
                      ...configuringPlugin,
                      configSummary: e.target.value,
                    })
                  }
                  placeholder="Brief status note"
                  className="w-full p-2 border border-gray-300 rounded text-slate-800"
                />
              </div>

              {configuringPlugin.settings &&
                Object.entries(configuringPlugin.settings).map(([key, val]) => (
                  <div key={key}>
                    <label className="block font-bold text-slate-800 mb-1 capitalize">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </label>
                    {typeof val === 'boolean' ? (
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={val}
                          onChange={(e) =>
                            setConfiguringPlugin({
                              ...configuringPlugin,
                              settings: {
                                ...configuringPlugin.settings,
                                [key]: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 accent-[#0052cc] rounded"
                        />
                        <span>Enable this option</span>
                      </label>
                    ) : (
                      <input
                        type={typeof val === 'number' ? 'number' : 'text'}
                        value={String(val)}
                        onChange={(e) =>
                          setConfiguringPlugin({
                            ...configuringPlugin,
                            settings: {
                              ...configuringPlugin.settings,
                              [key]:
                                typeof val === 'number' ? Number(e.target.value) : e.target.value,
                            },
                          })
                        }
                        className="w-full p-2 border border-gray-300 rounded text-slate-800 font-mono"
                      />
                    )}
                  </div>
                ))}

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfiguringPlugin(null)}
                  className="px-4 py-2 border border-gray-300 rounded text-slate-700 font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold shadow-md transition-colors"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
