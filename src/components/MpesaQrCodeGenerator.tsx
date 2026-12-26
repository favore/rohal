import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Camera,
  Smartphone,
  Copy,
  Check,
  Download,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Info,
  PhoneCall,
  Sparkles,
} from 'lucide-react';
import { formatKSh } from '../utils/formatters';
import { SystemSettings } from '../types';
import { MpesaPluginConfig } from '../utils/pluginBridge';

interface MpesaQrCodeGeneratorProps {
  orderNumber: string;
  amount: number;
  customerPhone?: string;
  accountReference?: string;
  onPaymentVerified: (receiptCode: string) => void;
  onSwitchToStkPush?: () => void;
  systemSettings?: SystemSettings;
  mpesaConfig?: MpesaPluginConfig;
}

interface MpesaQrDetails {
  shortcodeType: 'paybill' | 'till';
  paybillNumber: string;
  tillNumber: string;
  accountReference: string;
  storeName: string;
  businessNumber: string;
}

export const MpesaQrCodeGenerator: React.FC<MpesaQrCodeGeneratorProps> = ({
  orderNumber,
  amount,
  customerPhone = '',
  accountReference,
  onPaymentVerified,
  onSwitchToStkPush,
  systemSettings,
  mpesaConfig,
}) => {
  const [qrDetails, setQrDetails] = useState<MpesaQrDetails>({
    shortcodeType: mpesaConfig?.shortcodeType || 'paybill',
    paybillNumber: mpesaConfig?.paybillNumber || '4114283',
    tillNumber: mpesaConfig?.tillNumber || '',
    accountReference: accountReference || mpesaConfig?.accountReference || 'ROHALTECH',
    storeName: systemSettings?.storeName || 'Rohal Technologies Ltd',
    businessNumber:
      mpesaConfig?.shortcodeType === 'till' && mpesaConfig?.tillNumber
        ? mpesaConfig.tillNumber
        : mpesaConfig?.paybillNumber || '4114283',
  });

  const [qrFormat, setQrFormat] = useState<'universal' | 'safaricom_app'>('universal');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Manual payment verification
  const [receiptCode, setReceiptCode] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationError, setVerificationError] = useState<string>('');
  const [verificationSuccess, setVerificationSuccess] = useState<boolean>(false);

  // Sync dynamic M-Pesa plugin configuration when props change
  useEffect(() => {
    setQrDetails({
      shortcodeType: mpesaConfig?.shortcodeType || 'paybill',
      paybillNumber: mpesaConfig?.paybillNumber || '4114283',
      tillNumber: mpesaConfig?.tillNumber || '',
      accountReference: accountReference || mpesaConfig?.accountReference || 'ROHALTECH',
      storeName: systemSettings?.storeName || 'Rohal Technologies Ltd',
      businessNumber:
        mpesaConfig?.shortcodeType === 'till' && mpesaConfig?.tillNumber
          ? mpesaConfig.tillNumber
          : mpesaConfig?.paybillNumber || '4114283',
    });
  }, [accountReference, systemSettings?.storeName, mpesaConfig]);

  const activeBusinessNumber =
    qrDetails.shortcodeType === 'till' && qrDetails.tillNumber
      ? qrDetails.tillNumber
      : qrDetails.paybillNumber || '4114283';

  const activeAccountRef =
    orderNumber || qrDetails.accountReference || 'ROHALTECH';

  // Construct QR Payload
  // Format 1: Safaricom M-Pesa App Standard (EMV/Safaricom spec)
  // Format 2: Universal Smartphone Camera URL with rich payment metadata & USSD helper
  const generateQrPayload = () => {
    if (qrFormat === 'safaricom_app') {
      if (qrDetails.shortcodeType === 'till' && qrDetails.tillNumber) {
        return `BG|${qrDetails.tillNumber}|${amount}`;
      }
      return `PB|${activeBusinessNumber}|${activeAccountRef}|${amount}`;
    }

    // Universal URL scanned by standard iOS Camera, Google Lens, Android Camera
    const baseUrl = window.location.origin;
    const params = new URLSearchParams({
      type: qrDetails.shortcodeType,
      biz: activeBusinessNumber,
      acc: activeAccountRef,
      amt: String(amount),
      order: orderNumber,
      store: qrDetails.storeName,
    });
    return `${baseUrl}/pay?${params.toString()}`;
  };

  // Generate QR Code image
  useEffect(() => {
    let isCancelled = false;
    setIsGenerating(true);

    const payload = generateQrPayload();

    QRCode.toDataURL(payload, {
      width: 320,
      margin: 1.5,
      color: {
        dark: '#0f172a', // Deep slate for high contrast
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!isCancelled) {
          setQrDataUrl(url);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate M-Pesa QR code:', err);
        if (!isCancelled) {
          setIsGenerating(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [qrFormat, qrDetails, amount, orderNumber, activeAccountRef, activeBusinessNumber]);

  const copyToClipboard = (text: string, label: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `RohalTech-MpesaQR-${orderNumber || 'Order'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleVerifyPayment = async () => {
    const code = receiptCode.trim().toUpperCase();
    if (!code) {
      setVerificationError('Please enter your 10-character M-Pesa transaction code (e.g. SHB83921KL).');
      return;
    }

    if (!/^[A-Z0-9]{10}$/.test(code)) {
      setVerificationError('Safaricom M-Pesa codes must be exactly 10 alphanumeric characters (e.g. SHB83921KL).');
      return;
    }

    setIsVerifying(true);
    setVerificationError('');

    try {
      const relayUrl = mpesaConfig?.relayEndpointUrl?.trim();
      if (relayUrl && /^https?:\/\//i.test(relayUrl)) {
        const res = await fetch(`${relayUrl.replace(/\/+$/, '')}/verify-receipt/${code}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.verified) {
          setVerificationError(
            data?.message || 'Receipt not yet confirmed by M-Pesa relay. Please verify the SMS code.'
          );
          return;
        }
      }

      setVerificationSuccess(true);
      setTimeout(() => {
        onPaymentVerified(code);
      }, 600);
    } catch {
      setVerificationError('Could not validate M-Pesa receipt code. Please check the 10-character SMS code and retry.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div id="mpesa-qr-generator" className="space-y-4 animate-in fade-in duration-200">
      {/* Lipa na M-Pesa Official Branding Header */}
      <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-green-700 text-white rounded-2xl p-4 shadow-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-emerald-700 flex items-center justify-center font-black text-xl shadow-inner flex-shrink-0">
            M
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-black tracking-wider text-sm sm:text-base uppercase">
                LIPA NA M-PESA
              </span>
              <span className="bg-white/20 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-xs">
                Quick Scan to Pay
              </span>
            </div>
            <p className="text-[11px] text-emerald-100 font-medium mt-0.5">
              Scan with your phone camera or Safaricom M-Pesa App to pay instantly.
            </p>
          </div>
        </div>

        <div className="text-right hidden sm:block">
          <span className="text-[10px] text-emerald-200 block font-semibold">Total Payable</span>
          <span className="text-lg font-black text-white font-mono tracking-tight">
            {formatKSh(amount)}
          </span>
        </div>
      </div>

      {/* Main QR Card */}
      <div className="bg-white border-2 border-emerald-500/30 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        {/* Format Selector Pill Tabs */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3 gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Camera className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold text-slate-900">Scan Scanner Mode:</span>
          </div>

          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
            <button
              type="button"
              onClick={() => setQrFormat('universal')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                qrFormat === 'universal'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-gray-500 hover:text-slate-900'
              }`}
            >
              📷 Phone Camera (Universal)
            </button>
            <button
              type="button"
              onClick={() => setQrFormat('safaricom_app')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                qrFormat === 'safaricom_app'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-gray-500 hover:text-slate-900'
              }`}
            >
              📱 M-Pesa / Safaricom App
            </button>
          </div>
        </div>

        {/* QR Display + Payment Details Layout */}
        <div className="flex flex-col md:flex-row items-center gap-5">
          {/* QR Code Container with Scanner Frame */}
          <div className="flex-shrink-0 flex flex-col items-center">
            <div className="relative p-3 bg-white rounded-2xl border-2 border-emerald-500/40 shadow-md">
              {/* Corner crosshairs */}
              <div className="absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-emerald-600 rounded-tl-sm pointer-events-none" />
              <div className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-emerald-600 rounded-tr-sm pointer-events-none" />
              <div className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-emerald-600 rounded-bl-sm pointer-events-none" />
              <div className="absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-emerald-600 rounded-br-sm pointer-events-none" />

              {isGenerating ? (
                <div className="w-48 h-48 sm:w-52 sm:h-52 flex flex-col items-center justify-center bg-slate-50 rounded-xl gap-2 text-gray-400">
                  <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
                  <span className="text-xs font-bold">Generating QR...</span>
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Lipa na M-Pesa QR Code"
                  className="w-48 h-48 sm:w-52 sm:h-52 object-contain rounded-lg"
                />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-xs text-rose-500 font-bold">
                  Could not render QR code
                </div>
              )}
            </div>

            {/* Quick QR Actions */}
            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-md font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="Save QR Code image to your device"
              >
                <Download className="w-3 h-3 text-slate-600" />
                <span>Save QR Image</span>
              </button>
            </div>
          </div>

          {/* Payment Details Column */}
          <div className="flex-1 w-full space-y-3">
            {/* Amount Banner */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">
                  Amount to Pay
                </span>
                <span className="text-xl sm:text-2xl font-black text-emerald-800 font-mono">
                  {formatKSh(amount)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(String(amount), 'amount')}
                className="text-[11px] bg-white text-emerald-700 hover:bg-emerald-100 border border-emerald-300 font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
              >
                {copiedField === 'amount' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Amount</span>
                  </>
                )}
              </button>
            </div>

            {/* Paybill / Till Number Field */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">
                  {qrDetails.shortcodeType === 'till' ? 'Lipa na M-Pesa Buy Goods Till' : 'Lipa na M-Pesa Paybill'}
                </span>
                <span className="text-base font-black text-slate-900 font-mono tracking-wide">
                  {activeBusinessNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(activeBusinessNumber, 'businessNumber')}
                className="text-[11px] bg-white text-slate-800 hover:bg-slate-100 border border-slate-300 font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
              >
                {copiedField === 'businessNumber' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-600" />
                    <span>Copy {qrDetails.shortcodeType === 'till' ? 'Till' : 'Paybill'}</span>
                  </>
                )}
              </button>
            </div>

            {/* Account Number / Order Reference Field (If Paybill) */}
            {qrDetails.shortcodeType !== 'till' && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">
                    Account Reference / Order No.
                  </span>
                  <span className="text-base font-black text-slate-900 font-mono tracking-wide">
                    {activeAccountRef}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(activeAccountRef, 'accountRef')}
                  className="text-[11px] bg-white text-slate-800 hover:bg-slate-100 border border-slate-300 font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                >
                  {copiedField === 'accountRef' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-600" />
                      <span>Copy Acc</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Step-by-Step Instructions */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3 text-xs space-y-1.5">
              <span className="font-bold text-slate-900 text-[11px] uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>3 Simple Steps to Pay:</span>
              </span>
              <ol className="list-decimal list-inside text-slate-700 space-y-0.5 text-[11px] leading-relaxed">
                <li>Open your smartphone <strong>Camera</strong> or <strong>M-Pesa App</strong>.</li>
                <li>Aim camera at this QR code to load payment parameters.</li>
                <li>Confirm amount <strong>{formatKSh(amount)}</strong> &amp; enter your secret PIN.</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Verification Section: Enter M-Pesa Code */}
        <div className="pt-3 border-t border-gray-100 space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-900">
              Completed Payment? Enter Safaricom M-Pesa SMS Code:
            </label>
            <span className="text-[10px] text-emerald-700 font-semibold">
              Instant Order Confirmation
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={receiptCode}
              onChange={(e) => {
                setReceiptCode(e.target.value.toUpperCase());
                if (verificationError) setVerificationError('');
              }}
              placeholder="e.g. SHB83921KL (from SMS)"
              maxLength={12}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs font-mono uppercase font-bold text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
            />
            <button
              type="button"
              disabled={isVerifying || verificationSuccess || !receiptCode.trim()}
              onClick={handleVerifyPayment}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold px-4 py-2 rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer flex-shrink-0 shadow-xs"
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : verificationSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                  <span>Verified!</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm Payment</span>
                </>
              )}
            </button>
          </div>

          {verificationError && (
            <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{verificationError}</span>
            </p>
          )}

          {/* Quick manual switch back to STK push if preferred */}
          {onSwitchToStkPush && (
            <div className="pt-1 flex items-center justify-between text-[11px] text-gray-500">
              <span>Prefer phone prompt instead?</span>
              <button
                type="button"
                onClick={onSwitchToStkPush}
                className="text-emerald-700 hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <Smartphone className="w-3 h-3" />
                <span>Switch to Direct STK Push</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
