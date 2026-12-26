import React, { useState, useEffect } from 'react';
import {
  X,
  Palette,
  Globe,
  Layout,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Sliders,
  Check,
  ExternalLink,
  Code2,
  Layers,
  Save,
  AlertCircle,
  FileText,
  Database,
  Package,
  Puzzle,
  Download,
  Search,
  Star,
  ToggleLeft,
  ToggleRight,
  Upload,
  ShieldCheck,
  Trash2,
  Filter,
  Clock,
  Plus,
  Server,
  Settings as SettingsIcon,
} from 'lucide-react';
import {
  WordPressThemeId,
  WordPressCMSContent,
  WP_THEMES,
} from '../data/wordpressTheme';
import { StorePlugin } from '../types';
import {
  fetchInstalledPlugins,
  fetchPluginDirectory,
  installPluginFromDirectory,
  togglePluginStatus,
  uninstallPluginApi,
  uploadPluginPackage,
  savePluginSettingsApi,
} from '../utils/pluginsApi';
import { getSeededCatalogProducts } from '../utils/standaloneCatalog';
import { saveCloudSystemDoc } from '../lib/firestoreService';

interface WordPressCMSModalProps {
  isOpen: boolean;
  onClose: () => void;
  cmsContent: WordPressCMSContent;
  onUpdateCmsContent: (content: Partial<WordPressCMSContent>) => void;
  activeThemeId: WordPressThemeId;
  onSelectTheme: (themeId: WordPressThemeId) => void;
  onOpenSliderDesigner?: () => void;
  productsCount?: number;
  onSeedFromWordPress?: () => void;
}

export const WordPressCMSModal: React.FC<WordPressCMSModalProps> = ({
  isOpen,
  onClose,
  cmsContent,
  onUpdateCmsContent,
  activeThemeId,
  onSelectTheme,
  onOpenSliderDesigner,
  productsCount = 25,
  onSeedFromWordPress,
}) => {
  const [activeTab, setActiveTab] = useState<'themes' | 'content' | 'api' | 'database' | 'plugins'>('themes');
  const [isTestingProductsDb, setIsTestingProductsDb] = useState(false);
  const [productsDbTestResult, setProductsDbTestResult] = useState<any | null>(null);

  // Local state for editing CMS content
  const [formData, setFormData] = useState<WordPressCMSContent>({ ...cmsContent });
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (cmsContent) {
      setFormData({ ...cmsContent });
    }
  }, [cmsContent]);

  // WordPress REST API connection test state
  const [isTestingApi, setIsTestingApi] = useState(false);
  const [apiTestResult, setApiTestResult] = useState<{
    success?: boolean;
    message?: string;
    recentTitles?: string[];
  } | null>(null);

  // Plugin directory and installed plugins state
  const [installedPlugins, setInstalledPlugins] = useState<StorePlugin[]>([]);
  const [directoryPlugins, setDirectoryPlugins] = useState<StorePlugin[]>([]);
  const [isLoadingPlugins, setIsLoadingPlugins] = useState(false);
  const [installingPluginId, setInstallingPluginId] = useState<string | null>(null);
  const [pluginViewMode, setPluginViewMode] = useState<'directory' | 'installed' | 'upload'>('directory');
  const [pluginSearchQuery, setPluginSearchQuery] = useState('');
  const [pluginCategoryFilter, setPluginCategoryFilter] = useState('all');
  const [pluginNotification, setPluginNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Upload plugin state
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState('utilities');
  const [uploadVersion, setUploadVersion] = useState('v1.0.0');
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Plugin settings edit state
  const [configuringPlugin, setConfiguringPlugin] = useState<StorePlugin | null>(null);
  const [configSettings, setConfigSettings] = useState<Record<string, any>>({});
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [confirmUninstallId, setConfirmUninstallId] = useState<string | null>(null);

  // Load plugins from server on modal open or tab change
  useEffect(() => {
    if (isOpen) {
      loadPlugins();
    }
  }, [isOpen]);

  const loadPlugins = async () => {
    setIsLoadingPlugins(true);
    try {
      const [installed, directory] = await Promise.all([
        fetchInstalledPlugins(),
        fetchPluginDirectory(),
      ]);
      setInstalledPlugins(installed);
      setDirectoryPlugins(directory);
    } catch (err) {
      console.error('Error loading WordPress plugins:', err);
    } finally {
      setIsLoadingPlugins(false);
    }
  };

  const handleInstallPlugin = async (pluginId: string) => {
    setInstallingPluginId(pluginId);
    setPluginNotification(null);

    try {
      const result = await installPluginFromDirectory(pluginId);
      if (result.success) {
        setPluginNotification({ message: result.message, type: 'success' });
        const updated = await fetchInstalledPlugins();
        setInstalledPlugins(updated);
      } else {
        setPluginNotification({ message: result.message, type: 'error' });
      }
    } catch (err: any) {
      setPluginNotification({ message: err.message || 'Failed to install plugin', type: 'error' });
    } finally {
      setInstallingPluginId(null);
      setTimeout(() => setPluginNotification(null), 5000);
    }
  };

  const handleTogglePluginStatus = async (pluginId: string) => {
    const res = await togglePluginStatus(pluginId);
    if (res.success && res.plugins) {
      setInstalledPlugins(res.plugins);
      setPluginNotification({ message: res.message, type: 'success' });
      setTimeout(() => setPluginNotification(null), 3000);
    }
  };

  const handleConfirmUninstallPlugin = async (pluginId: string) => {
    const res = await uninstallPluginApi(pluginId);
    if (res.success && res.plugins) {
      setInstalledPlugins(res.plugins);
      setPluginNotification({ message: res.message, type: 'success' });
      setTimeout(() => setPluginNotification(null), 3000);
    }
    setConfirmUninstallId(null);
  };

  const handleUploadPluginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadName || !uploadDesc) return;
    setIsUploading(true);
    setPluginNotification(null);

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
        setInstalledPlugins(res.plugins);
        setPluginNotification({ message: res.message, type: 'success' });
        setUploadName('');
        setUploadDesc('');
        setUploadAuthor('');
        setUploadFileName('');
        setPluginViewMode('installed');
      } else {
        setPluginNotification({ message: res.message, type: 'error' });
      }
    } catch (err: any) {
      setPluginNotification({ message: err.message || 'Upload error', type: 'error' });
    } finally {
      setIsUploading(false);
      setTimeout(() => setPluginNotification(null), 5000);
    }
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuringPlugin) return;
    setIsSavingConfig(true);

    try {
      const res = await savePluginSettingsApi(configuringPlugin.id, configSettings);
      if (res.success) {
        const updated = await fetchInstalledPlugins();
        setInstalledPlugins(updated);
        setConfiguringPlugin(null);
        setPluginNotification({ message: 'Plugin configuration saved successfully.', type: 'success' });
        setTimeout(() => setPluginNotification(null), 3000);
      }
    } catch (err: any) {
      setPluginNotification({
        message: 'Error saving configuration: ' + (err?.message || 'Unknown error'),
        type: 'error',
      });
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCmsContent(formData);

    try {
      localStorage.setItem('rohal_cms_content_v1', JSON.stringify(formData));
      await saveCloudSystemDoc('cms', formData as any);
    } catch {
      // Cloud sync optional if offline
    }

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleTestWpConnection = async () => {
    setIsTestingApi(true);
    setApiTestResult(null);

    const rawUrl = (formData.siteUrl || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(rawUrl)) {
      setApiTestResult({
        success: false,
        message: 'Enter a valid https:// WordPress site URL to test public WP REST endpoints.',
      });
      setIsTestingApi(false);
      return;
    }

    try {
      const res = await fetch(`${rawUrl}/wp-json/wp/v2/posts?per_page=3`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} returned by WordPress REST endpoint`);
      }
      const posts = await res.json();
      const recentTitles = Array.isArray(posts)
        ? posts.map((p: any) => String(p?.title?.rendered || p?.slug || 'Untitled Post'))
        : [];
      setApiTestResult({
        success: true,
        message: `Connected to ${rawUrl}/wp-json/wp/v2/posts (${recentTitles.length} recent posts fetched).`,
        recentTitles,
      });
    } catch (err: any) {
      setApiTestResult({
        success: false,
        message: err?.message || 'Could not reach public WordPress REST endpoint (ensure CORS & HTTPS are enabled).',
      });
    } finally {
      setIsTestingApi(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden max-h-[95vh] flex flex-col my-auto border border-gray-100">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-lg shadow-inner">
              W
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-white">WordPress CMS &amp; Theme Studio</h2>
                <span className="text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded-full">
                  Headless WP REST API
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                Switch between popular WooCommerce themes, manage storefront banners, and connect WordPress backends.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-5 pt-3 bg-gray-50 border-b border-gray-200 text-xs">
          <button
            onClick={() => setActiveTab('themes')}
            className={`pb-2.5 px-3 font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'themes'
                ? 'border-[#0052cc] text-[#0052cc]'
                : 'border-transparent text-gray-500 hover:text-slate-800'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>WordPress Themes ({Object.keys(WP_THEMES).length})</span>
          </button>

          <button
            onClick={() => setActiveTab('content')}
            className={`pb-2.5 px-3 font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'content'
                ? 'border-[#0052cc] text-[#0052cc]'
                : 'border-transparent text-gray-500 hover:text-slate-800'
            }`}
          >
            <Layout className="w-4 h-4" />
            <span>CMS Content &amp; Banners</span>
          </button>

          <button
            onClick={() => setActiveTab('api')}
            className={`pb-2.5 px-3 font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'api'
                ? 'border-[#0052cc] text-[#0052cc]'
                : 'border-transparent text-gray-500 hover:text-slate-800'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>WordPress REST API Sync</span>
          </button>

          <button
            onClick={() => setActiveTab('database')}
            className={`pb-2.5 px-3 font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'database'
                ? 'border-[#0052cc] text-[#0052cc]'
                : 'border-transparent text-gray-500 hover:text-slate-800'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Products Database ({productsCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('plugins')}
            className={`pb-2.5 px-3 font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'plugins'
                ? 'border-[#0052cc] text-[#0052cc]'
                : 'border-transparent text-gray-500 hover:text-slate-800'
            }`}
          >
            <Puzzle className="w-4 h-4" />
            <span>WordPress Plugins &amp; Directory ({installedPlugins.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 text-xs">
          {/* TAB 1: THEMES SELECTION */}
          {activeTab === 'themes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800">Choose WordPress E-Commerce Theme</h3>
                  <p className="text-[11px] text-gray-500">
                    Click any theme to instantly apply its layout aesthetics, color palette, and WooCommerce styling.
                  </p>
                </div>
                <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full">
                  Active: {WP_THEMES[activeThemeId].name}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(Object.keys(WP_THEMES) as WordPressThemeId[]).map((themeKey) => {
                  const theme = WP_THEMES[themeKey];
                  const isActive = activeThemeId === themeKey;

                  return (
                    <div
                      key={theme.id}
                      onClick={() => onSelectTheme(theme.id)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                        isActive
                          ? 'border-[#0052cc] bg-amber-50/40 ring-2 ring-amber-300 shadow-md'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/70'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                              style={{ backgroundColor: theme.accentColor }}
                            />
                            <h4 className="font-black text-slate-900 text-xs sm:text-sm">{theme.name}</h4>
                          </div>
                          {isActive && (
                            <span className="bg-emerald-600 text-white font-black text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Check className="w-2.5 h-2.5" />
                              <span>ACTIVE</span>
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] font-bold text-slate-600">{theme.tagline}</p>
                        <p className="text-[11px] text-gray-500 leading-relaxed">{theme.description}</p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-gray-200/80 flex items-center justify-between text-[10px] text-gray-400">
                        <span>By {theme.author} • v{theme.version}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTheme(theme.id);
                          }}
                          className={`px-3 py-1 rounded font-bold transition-colors ${
                            isActive
                              ? 'bg-slate-900 text-white'
                              : 'bg-white border border-gray-300 text-slate-700 hover:bg-gray-100'
                          }`}
                        >
                          {isActive ? 'Applied' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: CMS CONTENT & BANNERS */}
          {activeTab === 'content' && (
            <form onSubmit={handleSaveContent} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800">WordPress CMS Content Customizer</h3>
                  <p className="text-[11px] text-gray-500">
                    Edit announcements, hero slides, and promo voucher campaigns directly.
                  </p>
                </div>
                {saveSuccess && (
                  <span className="text-emerald-700 font-bold text-xs bg-emerald-100 px-3 py-1 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Published to Store!</span>
                  </span>
                )}
              </div>

              {/* Top Banner Notice */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800">Top Header Marquee Announcement</label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-600">
                    <input
                      type="checkbox"
                      checked={formData.topNoticeEnabled}
                      onChange={(e) => setFormData({ ...formData, topNoticeEnabled: e.target.checked })}
                      className="accent-[#0052cc]"
                    />
                    <span>Show Announcement</span>
                  </label>
                </div>
                <input
                  type="text"
                  value={formData.topNoticeText}
                  onChange={(e) => setFormData({ ...formData, topNoticeText: e.target.value })}
                  placeholder="Banner announcement message..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#0052cc]"
                />
              </div>

              {/* Hero Banner Section */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 block">Homepage Hero Banner</label>
                  {onOpenSliderDesigner && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSliderDesigner();
                      }}
                      className="text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-2.5 py-1 rounded shadow-xs flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Launch Slider Studio</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-gray-500 font-semibold mb-1">
                      Badge Text
                    </label>
                    <input
                      type="text"
                      value={formData.heroBadgeText}
                      onChange={(e) => setFormData({ ...formData, heroBadgeText: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#0052cc]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-500 font-semibold mb-1">
                      Call to Action Button
                    </label>
                    <input
                      type="text"
                      value={formData.heroCtaText}
                      onChange={(e) => setFormData({ ...formData, heroCtaText: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#0052cc]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-500 font-semibold mb-1">
                    Headline Title
                  </label>
                  <input
                    type="text"
                    value={formData.heroHeadline}
                    onChange={(e) => setFormData({ ...formData, heroHeadline: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#0052cc]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-500 font-semibold mb-1">
                    Sub-headline Text
                  </label>
                  <textarea
                    rows={2}
                    value={formData.heroSubheadline}
                    onChange={(e) => setFormData({ ...formData, heroSubheadline: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#0052cc]"
                  />
                </div>
              </div>

              {/* Promo Voucher & M-Pesa Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                  <label className="font-bold text-slate-800 block">Voucher Promotion Code</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formData.promoCode}
                      onChange={(e) => setFormData({ ...formData, promoCode: e.target.value.toUpperCase() })}
                      className="w-2/3 px-3 py-1.5 font-mono font-bold border border-gray-300 rounded-lg text-xs bg-white focus:outline-none"
                    />
                    <div className="flex items-center gap-1 w-1/3">
                      <input
                        type="number"
                        value={formData.promoDiscountPercent}
                        onChange={(e) =>
                          setFormData({ ...formData, promoDiscountPercent: Number(e.target.value) })
                        }
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs bg-white text-center font-bold"
                      />
                      <span className="font-bold text-slate-700">%</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                  <label className="font-bold text-slate-800 block">Lipa na M-Pesa CMS Credentials</label>
                  <div className="flex gap-2 text-[11px]">
                    <div>
                      <span className="text-gray-500 block text-[10px]">Paybill:</span>
                      <input
                        type="text"
                        value={formData.mpesaPaybillNumber}
                        onChange={(e) => setFormData({ ...formData, mpesaPaybillNumber: e.target.value })}
                        className="w-full px-2.5 py-1 font-mono font-bold border border-gray-300 rounded text-xs bg-white"
                      />
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[10px]">Account Name:</span>
                      <input
                        type="text"
                        value={formData.mpesaAccountNumber}
                        onChange={(e) => setFormData({ ...formData, mpesaAccountNumber: e.target.value })}
                        className="w-full px-2.5 py-1 font-mono font-bold border border-gray-300 rounded text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Save CTA */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-6 py-2.5 rounded-lg font-bold text-xs shadow-md transition-all flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Save CMS Content &amp; Update Live Store</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: WORDPRESS REST API SYNC & WP-ADMIN LOGIN */}
          {activeTab === 'api' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800">WordPress Login &amp; REST API Connection</h3>
                <p className="text-[11px] text-gray-500">
                  Access your WordPress administrator dashboard (/wp-admin) directly or connect your headless REST API credentials.
                </p>
              </div>

              {/* Direct WP-Admin Login Card */}
              <div className="p-4 bg-gradient-to-r from-blue-900 to-indigo-950 text-white rounded-xl shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded bg-blue-500 text-white font-black text-xs flex items-center justify-center">
                        W
                      </div>
                      <h4 className="font-bold text-sm text-white">Direct WordPress Admin Access</h4>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-semibold">
                        Live Backend
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300">
                      Log into your standard WordPress control panel to manage themes, plugins, WooCommerce orders, and posts.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href={`${(formData.siteUrl || 'https://rohal.co.ke').replace(/\/+$/, '')}/wp-admin`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open WP-Admin</span>
                    </a>
                    <a
                      href={`${(formData.siteUrl || 'https://rohal.co.ke').replace(/\/+$/, '')}/wp-login.php`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>WP Login Screen</span>
                    </a>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px] text-blue-200">
                  <span className="font-semibold text-white">Direct URL:</span>
                  <code className="bg-black/30 px-2 py-0.5 rounded font-mono text-[10px] text-blue-300">
                    {(formData.siteUrl || 'https://rohal.co.ke').replace(/\/+$/, '')}/wp-admin
                  </code>
                </div>
              </div>

              {/* API Configuration & Connection Form */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3.5">
                <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span>WordPress REST API Endpoints &amp; Authentication</span>
                </h4>

                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-800 font-bold mb-1">WordPress Site Base URL</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={formData.siteUrl}
                        onChange={(e) => setFormData({ ...formData, siteUrl: e.target.value })}
                        placeholder="https://rohal.co.ke"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleTestWpConnection}
                        disabled={isTestingApi}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {isTestingApi ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Globe className="w-3.5 h-3.5" />
                        )}
                        <span>Test REST API</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-800 font-bold mb-1">WordPress Admin Username</label>
                      <input
                        type="text"
                        value={formData.wpUsername || ''}
                        onChange={(e) => setFormData({ ...formData, wpUsername: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-800 font-bold mb-1">
                        Application Password / Secret Token
                      </label>
                      <input
                        type="password"
                        value={formData.wpApplicationPassword || ''}
                        onChange={(e) => setFormData({ ...formData, wpApplicationPassword: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-gray-500 flex items-center gap-2 pt-1">
                  <span>REST API Endpoint:</span>
                  <code className="bg-white px-2 py-0.5 rounded border border-gray-200 font-mono text-[10px] text-blue-700">
                    {formData.siteUrl}/wp-json/wp/v2/posts
                  </code>
                </div>

                {apiTestResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                      apiTestResult.success
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    {apiTestResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="font-bold">{apiTestResult.message}</p>
                      {apiTestResult.recentTitles && apiTestResult.recentTitles.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[11px] font-semibold text-emerald-900 block">
                            Recent Synced Posts:
                          </span>
                          <ul className="list-disc list-inside text-[11px] text-emerald-800">
                            {apiTestResult.recentTitles.map((t, idx) => (
                              <li key={idx}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Explanatory Banner & Step-by-Step Instructions */}
              <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-xl space-y-2 text-blue-950 text-xs">
                <div className="font-bold flex items-center gap-1.5 text-blue-900">
                  <Code2 className="w-4 h-4 text-blue-700" />
                  <span>How WordPress Login &amp; Headless Architecture Work</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  This storefront is decoupled from the traditional monolithic WordPress frontend. You manage your content, WooCommerce products, and plugins in standard WordPress admin, while customers enjoy the ultra-fast React frontend with integrated Lipa na M-Pesa STK Push and instant Kenya pickup resolution.
                </p>
                <div className="pt-2 border-t border-blue-200/60">
                  <h5 className="font-bold text-[11px] text-blue-900 mb-1">Step-by-step Setup:</h5>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-blue-800">
                    <li>Log into your WordPress admin by clicking <strong>Open WP-Admin</strong> above.</li>
                    <li>Go to <strong>Users &gt; Profile</strong>, scroll down to <strong>Application Passwords</strong>.</li>
                    <li>Add a new application password named <em>Rohal Storefront</em>.</li>
                    <li>Paste the password into the field above and click <strong>Save CMS Content</strong> to establish secure two-way sync.</li>
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PRODUCTS DATABASE (STANDALONE CLOUD FIRESTORE & LOCAL SYNC) */}
          {activeTab === 'database' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-blue-900 to-indigo-950 p-4 rounded-xl text-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center font-black text-white text-lg shadow-inner">
                    <Database className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white flex items-center gap-2">
                      Storefront Products &amp; Cloud Sync Database
                      <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">
                        Cloud Firestore + LocalStorage
                      </span>
                    </h3>
                    <p className="text-[11px] text-blue-200">
                      100% standalone catalog powered by Cloud Firestore real-time persistence and browser cache for static cPanel hosting.
                    </p>
                  </div>
                </div>

                {onSeedFromWordPress && (
                  <button
                    type="button"
                    onClick={onSeedFromWordPress}
                    className="shrink-0 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sync Catalog Database</span>
                  </button>
                )}
              </div>

              {/* Status and Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg border border-gray-200 bg-white shadow-xs">
                  <span className="text-[11px] text-gray-500 block">Active Products</span>
                  <span className="text-xl font-black text-slate-900">{productsCount} Items</span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">Ready for instant edit/delete</span>
                </div>
                <div className="p-3 rounded-lg border border-gray-200 bg-white shadow-xs">
                  <span className="text-[11px] text-gray-500 block">Storage Engine</span>
                  <span className="text-sm font-black text-slate-900">Firestore + LocalStorage</span>
                  <span className="text-[10px] text-gray-500 block mt-0.5 font-mono">Zero server dependency</span>
                </div>
                <div className="p-3 rounded-lg border border-gray-200 bg-white shadow-xs">
                  <span className="text-[11px] text-gray-500 block">Deployment Target</span>
                  <span className="text-sm font-black text-emerald-700">Static cPanel / CDN</span>
                  <span className="text-[10px] text-gray-500 block mt-0.5 font-mono">public_html ready</span>
                </div>
              </div>

              {/* Live Catalog Inspector */}
              <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-blue-950">Standalone Catalog Integrity Check</h4>
                    <p className="text-[11px] text-blue-800">
                      Inspect active browser and seeded catalog records currently loaded in this storefront.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isTestingProductsDb}
                    onClick={() => {
                      setIsTestingProductsDb(true);
                      try {
                        const raw = localStorage.getItem('rohal_products_v2');
                        const localProds = raw ? JSON.parse(raw) : [];
                        const catalogList =
                          Array.isArray(localProds) && localProds.length > 0
                            ? localProds
                            : getSeededCatalogProducts();
                        setProductsDbTestResult({
                          success: true,
                          engine: 'Cloud Firestore + LocalStorage Standalone',
                          count: catalogList.length,
                          products: catalogList,
                        });
                      } catch (err: any) {
                        setProductsDbTestResult({ error: err.message });
                      } finally {
                        setIsTestingProductsDb(false);
                      }
                    }}
                    className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isTestingProductsDb ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
                    <span>Inspect Catalog Store</span>
                  </button>
                </div>

                {productsDbTestResult && (
                  <div className="mt-2 p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-[10px] max-h-48 overflow-y-auto space-y-1">
                    <div className="text-emerald-400 font-bold">
                      ✓ READY | Engine: {productsDbTestResult.engine} ({productsDbTestResult.count} products)
                    </div>
                    <pre className="text-slate-300">
                      {JSON.stringify(
                        {
                          success: productsDbTestResult.success,
                          engine: productsDbTestResult.engine,
                          total: productsDbTestResult.count,
                          sampleProduct: productsDbTestResult.products?.[0]
                            ? {
                                id: productsDbTestResult.products[0].id,
                                name: productsDbTestResult.products[0].name,
                                price: productsDbTestResult.products[0].price,
                                sku: productsDbTestResult.products[0].sku,
                              }
                            : null,
                        },
                        null,
                        2
                      )}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: WORDPRESS PLUGINS & DIRECTORY */}
          {activeTab === 'plugins' && (
            <div className="space-y-4">
              {/* Header & Status Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white rounded-xl p-4 border border-slate-800 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Puzzle className="w-5 h-5 text-[#0052cc]" />
                      <h3 className="font-extrabold text-sm text-white">Storefront Plugin Directory &amp; Extensions Hub</h3>
                      <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Server className="w-2.5 h-2.5" />
                        Cloud Firestore &amp; Local Sync
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300 mt-1">
                      Browse, install, and activate review engines, SEO suites, and commerce extensions with instant Cloud Firestore &amp; local persistence.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`${(formData.siteUrl || 'https://rohal.co.ke').replace(/\/+$/, '')}/wp-admin/plugin-install.php`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-[11px] font-bold flex items-center gap-1 transition-colors shadow-xs"
                      title="Open official WordPress plugin installer in wp-admin"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>wp-admin Plugins</span>
                    </a>
                    <span className="px-2.5 py-1.5 bg-white/10 rounded-md text-[11px] font-mono text-gray-200">
                      {installedPlugins.length} installed ({installedPlugins.filter((p) => p.isEnabled).length} active)
                    </span>
                    <button
                      type="button"
                      onClick={loadPlugins}
                      disabled={isLoadingPlugins}
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 text-gray-200 rounded-md transition-colors"
                      title="Refresh plugins from server"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPlugins ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Step-by-Step Plugin Guide Card */}
              <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl text-amber-950 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <Puzzle className="w-4 h-4 text-[#0052cc]" />
                  <span>How Adding Plugins Works in Rohal Storefront (3 Methods)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1 text-[11px] leading-relaxed">
                  <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/60">
                    <span className="font-extrabold text-amber-950 block mb-0.5">1. WordPress Directory</span>
                    <p className="text-amber-800">
                      Search below for official plugins (Yoast, WooCommerce, LiteSpeed, etc.) and click <strong>Install &amp; Activate Now</strong> for instant setup.
                    </p>
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/60">
                    <span className="font-extrabold text-amber-950 block mb-0.5">2. Upload ZIP Archive</span>
                    <p className="text-amber-800">
                      Click the <strong>Upload Plugin</strong> tab above to deploy custom .zip archives or manifest files directly to your live server.
                    </p>
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/60">
                    <span className="font-extrabold text-amber-950 block mb-0.5">3. WordPress /wp-admin</span>
                    <p className="text-amber-800">
                      Click <strong>wp-admin Plugins</strong> to install any plugin directly from your traditional WordPress dashboard.
                    </p>
                  </div>
                </div>
              </div>

              {/* Notification Banner */}
              {pluginNotification && (
                <div
                  className={`p-3 rounded-lg border text-xs font-semibold flex items-center justify-between animate-fade-in ${
                    pluginNotification.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {pluginNotification.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                    )}
                    <span>{pluginNotification.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPluginNotification(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* View Switcher Tabs */}
              <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPluginViewMode('directory')}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                      pluginViewMode === 'directory'
                        ? 'bg-[#0052cc] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Browse WordPress Directory</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPluginViewMode('installed')}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                      pluginViewMode === 'installed'
                        ? 'bg-[#0052cc] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Installed Store Plugins ({installedPlugins.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPluginViewMode('upload')}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                      pluginViewMode === 'upload'
                        ? 'bg-[#0052cc] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Plugin (.zip / JSON)</span>
                  </button>
                </div>
              </div>

              {/* SUBVIEW 1: WORDPRESS DIRECTORY */}
              {pluginViewMode === 'directory' && (
                <div className="space-y-4">
                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search WordPress &amp; WooCommerce plugins (e.g., Yoast, LiteSpeed, PDF, Security)..."
                        value={pluginSearchQuery}
                        onChange={(e) => setPluginSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-[#0052cc] focus:border-[#0052cc] text-slate-800"
                      />
                      {pluginSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setPluginSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Categories */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'reviews', label: 'Reviews' },
                        { id: 'payment', label: 'Payment' },
                        { id: 'seo', label: 'SEO' },
                        { id: 'security', label: 'Security' },
                        { id: 'performance', label: 'Cache & Speed' },
                        { id: 'utilities', label: 'Utilities' },
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setPluginCategoryFilter(cat.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                            pluginCategoryFilter === cat.id
                              ? 'bg-slate-900 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Directory Grid */}
                  {isLoadingPlugins ? (
                    <div className="py-12 text-center text-gray-500">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0052cc] mb-2" />
                      <p className="text-xs font-semibold">Connecting to WordPress Plugin Directory API...</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {directoryPlugins
                        .filter((p) => {
                          const matchesCat =
                            pluginCategoryFilter === 'all' || p.category === pluginCategoryFilter;
                          const q = pluginSearchQuery.toLowerCase().trim();
                          const matchesQ =
                            !q ||
                            p.name.toLowerCase().includes(q) ||
                            p.description.toLowerCase().includes(q) ||
                            (p.author && p.author.toLowerCase().includes(q));
                          return matchesCat && matchesQ;
                        })
                        .map((plugin) => {
                          const isAlreadyInstalled = installedPlugins.some(
                            (ip) => ip.id === plugin.id || (ip as any).slug === (plugin as any).slug
                          );
                          const installedInstance = installedPlugins.find(
                            (ip) => ip.id === plugin.id || (ip as any).slug === (plugin as any).slug
                          );
                          const isInstalling = installingPluginId === plugin.id;

                          return (
                            <div
                              key={plugin.id}
                              className="border border-gray-200 rounded-xl p-3.5 bg-white shadow-xs hover:border-[#0052cc]/60 transition-all flex flex-col justify-between"
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-2.5">
                                    <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center flex-shrink-0 font-bold">
                                      <Puzzle className="w-5 h-5 text-blue-600" />
                                    </div>
                                    <div>
                                      <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                                        {plugin.name}
                                      </h4>
                                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-gray-500 font-medium">
                                        <span>By {plugin.author}</span>
                                        <span>•</span>
                                        <span className="font-mono">{plugin.version}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 flex-shrink-0">
                                    {plugin.category}
                                  </span>
                                </div>

                                <p className="text-[11px] text-slate-600 mt-2.5 line-clamp-3 leading-relaxed">
                                  {plugin.description}
                                </p>

                                {/* Meta ratings and installs */}
                                <div className="mt-3 flex items-center gap-3 text-[10px] text-gray-500">
                                  <div className="flex items-center gap-1 text-amber-600 font-bold">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                    <span>{(plugin as any).rating ?? '-'}</span>
                                  </div>
                                  <span>•</span>
                                  <div className="flex items-center gap-1">
                                    <Download className="w-3 h-3 text-gray-400" />
                                    <span>
                                      {(plugin as any).downloadCount
                                        ? `${Number((plugin as any).downloadCount).toLocaleString()} installs`
                                        : 'Active WP Plugin'}
                                    </span>
                                  </div>
                                  <span>•</span>
                                  <span className="text-emerald-700 font-medium">Tested WP 6.4+</span>
                                </div>
                              </div>

                              {/* Install / Active Action */}
                              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                                {isAlreadyInstalled ? (
                                  <div className="flex items-center justify-between w-full">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`w-2 h-2 rounded-full ${
                                          installedInstance?.isEnabled ? 'bg-emerald-500' : 'bg-gray-400'
                                        }`}
                                      />
                                      <span className="text-[11px] font-bold text-emerald-700">
                                        {installedInstance?.isEnabled ? 'Installed & Active' : 'Installed (Disabled)'}
                                      </span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handleTogglePluginStatus(installedInstance?.id || plugin.id)}
                                      className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-semibold cursor-pointer"
                                    >
                                      {installedInstance?.isEnabled ? (
                                        <>
                                          <ToggleRight className="w-6 h-6 text-emerald-600" />
                                          <span className="text-[10px]">Active</span>
                                        </>
                                      ) : (
                                        <>
                                          <ToggleLeft className="w-6 h-6 text-gray-400" />
                                          <span className="text-[10px]">Enable</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isInstalling}
                                    onClick={() => handleInstallPlugin(plugin.id)}
                                    className="w-full py-1.5 px-3 bg-[#0052cc] hover:bg-[#0747a6] text-white rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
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

              {/* SUBVIEW 2: INSTALLED PLUGINS */}
              {pluginViewMode === 'installed' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Manage currently installed plugins and extensions for your Rohal store.</span>
                    <span className="font-bold text-slate-700">{installedPlugins.length} Installed</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {installedPlugins.map((plugin) => (
                      <div
                        key={plugin.id}
                        className={`border rounded-xl p-3.5 transition-all flex flex-col justify-between ${
                          plugin.isEnabled
                            ? 'bg-white border-emerald-300 shadow-xs'
                            : 'bg-gray-50/70 border-gray-200 opacity-80'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold flex-shrink-0 ${
                                  plugin.isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                                }`}
                              >
                                <Puzzle className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="font-bold text-xs text-slate-900 leading-tight">{plugin.name}</h4>
                                <div className="flex items-center gap-1.5 text-[10px] text-gray-500 mt-0.5">
                                  <span>{plugin.author}</span>
                                  <span>•</span>
                                  <span className="font-mono">{plugin.version}</span>
                                </div>
                              </div>
                            </div>

                            {/* Toggle */}
                            <button
                              type="button"
                              onClick={() => handleTogglePluginStatus(plugin.id)}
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

                          <p className="text-[11px] text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                            {plugin.description}
                          </p>

                          {plugin.configSummary && (
                            <div className="mt-2 px-2 py-1 bg-slate-100 rounded text-[10px] font-mono text-slate-700 truncate">
                              {plugin.configSummary}
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                plugin.isEnabled ? 'bg-emerald-500' : 'bg-gray-300'
                              }`}
                            />
                            <span
                              className={`text-[10px] font-bold ${
                                plugin.isEnabled ? 'text-emerald-700' : 'text-gray-500'
                              }`}
                            >
                              {plugin.isEnabled ? 'Active' : 'Disabled'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setConfiguringPlugin(plugin);
                                setConfigSettings(plugin.settings || {});
                              }}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-semibold text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <SettingsIcon className="w-3 h-3 text-slate-600" />
                              <span>Settings</span>
                            </button>

                            {confirmUninstallId === plugin.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmUninstallPlugin(plugin.id)}
                                  className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-[10px] cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmUninstallId(null)}
                                  className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded font-semibold text-[10px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmUninstallId(plugin.id)}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded font-semibold text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                                title="Uninstall plugin"
                              >
                                <Trash2 className="w-3 h-3 text-rose-600" />
                                <span>Uninstall</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBVIEW 3: UPLOAD PLUGIN */}
              {pluginViewMode === 'upload' && (
                <div className="max-w-xl mx-auto border border-gray-200 rounded-xl p-5 bg-white shadow-xs">
                  <div className="flex items-center gap-2 pb-3 border-b border-gray-100 mb-4">
                    <Upload className="w-5 h-5 text-[#0052cc]" />
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">Upload WordPress Extension Package</h4>
                      <p className="text-[11px] text-gray-500">
                        Deploy a custom WordPress or WooCommerce plugin (.zip package or manifest) directly to the server.
                      </p>
                    </div>
                  </div>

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
                          onChange={(e) => setUploadCategory(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0052cc] text-slate-800 text-xs"
                        >
                          <option value="reviews">Customer Reviews &amp; Ratings</option>
                          <option value="payment">Payment Gateway</option>
                          <option value="logistics">Logistics &amp; Courier</option>
                          <option value="seo">SEO &amp; Schema</option>
                          <option value="marketing">Marketing &amp; Sales</option>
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
                          className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0052cc] text-slate-800 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Author / Organization</label>
                      <input
                        type="text"
                        placeholder="e.g. Rohal Tech Labs / External ISV"
                        value={uploadAuthor}
                        onChange={(e) => setUploadAuthor(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0052cc] text-slate-800 text-xs"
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
                          id="wp-plugin-file-upload"
                        />
                        <label
                          htmlFor="wp-plugin-file-upload"
                          className="inline-block mt-2 px-3 py-1 bg-white border border-gray-300 rounded text-[11px] font-bold text-slate-700 hover:bg-gray-50 cursor-pointer"
                        >
                          Browse File
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Description *</label>
                      <textarea
                        required
                        rows={3}
                        placeholder="Detail the capabilities, hooks, and integration points for this plugin..."
                        value={uploadDesc}
                        onChange={(e) => setUploadDesc(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0052cc] text-slate-800 text-xs"
                      />
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPluginViewMode('directory')}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-bold text-xs hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isUploading}
                        className="px-5 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        {isUploading ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading to Server...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            <span>Install Plugin Package</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* Plugin Configuration Modal */}
          {configuringPlugin && (
            <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
              <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-200 animate-in fade-in zoom-in-95">
                <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <SettingsIcon className="w-4 h-4 text-[#0052cc]" />
                    <h3 className="text-sm font-bold text-white">Configure {configuringPlugin.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfiguringPlugin(null)}
                    className="p-1 text-gray-400 hover:text-white rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveSettingsSubmit} className="p-5 space-y-4 text-xs">
                  <p className="text-[11px] text-gray-600">
                    Update runtime parameters for this plugin. Changes sync cleanly across Cloud Firestore and storefront modules.
                  </p>

                  <div className="space-y-3">
                    {Object.keys(configSettings).length > 0 ? (
                      Object.entries(configSettings).map(([key, val]) => (
                        <div key={key}>
                          <label className="block font-bold text-slate-800 mb-1 capitalize">
                            {key.replace(/([A-Z])/g, ' $1')}
                          </label>
                          {typeof val === 'boolean' ? (
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={val}
                                onChange={(e) =>
                                  setConfigSettings({ ...configSettings, [key]: e.target.checked })
                                }
                                className="w-4 h-4 text-[#0052cc] rounded"
                              />
                              <span className="text-xs text-slate-700">Enable this option</span>
                            </label>
                          ) : (
                            <input
                              type={typeof val === 'number' ? 'number' : 'text'}
                              value={val}
                              onChange={(e) =>
                                setConfigSettings({
                                  ...configSettings,
                                  [key]: typeof val === 'number' ? Number(e.target.value) : e.target.value,
                                })
                              }
                              className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0052cc] text-slate-800 text-xs"
                            />
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded text-slate-600 text-xs">
                        No custom settings schema defined for this plugin. It operates with standard defaults.
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfiguringPlugin(null)}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-bold text-xs hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingConfig}
                      className="px-5 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSavingConfig ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving to Server...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Settings</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
