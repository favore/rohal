import React, { useState, useEffect, useRef } from 'react';
import {
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  Database,
  ShieldCheck,
  Check,
} from 'lucide-react';
import {
  getLocalStorageStats,
  verifyStorageWritable,
  notifyStorageSynced,
  StorageStats,
} from '../utils/storageStatus';

export interface DataStorageStatusProps {
  variant?: 'footer' | 'admin' | 'badge';
  className?: string;
}

export const DataStorageStatus: React.FC<DataStorageStatusProps> = ({
  variant = 'footer',
  className = '',
}) => {
  const [stats, setStats] = useState<StorageStats>(() => getLocalStorageStats());
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);
  const [lastSyncText, setLastSyncText] = useState('Just now');

  const containerRef = useRef<HTMLDivElement>(null);

  const refreshStats = () => {
    const updated = getLocalStorageStats();
    setStats(updated);
  };

  // Listen to custom sync events dispatched when state changes
  useEffect(() => {
    const handleSyncEvent = () => {
      refreshStats();
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('rohal_')) {
        refreshStats();
      }
    };

    window.addEventListener('rohal:storage-synced', handleSyncEvent);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener('rohal:storage-synced', handleSyncEvent);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  // Update relative timestamp every 10 seconds
  useEffect(() => {
    const updateTime = () => {
      if (!stats.lastSyncedAt) return;
      const diffSec = Math.floor((Date.now() - stats.lastSyncedAt.getTime()) / 1000);
      if (diffSec < 5) {
        setLastSyncText('Just now');
      } else if (diffSec < 60) {
        setLastSyncText(`${diffSec}s ago`);
      } else if (diffSec < 3600) {
        const mins = Math.floor(diffSec / 60);
        setLastSyncText(`${mins}m ago`);
      } else {
        setLastSyncText(stats.lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, [stats.lastSyncedAt]);

  // Click outside to close popover
  useEffect(() => {
    if (!isPopoverOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isPopoverOpen]);

  // Manual verify handler
  const handleVerifySync = () => {
    setIsVerifying(true);
    setTimeout(() => {
      const isOk = verifyStorageWritable();
      if (isOk) {
        notifyStorageSynced('manual_verify');
        setVerifySuccess(true);
        setTimeout(() => setVerifySuccess(false), 2400);
      }
      setIsVerifying(false);
    }, 450);
  };

  const formattedKb = (stats.totalBytes / 1024).toFixed(1);

  // Variant: Admin Bar compact button
  if (variant === 'admin') {
    return (
      <div ref={containerRef} className={`relative inline-block ${className}`}>
        <button
          type="button"
          onClick={() => setIsPopoverOpen(!isPopoverOpen)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors border ${
            stats.isWritable
              ? 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-slate-700/80 hover:border-emerald-500/50'
              : 'bg-rose-950/70 hover:bg-rose-900 text-rose-200 border-rose-800'
          }`}
          title="Click to view Browser Local Storage sync status"
          aria-expanded={isPopoverOpen}
        >
          <span className="relative flex h-2 w-2">
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                stats.isWritable ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </span>
          <HardDrive className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline text-[11px] font-semibold">Local Storage</span>
          <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Synced</span>
        </button>

        {isPopoverOpen && (
          <StoragePopover
            stats={stats}
            formattedKb={formattedKb}
            lastSyncText={lastSyncText}
            isVerifying={isVerifying}
            verifySuccess={verifySuccess}
            onVerify={handleVerifySync}
            onClose={() => setIsPopoverOpen(false)}
            alignment="right"
          />
        )}
      </div>
    );
  }

  // Variant: Footer (default, clean, informative)
  return (
    <div ref={containerRef} className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => setIsPopoverOpen(!isPopoverOpen)}
        className="group flex items-center gap-2 text-[11px] text-gray-400 hover:text-emerald-400 transition-colors cursor-pointer py-1 px-1.5 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
        title="Browser Local Storage is active and syncing in real-time. Click for details."
        aria-expanded={isPopoverOpen}
      >
        <span className="relative flex h-2 w-2">
          <span
            className={`relative inline-flex rounded-full h-2 w-2 transition-all ${
              stats.isWritable ? 'bg-emerald-500 group-hover:scale-125' : 'bg-rose-500'
            }`}
          />
        </span>
        <span className="flex items-center gap-1">
          <HardDrive className="w-3 h-3 text-emerald-500/80 group-hover:text-emerald-400 transition-colors" />
          <span className="font-medium text-gray-300 group-hover:text-white">Local Storage:</span>
          <span className="text-emerald-400 font-semibold">Synced</span>
          <span className="text-gray-500 text-[10px]">({lastSyncText})</span>
        </span>
      </button>

      {isPopoverOpen && (
        <StoragePopover
          stats={stats}
          formattedKb={formattedKb}
          lastSyncText={lastSyncText}
          isVerifying={isVerifying}
          verifySuccess={verifySuccess}
          onVerify={handleVerifySync}
          onClose={() => setIsPopoverOpen(false)}
          alignment="bottom-left"
        />
      )}
    </div>
  );
};

interface StoragePopoverProps {
  stats: StorageStats;
  formattedKb: string;
  lastSyncText: string;
  isVerifying: boolean;
  verifySuccess: boolean;
  onVerify: () => void;
  onClose: () => void;
  alignment: 'right' | 'bottom-left';
}

const StoragePopover: React.FC<StoragePopoverProps> = ({
  stats,
  formattedKb,
  lastSyncText,
  isVerifying,
  verifySuccess,
  onVerify,
  onClose,
  alignment,
}) => {
  return (
    <div
      className={`absolute z-50 w-80 sm:w-88 rounded-xl bg-slate-900 border border-slate-700/80 shadow-2xl p-4 text-slate-200 animate-in fade-in zoom-in-95 duration-150 ${
        alignment === 'right'
          ? 'right-0 top-full mt-2'
          : 'bottom-full left-0 sm:left-auto sm:right-0 mb-2'
      }`}
    >
      {/* Popover Header */}
      <div className="flex items-start justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white tracking-tight">Data Storage Status</h4>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-400">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span className="font-semibold">Browser Local Storage Synced</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Sync Status Banner */}
      <div className="mt-3 p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Persistence Target:</span>
          <span className="font-semibold text-white flex items-center gap-1">
            <HardDrive className="w-3 h-3 text-emerald-400" />
            <span>Browser localStorage</span>
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Sync Status:</span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Active &amp; Healthy</span>
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Last Synced:</span>
          <span className="font-mono text-slate-300 text-[10px]">{lastSyncText}</span>
        </div>
        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/80">
          <span className="text-slate-400">Storage Footprint:</span>
          <span className="text-slate-300 font-mono text-[10px]">
            ~{formattedKb} KB ({stats.totalKeys} keys)
          </span>
        </div>
      </div>

      {/* Collections Breakdown */}
      <div className="mt-3">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
          Synchronized Collections
        </p>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          {stats.details.map((item) => (
            <div
              key={item.key}
              className="p-2 rounded bg-slate-800/60 border border-slate-700/60 flex items-center justify-between"
            >
              <div className="min-w-0 pr-1">
                <p className="text-slate-300 font-medium truncate text-[11px]">{item.label}</p>
                <p className="text-[10px] text-slate-500 font-mono truncate">{item.count}</p>
              </div>
              <span className="text-emerald-400 flex-shrink-0" title="Synchronized">
                <Check className="w-3 h-3" />
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-3.5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onVerify}
          disabled={isVerifying}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            verifySuccess
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 hover:border-emerald-500/50'
          }`}
        >
          {isVerifying ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
              <span>Verifying Write...</span>
            </>
          ) : verifySuccess ? (
            <>
              <Check className="w-3.5 h-3.5 text-white" />
              <span>Verified Synced!</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
              <span>Verify &amp; Test Sync</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onClose}
          className="py-1.5 px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};
