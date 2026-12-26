import React, { useState } from 'react';
import {
  Lock,
  Mail,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  X,
  ExternalLink,
  Globe,
  Puzzle,
  Server,
  ArrowRight,
} from 'lucide-react';
import { StaffUser } from '../types';
import { authenticateStaffStandalone } from '../utils/standaloneAuth';
import {
  getLaravelApiBaseUrl,
  isLaravelBackendConfigured,
  loginWithLaravelBackend,
} from '../utils/laravelBackend';

interface StaffLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: StaffUser, token: string) => void;
  siteUrl?: string;
  onOpenWordPressCMS?: () => void;
}

export const StaffLoginModal: React.FC<StaffLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  siteUrl = 'https://rohal.co.ke',
  onOpenWordPressCMS,
}) => {
  const [activeTab, setActiveTab] = useState<'storefront' | 'wp_admin'>('storefront');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPendingApproval, setIsPendingApproval] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsPendingApproval(false);
    setIsLoading(true);

    try {
      const result = isLaravelBackendConfigured()
        ? await loginWithLaravelBackend(email.trim(), password)
        : await authenticateStaffStandalone(email.trim(), password);

      if (!result.success || !result.user || !result.token) {
        if (result.isPendingApproval) {
          setIsPendingApproval(true);
        }
        throw new Error(result.error || 'Authentication failed. Please check credentials.');
      }

      localStorage.removeItem('rohal_staff_user');
      onLoginSuccess(result.user, result.token);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const wpAdminTarget = `${siteUrl.replace(/\/+$/, '')}/wp-admin`;
  const wpLoginTarget = `${siteUrl.replace(/\/+$/, '')}/wp-login.php`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with WordPress & Security branding */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-5 sm:p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-blue-600 border border-blue-400/40 flex items-center justify-center text-white font-black text-xl shadow-inner">
              W
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight">WordPress CMS Admin Portal</h2>
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-400/30">
                  Secure Access
                </span>
              </div>
              <p className="text-xs text-gray-300 mt-0.5">
                Official Headless WordPress CMS &amp; Store Operations Console
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('storefront')}
            className={`flex-1 py-3 px-4 font-bold border-b-2 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'storefront'
                ? 'border-[#0052cc] text-[#0052cc] bg-white'
                : 'border-transparent text-gray-500 hover:text-slate-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>WordPress CMS Login</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wp_admin')}
            className={`flex-1 py-3 px-4 font-bold border-b-2 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'wp_admin'
                ? 'border-[#0052cc] text-[#0052cc] bg-white'
                : 'border-transparent text-gray-500 hover:text-slate-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Direct WordPress (/wp-admin)</span>
          </button>
        </div>

        {/* TAB 1: WORDPRESS CMS ADMIN LOGIN */}
        {activeTab === 'storefront' && (
          <div>
            {/* Notice */}
            <div className="bg-slate-900 border-b border-slate-800 p-3.5 flex items-start gap-2.5 text-xs text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed text-[11px]">
                <strong className="text-white">Strict RBAC Gateway:</strong>{' '}
                {isLaravelBackendConfigured() ? (
                  <>
                    Authenticating via Laravel Sanctum backend (<span className="text-emerald-300 font-mono">{getLaravelApiBaseUrl()}</span>).
                  </>
                ) : (
                  <>
                    Access is restricted to authorized accounts approved by the Primary Super Administrators (<span className="text-amber-300 font-medium">info@rohal.co.ke</span> &amp; <span className="text-amber-300 font-medium">technologiesrohal@gmail.com</span>).
                  </>
                )}
              </p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
              {errorMessage && (
                <div
                  className={`p-3.5 rounded-xl text-xs flex items-start gap-2.5 ${
                    isPendingApproval
                      ? 'bg-amber-50 border border-amber-300 text-amber-900 shadow-xs'
                      : 'bg-rose-50 border border-rose-200 text-rose-800'
                  }`}
                >
                  <AlertCircle
                    className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                      isPendingApproval ? 'text-amber-600' : 'text-rose-600'
                    }`}
                  />
                  <div>
                    <strong className="block font-bold">
                      {isPendingApproval ? 'Access Restricted — Account Pending Approval' : 'Authentication Error'}
                    </strong>
                    <span className="text-[11px] leading-relaxed mt-0.5 block">{errorMessage}</span>
                    {isPendingApproval && (
                      <span className="text-[10px] text-amber-800 font-medium block mt-1">
                        Please notify the Primary Super Administrator at <code className="bg-amber-100 px-1 py-0.5 rounded font-bold">info@rohal.co.ke</code> or <code className="bg-amber-100 px-1 py-0.5 rounded font-bold">technologiesrohal@gmail.com</code> to activate your profile.
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Staff Email / Administrator ID
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0052cc] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Authorization Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0052cc] focus:bg-white transition-all font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-4 bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-50 text-white py-3 rounded-lg font-bold text-sm uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Authenticating Credentials...</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Authenticate &amp; Open Console</span>
                  </span>
                )}
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setActiveTab('wp_admin')}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Looking to access traditional WordPress wp-admin instead?</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: DIRECT WORDPRESS ADMIN (/wp-admin) */}
        {activeTab === 'wp_admin' && (
          <div className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-blue-950 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-blue-900">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>Headless WordPress Architecture Overview</span>
              </div>
              <p className="text-[11px] leading-relaxed text-blue-800">
                This store is powered by a high-performance decoupled architecture. Your products, posts, themes, and plugins run in standard WordPress on your server, while customers interact with this responsive React storefront.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">
                Direct WordPress Access Links
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={wpAdminTarget}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-xl border border-blue-300 bg-blue-50/50 hover:bg-blue-100/70 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between text-blue-900 font-bold mb-1">
                      <span className="flex items-center gap-1.5">
                        <Server className="w-4 h-4 text-blue-600" />
                        <span>WP Dashboard</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-blue-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                    <p className="text-[10px] text-gray-600">Access full WordPress admin control panel</p>
                  </div>
                  <code className="mt-2 text-[10px] font-mono text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200 truncate">
                    {wpAdminTarget}
                  </code>
                </a>

                <a
                  href={wpLoginTarget}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between text-slate-900 font-bold mb-1">
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-4 h-4 text-slate-600" />
                        <span>WP Login Screen</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                    <p className="text-[10px] text-gray-600">Standard WordPress username &amp; password page</p>
                  </div>
                  <code className="mt-2 text-[10px] font-mono text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200 truncate">
                    {wpLoginTarget}
                  </code>
                </a>
              </div>
            </div>

            {/* Step-by-step instructions */}
            <div className="border border-gray-200 rounded-xl p-4 space-y-2.5 bg-gray-50/60">
              <h5 className="font-bold text-slate-800 text-[11px] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>How to Log In &amp; Add Plugins in WordPress:</span>
              </h5>
              <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                <li>
                  Click <strong>WP Dashboard</strong> above to open the WordPress login page in a new tab.
                </li>
                <li>
                  Enter your WordPress administrator username and password.
                </li>
                <li>
                  To add plugins in WordPress, navigate to <strong>Plugins &gt; Add New</strong> in the sidebar.
                </li>
                <li>
                  To manage plugins directly from this storefront, sign in to the <strong>WordPress CMS Login</strong> tab or open the <strong>WordPress CMS Studio</strong>.
                </li>
              </ol>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('storefront')}
                className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
              >
                ← Back to WordPress CMS Login
              </button>
            </div>
          </div>
        )}

        <div className="p-3.5 bg-slate-50 border-t border-slate-100 text-center text-gray-500 text-[11px]">
          Rohal Technologies Internal Network • Tarita Centre 4th Flr Rm 33, Eldoret
        </div>
      </div>
    </div>
  );
};
