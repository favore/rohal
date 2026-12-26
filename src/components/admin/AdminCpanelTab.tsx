import React, { useState } from 'react';
import {
  FolderArchive,
  CheckCircle2,
  Terminal,
  Copy,
  Globe,
  ShieldCheck,
  FileCode2,
  Database,
  Smartphone,
  Server,
  AlertCircle,
} from 'lucide-react';
import {
  getLaravelApiBaseUrl,
  setLaravelApiBaseUrl,
  testLaravelHealth,
} from '../../utils/laravelBackend';

const HTACCESS_SNIPPET = `Options -MultiViews
RewriteEngine On
RewriteBase /

# Serve existing static assets directly
RewriteCond %{REQUEST_FILENAME} -f [OR]
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule ^ - [L]

# Route all application paths to static index.html
RewriteRule ^ index.html [QSA,L]

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType application/javascript "access plus 1 month"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType image/jpeg "access plus 6 months"
  ExpiresByType image/png "access plus 6 months"
  ExpiresByType image/webp "access plus 6 months"
</IfModule>`;

export const AdminCpanelTab: React.FC = () => {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [laravelUrlInput, setLaravelUrlInput] = useState<string>(() => getLaravelApiBaseUrl());
  const [activeLaravelUrl, setActiveLaravelUrl] = useState<string>(() => getLaravelApiBaseUrl());
  const [testingLaravel, setTestingLaravel] = useState(false);
  const [laravelStatus, setLaravelStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const handleTestAndSaveLaravel = async () => {
    const trimmed = laravelUrlInput.trim();
    if (!trimmed) {
      setLaravelApiBaseUrl('');
      setActiveLaravelUrl('');
      setLaravelStatus({
        type: 'success',
        message: 'Disconnected Laravel API URL. Using standalone Firestore + browser mode.',
      });
      return;
    }

    if (!/^https?:\/\//i.test(trimmed)) {
      setLaravelStatus({
        type: 'error',
        message: 'Enter a valid http:// or https:// URL (e.g., https://api.rohal.co.ke).',
      });
      return;
    }

    setTestingLaravel(true);
    setLaravelStatus(null);
    const result = await testLaravelHealth(trimmed);
    setTestingLaravel(false);

    if (result.ok) {
      const saved = setLaravelApiBaseUrl(trimmed);
      setActiveLaravelUrl(saved);
      setLaravelStatus({
        type: 'success',
        message: `Connected to ${result.service || 'Laravel API'} (${result.version || 'v1'}). Staff login and writes now connect to this server.`,
      });
    } else {
      setLaravelStatus({
        type: 'error',
        message: result.error || 'Could not reach Laravel /api/v1/health endpoint.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-md border border-indigo-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-orange-600 flex items-center justify-center font-black text-white text-xl shadow-inner shrink-0">
            cP
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                Static cPanel public_html Deployment Hub
              </h3>
              <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>API-Free Static Architecture</span>
              </span>
            </div>
            <p className="text-xs text-indigo-200/90 mt-1 max-w-2xl leading-relaxed">
              Rohal Online compiles to pure HTML, CSS, and JavaScript for direct upload into standard cPanel <code className="bg-white/10 px-1 py-0.5 rounded">public_html</code> hosting without Node.js or backend processes. Cloud Firestore + browser persistence power products, orders, plugins, reviews, and staff accounts.
            </p>
          </div>
        </div>
      </div>

      {/* Build & Package Output Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-blue-50 via-white to-slate-50 rounded-2xl border-2 border-[#0052cc] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#0052cc] text-white flex items-center justify-center shrink-0">
                <FolderArchive className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-sm font-black text-slate-900">cpanel_public_html.zip</h5>
                <span className="text-[11px] font-mono text-[#0052cc] font-bold">
                  Primary cPanel File Manager Package
                </span>
              </div>
            </div>
            <span className="bg-[#0052cc] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase">
              Recommended
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Contains compiled <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">index.html</code>, bundled <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">assets/</code>, store logo, <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">.htaccess</code> SPA rewrite + gzip/cache headers, and offline install manual.
          </p>

          <div className="bg-slate-900 text-slate-100 p-2.5 rounded-xl font-mono text-[11px] flex items-center justify-between">
            <span>npm run cpanel:build</span>
            <button
              type="button"
              onClick={() => handleCopy('npm run cpanel:build', 'cmd_build')}
              className="text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              {copiedText === 'cmd_build' ? (
                <span className="text-emerald-400 font-sans text-[10px] font-bold">Copied!</span>
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h5 className="text-sm font-black text-slate-900">cpanel_public_html.tar.gz</h5>
              <span className="text-[11px] font-mono text-slate-600 font-bold">
                Linux Archive for cPanel Terminal / SSH
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Identical static bundle compressed as a standard <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">.tar.gz</code> archive for automated FTP scripts or cPanel Terminal extraction inside <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">public_html</code>.
          </p>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-lg text-emerald-900 flex items-center gap-1.5 font-semibold">
              <Database className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Firestore Cloud Sync</span>
            </div>
            <div className="bg-sky-50 border border-sky-200 p-2 rounded-lg text-sky-900 flex items-center gap-1.5 font-semibold">
              <Smartphone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Paybill 4114283 QR + Relay</span>
            </div>
          </div>
        </div>
      </div>

      {/* Authorized Super Admin Accounts Card */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h4 className="text-xs font-black uppercase tracking-wider text-white">
              Authorized Store Super Administrators
            </h4>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-400/30">
            Web Crypto Salted SHA-256
          </span>
        </div>

        <p className="text-xs text-gray-300 leading-relaxed">
          Staff sign-in runs independently in the browser using salted SHA-256 verification and Cloud Firestore synchronization without requiring any server API routes.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Primary Super Admin</span>
              <code className="text-xs font-mono font-bold text-amber-300">info@rohal.co.ke</code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('info@rohal.co.ke', 'email_info')}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              title="Copy Email"
            >
              {copiedText === 'email_info' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Owner Admin Account</span>
              <code className="text-xs font-mono font-bold text-amber-300">technologiesrohal@gmail.com</code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('technologiesrohal@gmail.com', 'email_gmail')}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              title="Copy Email"
            >
              {copiedText === 'email_gmail' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Laravel + AdminLTE v3 Backend Connector */}
      <div className="bg-white rounded-2xl border-2 border-rose-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-black text-slate-900">
                  Laravel + AdminLTE v3 Backend Connector
                </h4>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    activeLaravelUrl
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {activeLaravelUrl ? 'Connected' : 'Not Connected'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Connect this storefront to your deployed Laravel backend powered by{' '}
                <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">jeroennoten/laravel-adminlte</code>{' '}
                (packaged in <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">laravel_adminlte_backend.zip</code>).
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={laravelUrlInput}
            onChange={(e) => setLaravelUrlInput(e.target.value)}
            placeholder="https://api.rohal.co.ke"
            className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
          />
          <button
            type="button"
            onClick={handleTestAndSaveLaravel}
            disabled={testingLaravel}
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            {testingLaravel ? 'Testing /health...' : laravelUrlInput.trim() ? 'Test & Connect Laravel' : 'Disconnect'}
          </button>
        </div>

        {laravelStatus && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
              laravelStatus.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {laravelStatus.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{laravelStatus.message}</span>
          </div>
        )}

        <div className="bg-slate-900 text-slate-200 rounded-xl p-3 font-mono text-[11px] overflow-x-auto leading-relaxed">
          <div>GET  /api/v1/health   • POST /api/v1/auth/login • POST /api/v1/auth/logout</div>
          <div>GET/POST/DELETE /api/v1/products • GET/POST /api/v1/settings</div>
          <div>GET/POST/PUT /api/v1/orders • GET /api/v1/orders/track?q=</div>
          <div>GET/POST/PATCH/DELETE /api/v1/reviews &amp; /api/v1/plugins &amp; /api/v1/inquiries</div>
          <div>GET /api/v1/mpesa/status • POST /mpesa/stkpush • GET /mpesa/query/:id</div>
          <div>GET /api/v1/mpesa/verify-receipt/:code • POST /mpesa/test-credentials • POST /mpesa/callback</div>
        </div>
      </div>

      {/* Step-by-Step public_html Walkthrough */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="border-b border-gray-100 pb-3">
          <h4 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#0052cc]" />
            <span>Step-by-Step cPanel public_html Upload Instructions</span>
          </h4>
          <p className="text-xs text-gray-500 mt-0.5">
            Works on Truehost, HostPinnacle, Sasahost, Namecheap, Bluehost, and any Apache/LiteSpeed shared hosting account.
          </p>
        </div>

        <div className="space-y-4">
          <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#0052cc] text-white flex items-center justify-center font-black text-xs">
                1
              </span>
              <h5 className="font-bold text-slate-900 text-xs sm:text-sm">
                Upload cpanel_public_html.zip inside public_html
              </h5>
            </div>
            <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1.5 ml-8 leading-relaxed">
              <li>Log in to cPanel and open <strong>File Manager</strong>.</li>
              <li>Open the <code className="bg-white px-1.5 py-0.5 rounded border border-gray-200 font-bold text-slate-800">public_html</code> folder (or your addon domain folder).</li>
              <li>Click <strong>Upload</strong> and select <strong>cpanel_public_html.zip</strong> from your project root.</li>
              <li>Right-click the archive and choose <strong>Extract</strong> into <code className="bg-white px-1.5 py-0.5 rounded border border-gray-200 font-bold text-slate-800">/public_html</code>.</li>
            </ol>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/50">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black text-xs">
                  2
                </span>
                <h5 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4 text-emerald-600" />
                  <span>Included Apache .htaccess Rewrite Rules</span>
                </h5>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(HTACCESS_SNIPPET, 'htaccess')}
                className="text-xs font-bold text-[#0052cc] hover:text-[#0747a6] flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedText === 'htaccess' ? 'Copied .htaccess!' : 'Copy .htaccess'}</span>
              </button>
            </div>
            <pre className="ml-8 bg-slate-900 text-slate-100 p-3 rounded-xl font-mono text-[11px] overflow-x-auto leading-relaxed">
              {HTACCESS_SNIPPET}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
