import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Save,
  RefreshCw,
  Key,
  Server,
  Send,
  ExternalLink,
  Zap,
  Lock,
  Copy,
  Check,
} from 'lucide-react';
import { getStoredPlugins, savePluginSettingsApi } from '../../utils/pluginsApi';
import { getPluginById } from '../../utils/pluginBridge';
import {
  fetchLaravelMpesaStatus,
  getLaravelApiBaseUrl,
  getLaravelMpesaBaseUrl,
  LaravelMpesaStatus,
  testLaravelMpesaCredentials,
} from '../../utils/laravelBackend';
import { fetchCloudSystemDoc, saveCloudSystemDoc } from '../../lib/firestoreService';

const MPESA_STORAGE_KEY = 'rohal_mpesa_config_v1';

const LARAVEL_ENV_SNIPPET = `MPESA_ENVIRONMENT=production
MPESA_CONSUMER_KEY=your_daraja_consumer_key
MPESA_CONSUMER_SECRET=your_daraja_consumer_secret
MPESA_PASSKEY=your_lipa_na_mpesa_online_passkey
MPESA_SHORTCODE=4114283
MPESA_SHORTCODE_TYPE=paybill
MPESA_PARTY_B=4114283
MPESA_ACCOUNT_REFERENCE=ROHALTECH
MPESA_TRANSACTION_DESC="Rohal Tech Online Purchase"
MPESA_CALLBACK_URL=https://api.rohal.co.ke/api/v1/mpesa/callback
MPESA_CALLBACK_TOKEN=optional_random_secret_token`;

interface AdminMpesaTabProps {
  staffToken?: string;
  onOpenExternalModal?: () => void;
}

export const AdminMpesaTab: React.FC<AdminMpesaTabProps> = () => {
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('production');
  const [shortcode, setShortcode] = useState('4114283');
  const [shortcodeType, setShortcodeType] = useState<'paybill' | 'till'>('paybill');
  const [paybillNumber, setPaybillNumber] = useState('4114283');
  const [tillNumber, setTillNumber] = useState('');
  const [relayEndpointUrl, setRelayEndpointUrl] = useState('');
  const [enableStkPush, setEnableStkPush] = useState(true);
  const [accountReference, setAccountReference] = useState('ROHALTECH');
  const [transactionDesc, setTransactionDesc] = useState('Rohal Purchase');

  // Laravel .env server-side status
  const [laravelStatus, setLaravelStatus] = useState<LaravelMpesaStatus | null>(null);
  const [laravelStatusError, setLaravelStatusError] = useState<string | null>(null);
  const [checkingLaravel, setCheckingLaravel] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);

  // UI state
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Connection test state
  const [isValidating, setIsValidating] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; details?: string } | null>(null);

  // Live STK test state
  const [testPhone, setTestPhone] = useState('0735576324');
  const [testAmount, setTestAmount] = useState('1');
  const [isSendingStk, setIsSendingStk] = useState(false);
  const [stkResult, setStkResult] = useState<{ success: boolean; message: string } | null>(null);

  const laravelApiBase = getLaravelApiBaseUrl();
  const laravelMpesaBase = getLaravelMpesaBaseUrl();
  const customRelay = relayEndpointUrl.trim().replace(/\/+$/, '');
  const hasCustomRelay = /^https?:\/\//i.test(customRelay);
  const effectiveRelayBase = hasCustomRelay ? customRelay : laravelMpesaBase;
  const usingLaravelMpesa = Boolean(!hasCustomRelay && laravelMpesaBase);
  const hasActiveStkEndpoint = Boolean(effectiveRelayBase && enableStkPush);

  const refreshLaravelStatus = async () => {
    if (!laravelApiBase) {
      setLaravelStatus(null);
      setLaravelStatusError(null);
      return;
    }
    setCheckingLaravel(true);
    setLaravelStatusError(null);
    const res = await fetchLaravelMpesaStatus();
    if (res.ok && res.status) {
      setLaravelStatus(res.status);
    } else {
      setLaravelStatus(null);
      setLaravelStatusError(res.error || 'Could not reach Laravel /api/v1/mpesa/status.');
    }
    setCheckingLaravel(false);
  };

  const loadConfig = async () => {
    setSaveError(null);
    const rawPlugin = getPluginById(getStoredPlugins(), 'plugin-mpesa');
    const pluginSettings = rawPlugin?.settings || {};

    let localData: any = null;
    try {
      const raw = localStorage.getItem(MPESA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Scrub any legacy Daraja secrets from browser localStorage
        if (parsed && ('consumerKey' in parsed || 'consumerSecret' in parsed || 'passkey' in parsed)) {
          const { consumerKey: _k, consumerSecret: _s, passkey: _p, ...clean } = parsed;
          localData = clean;
          localStorage.setItem(MPESA_STORAGE_KEY, JSON.stringify(clean));
        } else {
          localData = parsed;
        }
      }
    } catch {
      localData = null;
    }

    const applyData = (data: any) => {
      if (!data) return;
      if (data.environment) setEnvironment(data.environment === 'sandbox' ? 'sandbox' : 'production');
      if (data.shortcode || data.paybillNumber) {
        setShortcode(String(data.shortcode || data.paybillNumber || '4114283'));
      }
      if (data.shortcodeType) setShortcodeType(data.shortcodeType === 'till' ? 'till' : 'paybill');
      if (data.paybillNumber || data.shortcode) {
        setPaybillNumber(String(data.paybillNumber || data.shortcode || '4114283'));
      }
      if (data.tillNumber !== undefined) setTillNumber(String(data.tillNumber || ''));
      if (data.accountReference || data.accountPrefix) {
        setAccountReference(String(data.accountReference || data.accountPrefix || 'ROHALTECH'));
      }
      if (data.transactionDesc) setTransactionDesc(String(data.transactionDesc));
      if (typeof data.relayEndpointUrl === 'string') setRelayEndpointUrl(data.relayEndpointUrl);
      if (data.enableStkPush !== undefined) setEnableStkPush(Boolean(data.enableStkPush));
    };

    applyData(pluginSettings);
    if (localData) applyData(localData);

    try {
      const cloudDoc = await fetchCloudSystemDoc('mpesa_config');
      if (cloudDoc) applyData(cloudDoc);
    } catch {
      // Cloud sync is optional if offline
    }

    await refreshLaravelStatus();
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(LARAVEL_ENV_SNIPPET);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2500);
    } catch {
      setCopiedEnv(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError(null);

    try {
      const cleanPaybill = paybillNumber.trim().replace(/[\r\n\t'"]/g, '') || '4114283';
      const cleanTill = tillNumber.trim().replace(/[\r\n\t'"]/g, '');
      const cleanShortcode =
        shortcodeType === 'till' && cleanTill
          ? cleanTill
          : shortcode.trim().replace(/[\r\n\t'"]/g, '') || cleanPaybill;
      const cleanRef = accountReference.trim() || 'ROHALTECH';
      const cleanDesc = transactionDesc.trim() || 'Rohal Purchase';
      const cleanRelay = relayEndpointUrl.trim().replace(/\/+$/, '');

      // Store ONLY public checkout display fields — Daraja secrets live exclusively in Laravel .env
      const payload = {
        environment,
        shortcode: cleanShortcode,
        shortcodeType,
        paybillNumber: cleanPaybill,
        tillNumber: cleanTill,
        relayEndpointUrl: cleanRelay,
        enableStkPush,
        accountReference: cleanRef,
        transactionDesc: cleanDesc,
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem(MPESA_STORAGE_KEY, JSON.stringify(payload));
      await saveCloudSystemDoc('mpesa_config', payload);

      const summary =
        shortcodeType === 'till' && cleanTill
          ? `Till ${cleanTill} (${cleanRef})`
          : `Paybill ${cleanPaybill} (${cleanRef})`;

      await savePluginSettingsApi(
        'plugin-mpesa',
        {
          environment,
          shortcodeType,
          shortcode: cleanShortcode,
          paybillNumber: cleanPaybill,
          tillNumber: cleanTill,
          accountPrefix: cleanRef,
          accountReference: cleanRef,
          transactionDesc: cleanDesc,
          relayEndpointUrl: cleanRelay,
          enableStkPush,
        },
        summary
      );

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save M-Pesa gateway configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const testDarajaOAuth = async () => {
    setIsValidating(true);
    setTestResult(null);

    try {
      if (usingLaravelMpesa) {
        await refreshLaravelStatus();
        const result = await testLaravelMpesaCredentials();
        setTestResult({
          success: result.success,
          message: result.message,
          details: result.details || (result.missingKeys?.length ? `Missing .env keys: ${result.missingKeys.join(', ')}` : undefined),
        });
      } else if (hasCustomRelay) {
        const res = await fetch(`${customRelay}/test-credentials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            environment,
            shortcode: shortcode.trim() || paybillNumber.trim() || '4114283',
          }),
        });
        const data = await res.json();
        setTestResult({
          success: Boolean(data.success),
          message: data.message || (data.success ? 'External HTTPS Daraja relay verified.' : 'Relay verification failed.'),
          details: data.details,
        });
      } else {
        const hasBusinessId = Boolean(
          shortcodeType === 'till' ? tillNumber.trim() : paybillNumber.trim()
        );
        if (!hasBusinessId) {
          setTestResult({
            success: false,
            message: 'Enter a valid Paybill or Buy Goods Till number to generate checkout QR codes.',
          });
        } else {
          setTestResult({
            success: true,
            message: `Paybill / Till QR Gateway active (${shortcodeType === 'till' ? `Till ${tillNumber}` : `Paybill ${paybillNumber}`}).`,
            details:
              'Connect your Laravel backend under Admin Settings -> cPanel Deploy to run Daraja OAuth and STK Push strictly from Laravel .env.',
          });
        }
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Could not reach M-Pesa backend endpoint.',
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleSendTestStk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPhone.trim()) return;

    if (!effectiveRelayBase) {
      setStkResult({
        success: false,
        message:
          'No Laravel API or external HTTPS relay connected. Connect your Laravel backend under cPanel Deploy to trigger server-side STK Push prompts.',
      });
      return;
    }

    setIsSendingStk(true);
    setStkResult(null);

    try {
      const res = await fetch(`${effectiveRelayBase}/stkpush`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: testPhone.trim(),
          amount: Number(testAmount) || 1,
          orderNumber: 'ROH-TEST-STK',
          accountReference: accountReference.trim() || 'ROHALTECH',
          transactionDesc: 'Test STK',
        }),
      });

      const data = await res.json();
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Failed to trigger STK Push.');
      }

      setStkResult({
        success: true,
        message: data.customerMessage || `STK push prompt sent to ${testPhone}. Check your phone display.`,
      });
    } catch (err: any) {
      setStkResult({
        success: false,
        message: err.message || 'STK Push dispatch failed.',
      });
    } finally {
      setIsSendingStk(false);
    }
  };

  const isBusinessConfigured = Boolean(
    shortcodeType === 'till' ? tillNumber.trim() : paybillNumber.trim()
  );

  return (
    <div id="admin-mpesa-tab" className="space-y-6 text-slate-800 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-5 sm:p-6 border border-emerald-900/60 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Smartphone className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base sm:text-lg font-black text-white">
                Safaricom M-Pesa Payment Gateway
              </h3>
              {isBusinessConfigured ? (
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {usingLaravelMpesa
                      ? 'Laravel .env STK + QR Ready'
                      : hasCustomRelay
                      ? 'External STK Relay + QR Ready'
                      : 'Paybill QR Gateway Active'}
                  </span>
                </span>
              ) : (
                <span className="bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Shortcode Required</span>
                </span>
              )}
              <span className="bg-slate-800 text-slate-300 border border-slate-700 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-400" />
                <span>Secrets in Laravel .env</span>
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Daraja API keys (<span className="font-mono">MPESA_CONSUMER_KEY</span>, <span className="font-mono">MPESA_CONSUMER_SECRET</span>, <span className="font-mono">MPESA_PASSKEY</span>) are configured strictly inside your Laravel server <span className="font-mono">.env</span> file and are never stored in the browser.
            </p>
          </div>

          <a
            href="https://developer.safaricom.co.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0 self-start sm:self-center shadow-md"
          >
            <span>Daraja Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Laravel .env Server-Side Status Card */}
      <div className="bg-slate-950 text-slate-100 rounded-2xl p-5 border border-slate-800 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-emerald-400" />
            <div>
              <h4 className="font-extrabold text-sm text-white">
                Laravel Server-Side Daraja Configuration (.env)
              </h4>
              <p className="text-[11px] text-slate-400">
                {laravelApiBase
                  ? `Connected endpoint: ${laravelMpesaBase}`
                  : 'Connect your Laravel API URL in cPanel Deploy to enable server-side STK Push.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyEnv}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer border border-slate-700"
            >
              {copiedEnv ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEnv ? 'Copied .env' : 'Copy .env Keys'}</span>
            </button>
            {laravelApiBase && (
              <button
                type="button"
                onClick={refreshLaravelStatus}
                disabled={checkingLaravel}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingLaravel ? 'animate-spin' : ''}`} />
                <span>Refresh Status</span>
              </button>
            )}
          </div>
        </div>

        {laravelStatus && (
          <div
            className={`p-3 rounded-xl border text-xs flex flex-col gap-1.5 ${
              laravelStatus.configured
                ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
                : 'bg-amber-950/60 border-amber-700 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {laravelStatus.configured ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>
                    All required MPESA_* keys detected in Laravel .env ({laravelStatus.environment.toUpperCase()} • {laravelStatus.shortcodeType.toUpperCase()} {laravelStatus.shortcode})
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  <span>Missing Laravel .env keys: {laravelStatus.missingKeys.join(', ')}</span>
                </>
              )}
            </div>
            <p className="text-[11px] opacity-85 pl-6">
              Callback URL: {laravelStatus.hasCallbackUrl ? 'Configured (HTTPS)' : 'Missing HTTPS MPESA_CALLBACK_URL'} • Optional callback token: {laravelStatus.hasCallbackToken ? 'Enabled' : 'Not set'}
            </p>
          </div>
        )}

        {laravelStatusError && (
          <div className="p-3 rounded-xl border border-rose-800 bg-rose-950/50 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{laravelStatusError}</span>
          </div>
        )}

        <pre className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-[11px] text-emerald-300 font-mono overflow-x-auto leading-relaxed">
          {LARAVEL_ENV_SNIPPET}
        </pre>
      </div>

      {/* Save Success Alert */}
      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-xl text-emerald-950 text-xs flex items-center gap-2.5 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <div>
            <strong className="block font-bold text-sm">Public Paybill &amp; QR Settings Saved!</strong>
            <p className="text-[11px] text-emerald-800 mt-0.5">
              Public Paybill/Till details synced to checkout QR codes and Cloud Firestore. Daraja API secrets remain exclusively on Laravel.
            </p>
          </div>
        </div>
      )}

      {/* Save Error Alert */}
      {saveError && (
        <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-xl text-rose-950 text-xs flex items-start gap-2.5 shadow-sm animate-fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="block font-bold text-sm">Failed to Save Configuration:</strong>
            <p className="text-[11px] text-rose-800 mt-0.5">{saveError}</p>
          </div>
        </div>
      )}

      {/* Main Public Checkout Display Form */}
      <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-600" />
            <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
              1. Public Paybill / Till QR Display Settings
            </h4>
          </div>
          <span className="text-[11px] text-gray-500 font-mono">
            {isBusinessConfigured ? 'QR Checkout Ready' : 'Incomplete'}
          </span>
        </div>

        {/* Business Identifiers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
          <div>
            <label className="block text-gray-700 font-bold mb-1">Shortcode Type</label>
            <select
              value={shortcodeType}
              onChange={(e) => setShortcodeType(e.target.value as 'paybill' | 'till')}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-emerald-600"
            >
              <option value="paybill">Paybill Number (CustomerPayBillOnline)</option>
              <option value="till">Buy Goods Till (CustomerBuyGoodsOnline)</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-700 font-bold mb-1">
              {shortcodeType === 'till' ? 'Store Till Number *' : 'Business Paybill Number *'}
            </label>
            <input
              type="text"
              required
              value={shortcodeType === 'till' ? tillNumber : paybillNumber}
              onChange={(e) => {
                const val = e.target.value.trim().replace(/[\r\n\t'"]/g, '');
                if (shortcodeType === 'till') {
                  setTillNumber(val);
                  setShortcode(val);
                } else {
                  setPaybillNumber(val);
                  setShortcode(val);
                }
              }}
              placeholder={shortcodeType === 'till' ? 'e.g. 524123' : 'e.g. 4114283'}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-bold mb-1">Account Reference</label>
            <input
              type="text"
              value={accountReference}
              onChange={(e) => setAccountReference(e.target.value.trim())}
              placeholder="ROHALTECH"
              maxLength={12}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Environment Display */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            Display Mode (Actual Daraja Environment Comes From Laravel .env)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label
              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                environment === 'production'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold shadow-2xs'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <input
                type="radio"
                name="mpesa-env"
                value="production"
                checked={environment === 'production'}
                onChange={() => setEnvironment('production')}
                className="text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <div>
                <span className="block font-bold">Production (Live)</span>
                <span className="text-[10px] text-gray-500 font-normal">
                  Customer QR payments to <strong>{shortcodeType === 'till' ? tillNumber || 'Till' : paybillNumber || '4114283'}</strong>
                </span>
              </div>
            </label>

            <label
              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                environment === 'sandbox'
                  ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold shadow-2xs'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <input
                type="radio"
                name="mpesa-env"
                value="sandbox"
                checked={environment === 'sandbox'}
                onChange={() => setEnvironment('sandbox')}
                className="text-amber-600 focus:ring-amber-500 w-4 h-4"
              />
              <div>
                <span className="block font-bold">Sandbox</span>
                <span className="text-[10px] text-gray-500 font-normal">
                  Mirror <span className="font-mono">MPESA_ENVIRONMENT=sandbox</span> while testing
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* STK Push Routing */}
        <div className="border-t border-gray-100 pt-5 space-y-4 text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-600" />
              <span>2. STK Push Endpoint Routing</span>
            </h4>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={enableStkPush}
                onChange={(e) => setEnableStkPush(e.target.checked)}
                className="rounded accent-emerald-600 w-4 h-4"
              />
              <span>Enable STK Push at Checkout</span>
            </label>
          </div>

          <div>
            <label className="block text-gray-700 font-bold mb-1">
              Optional Custom HTTPS Daraja Relay Override URL
            </label>
            <input
              type="url"
              value={relayEndpointUrl}
              onChange={(e) => setRelayEndpointUrl(e.target.value)}
              placeholder={laravelMpesaBase || 'Leave empty to use connected Laravel API automatically'}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono focus:outline-none focus:border-emerald-600"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              {laravelMpesaBase ? (
                <>
                  Leave blank to automatically route STK Push through your connected Laravel backend (
                  <span className="font-mono text-emerald-700">{laravelMpesaBase}</span>).
                </>
              ) : (
                'Leave blank for static Paybill QR & SMS receipt checkout, or connect your Laravel API under cPanel Deploy.'
              )}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={testDarajaOAuth}
            disabled={isValidating}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isValidating ? 'animate-spin' : ''}`} />
            <span>
              {isValidating
                ? 'Testing Server OAuth...'
                : usingLaravelMpesa
                ? 'Test Laravel .env Daraja OAuth'
                : 'Validate Gateway Config'}
            </span>
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Save className={`w-4 h-4 ${isSaving ? 'animate-spin' : ''}`} />
            <span>{isSaving ? 'Saving Settings...' : 'Save Public QR Settings'}</span>
          </button>
        </div>

        {/* Test Connection Result Box */}
        {testResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs space-y-1.5 animate-fade-in ${
              testResult.success
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-rose-50 border-rose-300 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {testResult.success ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Gateway Status: Ready</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>Gateway Status: Attention Needed</span>
                </>
              )}
            </div>
            <p className="text-[11px] pl-6 font-semibold">{testResult.message}</p>
            {testResult.details && (
              <pre className="text-[10px] pl-6 text-gray-700 bg-white/70 p-2 rounded overflow-x-auto whitespace-pre-wrap font-mono">
                {testResult.details}
              </pre>
            )}
          </div>
        )}
      </form>

      {/* STK Push Tester Box */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
              3. Test Server-Side STK Push
            </h4>
          </div>
          <span className="text-[10px] text-gray-500 font-semibold bg-gray-100 px-2 py-0.5 rounded">
            {hasActiveStkEndpoint
              ? usingLaravelMpesa
                ? 'Routing via Laravel .env'
                : 'Routing via Custom Relay'
              : 'Paybill QR Mode Active'}
          </span>
        </div>
        <p className="text-xs text-gray-600">
          Dispatch a diagnostic STK Push through{' '}
          <span className="font-mono text-slate-800">{effectiveRelayBase || 'Laravel API (not connected yet)'}</span>{' '}
          to confirm your server <span className="font-mono">.env</span> credentials and Safaricom callback URL.
        </p>

        <form onSubmit={handleSendTestStk} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <input
              type="text"
              required
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="07XX XXX XXX or 2547XXXXXXXX"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold focus:bg-white focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="w-28">
            <input
              type="number"
              min="1"
              required
              value={testAmount}
              onChange={(e) => setTestAmount(e.target.value)}
              placeholder="Amount (KSh)"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold focus:bg-white focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSendingStk}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Send className={`w-3.5 h-3.5 ${isSendingStk ? 'animate-spin' : ''}`} />
            <span>{isSendingStk ? 'Dispatching...' : 'Send Test Prompt'}</span>
          </button>
        </form>

        {stkResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs space-y-1 animate-fade-in ${
              stkResult.success
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-rose-50 border-rose-300 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {stkResult.success ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Prompt Dispatched Successfully!</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>STK Dispatch Notice</span>
                </>
              )}
            </div>
            <p className="text-[11px] pl-6">{stkResult.message}</p>
          </div>
        )}
      </div>
    </div>
  );
};
