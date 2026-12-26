import React, { useState, useEffect } from 'react';
import {
  X,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Key,
  Save,
  Check,
  Lock,
  Server,
} from 'lucide-react';
import { getStoredPlugins, savePluginSettingsApi } from '../utils/pluginsApi';
import { getPluginById } from '../utils/pluginBridge';
import {
  fetchLaravelMpesaStatus,
  getLaravelApiBaseUrl,
  getLaravelMpesaBaseUrl,
  LaravelMpesaStatus,
  testLaravelMpesaCredentials,
} from '../utils/laravelBackend';
import { fetchCloudSystemDoc, saveCloudSystemDoc } from '../lib/firestoreService';

const MPESA_STORAGE_KEY = 'rohal_mpesa_config_v1';

export type GatewayHealthStatus = 'pending' | 'success' | 'failure';

interface MpesaApiModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffToken?: string;
}

export const MpesaApiModal: React.FC<MpesaApiModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'gateway_config' | 'live_test'>('gateway_config');
  const [loading, setLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<any>(null);

  // Visual Health Status Indicator State
  const [healthStatus, setHealthStatus] = useState<GatewayHealthStatus>('pending');
  const [healthMessage, setHealthMessage] = useState<string>('Validating M-Pesa gateway settings...');
  const [lastValidatedAt, setLastValidatedAt] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState<boolean>(false);

  // Laravel .env Status
  const [laravelStatus, setLaravelStatus] = useState<LaravelMpesaStatus | null>(null);

  // Public M-Pesa Display Settings (Daraja secrets live strictly in Laravel .env)
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('production');
  const [shortcode, setShortcode] = useState('4114283');
  const [shortcodeType, setShortcodeType] = useState<'paybill' | 'till'>('paybill');
  const [paybillNumber, setPaybillNumber] = useState('4114283');
  const [tillNumber, setTillNumber] = useState('');
  const [relayEndpointUrl, setRelayEndpointUrl] = useState('');
  const [accountReference, setAccountReference] = useState('ROHALTECH');
  const [transactionDesc, setTransactionDesc] = useState('Rohal Tech Online Purchase');

  // Test STK Push State
  const [testPhone, setTestPhone] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const laravelApiBase = getLaravelApiBaseUrl();
  const laravelMpesaBase = getLaravelMpesaBaseUrl();
  const customRelay = relayEndpointUrl.trim().replace(/\/+$/, '');
  const hasCustomRelay = /^https?:\/\//i.test(customRelay);
  const effectiveRelayBase = hasCustomRelay ? customRelay : laravelMpesaBase;
  const usingLaravelMpesa = Boolean(!hasCustomRelay && laravelMpesaBase);

  const runHealthValidation = async (overrideParams?: {
    paybill?: string;
    till?: string;
    scType?: 'paybill' | 'till';
    relay?: string;
    env?: 'sandbox' | 'production';
    verifyOAuth?: boolean;
  }) => {
    setIsValidating(true);
    setHealthStatus('pending');
    setHealthMessage('Checking M-Pesa Paybill/Till and Laravel .env status...');

    const activeType = overrideParams?.scType ?? shortcodeType;
    const activeNumber =
      activeType === 'till'
        ? (overrideParams?.till ?? tillNumber).trim()
        : (overrideParams?.paybill ?? paybillNumber).trim();
    const activeCustomRelay = (overrideParams?.relay ?? relayEndpointUrl).trim().replace(/\/+$/, '');
    const activeUsingLaravel = Boolean(!/^https?:\/\//i.test(activeCustomRelay) && laravelMpesaBase);
    const envToTest = overrideParams?.env ?? environment;
    const nowTime = new Date().toLocaleTimeString('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    try {
      if (activeUsingLaravel) {
        const statusRes = await fetchLaravelMpesaStatus();
        if (statusRes.ok && statusRes.status) {
          setLaravelStatus(statusRes.status);
          if (overrideParams?.verifyOAuth) {
            const oauth = await testLaravelMpesaCredentials();
            setConnectionResult({
              success: oauth.success,
              message: oauth.message,
              explanation: oauth.details,
            });
            setHealthStatus(oauth.success ? 'success' : 'failure');
            setHealthMessage(oauth.message);
          } else if (statusRes.status.configured) {
            setHealthStatus('success');
            setHealthMessage(
              `Laravel .env Daraja credentials ready (${statusRes.status.environment.toUpperCase()} • ${statusRes.status.shortcodeType.toUpperCase()} ${statusRes.status.shortcode}).`
            );
            setConnectionResult({
              success: true,
              explanation:
                'Click Re-check to test live Safaricom OAuth directly from your Laravel server. Secrets are never sent to the browser.',
            });
          } else {
            const msg = `Missing keys in Laravel .env: ${statusRes.status.missingKeys.join(', ')}`;
            setHealthStatus('failure');
            setHealthMessage(msg);
            setConnectionResult({ success: false, message: msg });
          }
        } else {
          setLaravelStatus(null);
          const msg = statusRes.error || 'Could not reach Laravel /api/v1/mpesa/status.';
          setHealthStatus('failure');
          setHealthMessage(msg);
          setConnectionResult({ success: false, message: msg });
        }
      } else if (/^https?:\/\//i.test(activeCustomRelay)) {
        const res = await fetch(`${activeCustomRelay}/test-credentials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            environment: envToTest,
            shortcode: activeNumber || shortcode || '4114283',
          }),
        });
        const data = await res.json();
        setConnectionResult(data);
        if (data.success) {
          setHealthStatus('success');
          setHealthMessage(
            data.message || 'External HTTPS Daraja Relay verified! Direct STK Push and Paybill QR checkout are active.'
          );
        } else {
          setHealthStatus('failure');
          setHealthMessage(data.message || 'External Daraja Relay rejected the check.');
        }
      } else if (activeNumber) {
        const okMsg = `Paybill / Till QR Checkout operational (${activeType === 'till' ? `Till ${activeNumber}` : `Paybill ${activeNumber}`}).`;
        setHealthStatus('success');
        setHealthMessage(okMsg);
        setConnectionResult({
          success: true,
          message: okMsg,
          explanation:
            'Connect your Laravel backend under Admin Settings -> cPanel Deploy to enable server-side STK Push using Laravel .env variables.',
        });
      } else {
        setHealthStatus('failure');
        const msg = 'Enter a Paybill or Buy Goods Till number to activate M-Pesa checkout.';
        setHealthMessage(msg);
        setConnectionResult({ success: false, message: msg });
      }
      setLastValidatedAt(nowTime);
    } catch (err: any) {
      setHealthStatus('failure');
      const errMsg = err.message || 'Could not reach M-Pesa backend endpoint.';
      setHealthMessage(errMsg);
      setConnectionResult({ success: false, message: errMsg });
      setLastValidatedAt(nowTime);
    } finally {
      setIsValidating(false);
    }
  };

  const fetchConfig = async () => {
    setLoading(true);
    const rawPlugin = getPluginById(getStoredPlugins(), 'plugin-mpesa');
    const pluginCfg = rawPlugin?.settings || {};

    let localData: any = null;
    try {
      const raw = localStorage.getItem(MPESA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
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

    const merged: any = { ...pluginCfg, ...(localData || {}) };
    try {
      const cloudDoc = await fetchCloudSystemDoc('mpesa_config');
      if (cloudDoc) Object.assign(merged, cloudDoc);
    } catch {
      // Offline / Firestore unavailable
    }

    const nextEnv = merged.environment === 'sandbox' ? 'sandbox' : 'production';
    const nextType = merged.shortcodeType === 'till' ? 'till' : 'paybill';
    const nextPaybill = String(merged.paybillNumber || merged.shortcode || '4114283');
    const nextTill = String(merged.tillNumber || '');
    const nextRelay = typeof merged.relayEndpointUrl === 'string' ? merged.relayEndpointUrl : '';

    setEnvironment(nextEnv);
    setShortcodeType(nextType);
    setShortcode(String(merged.shortcode || nextPaybill));
    setPaybillNumber(nextPaybill);
    setTillNumber(nextTill);
    setAccountReference(String(merged.accountReference || merged.accountPrefix || 'ROHALTECH'));
    setRelayEndpointUrl(nextRelay);
    if (merged.transactionDesc) setTransactionDesc(String(merged.transactionDesc));

    setLoading(false);
    await runHealthValidation({
      paybill: nextPaybill,
      till: nextTill,
      scType: nextType,
      relay: nextRelay,
      env: nextEnv,
      verifyOAuth: false,
    });
  };

  useEffect(() => {
    if (isOpen) {
      fetchConfig();
    }
  }, [isOpen]);

  const handleTestDarajaConnection = async () => {
    setTestingConnection(true);
    await runHealthValidation({ verifyOAuth: true });
    setTestingConnection(false);
  };

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError(null);

    try {
      const cleanPaybill = paybillNumber.trim().replace(/[\r\n\t'"]/g, '') || '4114283';
      const cleanTill = tillNumber.trim().replace(/[\r\n\t'"]/g, '');
      const cleanShortcode =
        shortcodeType === 'till' && cleanTill
          ? cleanTill
          : shortcode.trim().replace(/[\r\n\t'"]/g, '') || cleanPaybill;
      const cleanRef = accountReference.trim() || 'ROHALTECH';
      const cleanDesc = transactionDesc.trim() || 'Rohal Tech Online Purchase';
      const cleanRelay = relayEndpointUrl.trim().replace(/\/+$/, '');

      // Never persist Daraja secrets in localStorage or Firestore
      const payload = {
        environment,
        shortcode: cleanShortcode,
        shortcodeType,
        paybillNumber: cleanPaybill,
        tillNumber: cleanTill,
        relayEndpointUrl: cleanRelay,
        enableStkPush: Boolean(cleanRelay || laravelMpesaBase),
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
          enableStkPush: Boolean(cleanRelay || laravelMpesaBase),
        },
        summary
      );

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
      await runHealthValidation();
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save M-Pesa gateway configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestStk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveRelayBase) {
      setTestResult({
        error:
          'No Laravel API or external HTTPS relay connected. Connect your Laravel backend under cPanel Deploy to dispatch server-side STK Push prompts.',
      });
      return;
    }

    setIsSendingTest(true);
    setTestResult(null);

    try {
      const res = await fetch(`${effectiveRelayBase}/stkpush`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: testPhone,
          amount: 10,
          orderNumber: 'ROH-TEST-STK',
          accountReference,
          transactionDesc: 'Test STK',
        }),
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({
        error: err.message || 'Failed to dispatch test STK push.',
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden max-h-[95vh] flex flex-col my-auto border border-gray-100">
        {/* Header */}
        <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between border-b border-emerald-900 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-black shadow-inner">
              M
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-sm font-extrabold text-white">Safaricom M-Pesa Payment Gateway</h2>

                {healthStatus === 'success' && (
                  <span
                    id="mpesa-header-status-success"
                    className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>OPERATIONAL</span>
                  </span>
                )}

                {healthStatus === 'failure' && (
                  <span
                    id="mpesa-header-status-failure"
                    className="text-[10px] font-bold bg-rose-500/25 text-rose-300 border border-rose-400/50 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-xs"
                  >
                    <AlertCircle className="w-3 h-3 text-rose-400" />
                    <span>ACTION REQUIRED</span>
                  </span>
                )}

                {healthStatus === 'pending' && (
                  <span
                    id="mpesa-header-status-pending"
                    className="text-[10px] font-bold bg-amber-500/25 text-amber-300 border border-amber-400/50 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-xs"
                  >
                    <RefreshCw className="w-3 h-3 text-amber-400 animate-spin" />
                    <span>VALIDATING</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-emerald-300">
                Public Paybill / Till QR Display • Daraja Secrets Stored in Laravel .env
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="bg-slate-900 px-5 py-2.5 flex items-center justify-between border-b border-slate-800 text-xs flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('gateway_config')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'gateway_config'
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>Gateway Configuration</span>
            </button>

            <button
              onClick={() => setActiveTab('live_test')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'live_test'
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>STK Push Diagnostics</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-gray-400">Backend:</span>
            <span className="font-mono uppercase font-bold text-emerald-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
              {usingLaravelMpesa ? 'Laravel .env' : hasCustomRelay ? 'Custom Relay' : 'QR Only'}
            </span>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'gateway_config' && (
            <form onSubmit={handleSaveGateway} className="p-4 sm:p-5 space-y-4 text-xs">
              {saveSuccess && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3 rounded-xl flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold">Public M-Pesa QR settings saved &amp; synced to storefront plugin!</span>
                </div>
              )}

              {/* Health Status Panel */}
              <div
                id="mpesa-gateway-health-panel"
                className={`p-3 rounded-xl border transition-all ${
                  healthStatus === 'success'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : healthStatus === 'failure'
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs ${
                        healthStatus === 'success'
                          ? 'bg-emerald-600 text-white'
                          : healthStatus === 'failure'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {healthStatus === 'success' && <CheckCircle2 className="w-4 h-4" />}
                      {healthStatus === 'failure' && <AlertCircle className="w-4 h-4" />}
                      {healthStatus === 'pending' && <RefreshCw className="w-4 h-4 animate-spin" />}
                    </div>

                    <div className="space-y-0.5">
                      <span className="font-extrabold text-xs tracking-tight block">
                        {healthStatus === 'success' && 'Gateway Health: Operational'}
                        {healthStatus === 'failure' && 'Gateway Health: Action Required'}
                        {healthStatus === 'pending' && 'Gateway Health: Validating...'}
                      </span>

                      <p className="text-[11px] leading-tight text-gray-700">{healthMessage}</p>

                      <div className="flex items-center gap-2.5 pt-0.5 text-[10px] font-semibold text-gray-500 flex-wrap">
                        <span>Target: <strong className="uppercase text-slate-800">{laravelStatus?.environment || environment}</strong></span>
                        <span>•</span>
                        <span>Shortcode: <strong className="text-slate-800">{laravelStatus?.shortcode || paybillNumber}</strong></span>
                        <span>•</span>
                        <span>Ref: <strong className="text-slate-800">{accountReference}</strong></span>
                        {lastValidatedAt && (
                          <>
                            <span>•</span>
                            <span>Checked: {lastValidatedAt}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestDarajaConnection}
                    disabled={isValidating || testingConnection}
                    className="px-2.5 py-1 rounded-md font-bold text-[11px] flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer disabled:opacity-50 self-end sm:self-center flex-shrink-0"
                  >
                    <RefreshCw className={`w-3 h-3 ${isValidating ? 'animate-spin' : ''}`} />
                    <span>{isValidating ? 'Checking...' : usingLaravelMpesa ? 'Test OAuth' : 'Re-check'}</span>
                  </button>
                </div>
              </div>

              {/* Shortcode & Paybill Identifiers */}
              <div className="bg-slate-50 border border-gray-200 rounded-xl p-4 space-y-3">
                <span className="font-bold text-slate-900 block uppercase text-[10px] tracking-wider">
                  1. Business Shortcode, Paybill &amp; STK Endpoint
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Type</label>
                    <select
                      value={shortcodeType}
                      onChange={(e) => setShortcodeType(e.target.value as 'paybill' | 'till')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-emerald-600 focus:outline-none bg-white font-semibold"
                    >
                      <option value="paybill">Paybill</option>
                      <option value="till">Buy Goods Till</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Paybill Number</label>
                    <input
                      type="text"
                      value={paybillNumber}
                      onChange={(e) => {
                        const val = e.target.value.trim().replace(/[\r\n\t'"]/g, '');
                        setPaybillNumber(val);
                        if (shortcodeType === 'paybill') setShortcode(val);
                      }}
                      placeholder="4114283"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-emerald-600 focus:outline-none bg-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Till Number (if Till)</label>
                    <input
                      type="text"
                      value={tillNumber}
                      onChange={(e) => {
                        const val = e.target.value.trim().replace(/[\r\n\t'"]/g, '');
                        setTillNumber(val);
                        if (shortcodeType === 'till') setShortcode(val);
                      }}
                      placeholder="Optional"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-emerald-600 focus:outline-none bg-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Account Reference</label>
                    <input
                      type="text"
                      value={accountReference}
                      onChange={(e) => setAccountReference(e.target.value.trim().replace(/[\r\n\t]/g, ''))}
                      placeholder="ROHALTECH"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-emerald-600 focus:outline-none bg-white font-mono font-bold"
                    />
                  </div>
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-emerald-600 focus:outline-none bg-white font-mono text-xs"
                  />
                  <span className="text-[10px] text-gray-500 mt-1 block">
                    {laravelMpesaBase
                      ? `Automatically routed to ${laravelMpesaBase} when left empty.`
                      : 'Connect your Laravel API under cPanel Deploy or leave empty for Paybill QR & SMS receipt checkout.'}
                  </span>
                </div>
              </div>

              {/* Environment Display Toggle */}
              <div className="bg-slate-50 border border-gray-200 rounded-xl p-3.5 space-y-2">
                <span className="font-bold text-slate-900 block uppercase text-[10px] tracking-wider">
                  2. Display Environment (Laravel .env Controls Live API Host)
                </span>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                    <input
                      type="radio"
                      name="environment"
                      value="sandbox"
                      checked={environment === 'sandbox'}
                      onChange={() => setEnvironment('sandbox')}
                      className="text-emerald-600 focus:ring-0"
                    />
                    <span>Sandbox</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                    <input
                      type="radio"
                      name="environment"
                      value="production"
                      checked={environment === 'production'}
                      onChange={() => setEnvironment('production')}
                      className="text-emerald-600 focus:ring-0"
                    />
                    <span className="text-emerald-700">Production (Live)</span>
                  </label>
                </div>
              </div>

              {/* Server-Side Secrets Notice */}
              <div className="bg-slate-950 text-slate-100 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-bold uppercase text-[10px] tracking-wider flex items-center gap-1.5 text-emerald-400">
                    <Lock className="w-3.5 h-3.5" />
                    <span>3. Daraja API Credentials Managed in Laravel .env</span>
                  </span>
                  <a
                    href="https://developer.safaricom.co.ke"
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 hover:text-emerald-300 font-bold text-[11px] flex items-center gap-1"
                  >
                    <span>developer.safaricom.co.ke</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed flex items-start gap-2">
                  <Server className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>
                    For security, Consumer Key, Consumer Secret, and Online Passkey are no longer entered or stored in the browser. Set <span className="font-mono text-emerald-300">MPESA_CONSUMER_KEY</span>, <span className="font-mono text-emerald-300">MPESA_CONSUMER_SECRET</span>, <span className="font-mono text-emerald-300">MPESA_PASSKEY</span>, <span className="font-mono text-emerald-300">MPESA_SHORTCODE</span>, and <span className="font-mono text-emerald-300">MPESA_CALLBACK_URL</span> in your Laravel server <span className="font-mono">.env</span> file.
                  </span>
                </p>
                {!laravelApiBase && (
                  <p className="text-[10px] text-amber-300 pl-6">
                    Laravel API URL is not connected yet. Configure it inside Admin Settings → cPanel Deploy.
                  </p>
                )}
              </div>

              {connectionResult?.explanation && (
                <div className="p-3 rounded-xl border bg-slate-50 border-slate-200 text-[11px] text-slate-700">
                  {connectionResult.explanation}
                </div>
              )}

              {saveError && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-rose-950 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {/* Action Bar */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-slate-900 rounded cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Save className={`w-4 h-4 ${isSaving ? 'animate-spin' : ''}`} />
                  <span>{isSaving ? 'Saving...' : 'Save Public QR Settings'}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'live_test' && (
            <div className="p-4 sm:p-5 space-y-4 text-xs">
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-emerald-950 text-xs flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Gateway Operational Status</span>
                  </span>
                  <button
                    onClick={fetchConfig}
                    className="text-emerald-700 hover:text-emerald-900 flex items-center gap-1 font-semibold text-[11px] cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                    <span className="text-[10px] text-gray-500 block">Environment:</span>
                    <span className="font-bold text-slate-800 uppercase text-[11px]">
                      {laravelStatus?.environment || environment}
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                    <span className="text-[10px] text-gray-500 block">Business Paybill:</span>
                    <span className="font-bold font-mono text-emerald-700 text-[11px]">
                      {laravelStatus?.shortcode || paybillNumber}
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                    <span className="text-[10px] text-gray-500 block">Account Ref:</span>
                    <span className="font-bold font-mono text-slate-800 text-[11px]">{accountReference}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                    <span className="text-[10px] text-gray-500 block">Mode:</span>
                    <span className="font-bold font-mono text-slate-800 text-[11px]">
                      {usingLaravelMpesa ? 'Laravel .env' : hasCustomRelay ? 'Relay + QR' : 'Paybill QR'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-xs">Test Server-Side STK Push Prompt</h3>
                  <p className="text-[11px] text-gray-500">
                    Dispatches via <span className="font-mono">{effectiveRelayBase || 'Laravel API (not connected)'}</span>.
                  </p>
                </div>

                <form onSubmit={handleTestStk} className="flex gap-2">
                  <input
                    type="tel"
                    required
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="07XX XXX XXX"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white font-mono font-bold focus:outline-none focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    disabled={isSendingTest}
                    className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isSendingTest ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Smartphone className="w-3.5 h-3.5" />
                    )}
                    <span>Send STK Push (KSh 10)</span>
                  </button>
                </form>

                {testResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs ${
                      testResult.success
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {testResult.success ? (
                      <div className="space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>STK Push Dispatched Successfully!</span>
                        </div>
                        <p className="text-[11px] text-emerald-800">{testResult.customerMessage}</p>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 font-bold">
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        <span>{testResult.error || 'Failed to dispatch STK Push'}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
