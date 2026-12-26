import React, { useState, useEffect, useRef } from 'react';
import {
  MessageCircle,
  Phone,
  Send,
  X,
  Sparkles,
  Check,
  Copy,
  ExternalLink,
  ChevronDown,
  Headphones,
  ShoppingBag,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { SystemSettings, Product } from '../types';
import { formatKSh } from '../utils/formatters';
import { WhatsAppPluginConfig } from '../utils/pluginBridge';

interface FloatingWhatsAppSupportProps {
  systemSettings: SystemSettings;
  products?: Product[];
  selectedProduct?: Product | null;
  whatsappConfig?: WhatsAppPluginConfig;
}

// Helper: Normalize Kenyan or international phone number for WhatsApp wa.me link
export function formatPhoneForWhatsApp(phone: string): string {
  if (!phone) return '254735576324';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '254' + cleaned.substring(1);
  } else if (cleaned.startsWith('7') || cleaned.startsWith('1')) {
    cleaned = '254' + cleaned;
  }
  return cleaned;
}

export const FloatingWhatsAppSupport: React.FC<FloatingWhatsAppSupportProps> = ({
  systemSettings,
  products = [],
  selectedProduct,
  whatsappConfig,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activePhoneIndex, setActivePhoneIndex] = useState<0 | 1 | 2>(0);
  const [inquiryType, setInquiryType] = useState<'product' | 'general' | 'pos' | 'delivery'>('product');
  const [customMessage, setCustomMessage] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Sync selected product if provided
  useEffect(() => {
    if (selectedProduct) {
      setSelectedProductId(selectedProduct.id);
      setInquiryType('product');
    }
  }, [selectedProduct]);

  if (whatsappConfig && whatsappConfig.enabled === false) {
    return null;
  }

  // Resolve phone numbers configured in WhatsApp plugin + systemSettings
  const phone1 =
    whatsappConfig?.phoneNumber ||
    systemSettings?.whatsappNumber ||
    systemSettings?.phone1 ||
    '+254 735 576 324';
  const phone2 = systemSettings?.phone2 || '+254 791 972 139';
  const phone3 = systemSettings?.phone3 || '+256 744 067 141';
  const workingHours = systemSettings?.workingHours || 'Mon - Sat: 8:00 AM - 6:30 PM';
  const storeName = systemSettings?.storeName || 'Rohal Technologies';

  const currentPhone = activePhoneIndex === 0 ? phone1 : activePhoneIndex === 1 ? phone2 : phone3;
  const currentPhoneLabel =
    activePhoneIndex === 0
      ? 'Primary Line (0735 576 324)'
      : activePhoneIndex === 1
      ? 'Support Line (0791 972 139)'
      : 'Uganda Hotline (+256 744 067 141)';
  const currentPhoneClean = formatPhoneForWhatsApp(currentPhone);

  // Find the product being inquired about
  const activeInquiryProduct =
    products.find((p) => p.id === selectedProductId) ||
    selectedProduct ||
    (products.length > 0 ? products[0] : null);

  // Generate dynamic pre-filled text
  const getGeneratedMessage = (): string => {
    if (customMessage.trim()) {
      if (inquiryType === 'product' && activeInquiryProduct) {
        return `Hello ${storeName}, regarding ${activeInquiryProduct.name} (Price: ${formatKSh(activeInquiryProduct.price)}):\n\n${customMessage.trim()}`;
      }
      return `Hello ${storeName},\n\n${customMessage.trim()}`;
    }

    switch (inquiryType) {
      case 'product':
        if (activeInquiryProduct) {
          return `Hello ${storeName}, I am inquiring about "${activeInquiryProduct.name}" listed at ${formatKSh(activeInquiryProduct.price)} on your online store.\n\nIs this item currently in stock, and what are the delivery options and warranty details?`;
        }
        return `Hello ${storeName}, I am interested in ordering products from your online catalog. Please confirm stock availability and delivery options.`;

      case 'pos':
        return `Hello ${storeName}, I am looking for a POS System and retail hardware (thermal receipt printer, barcode scanner, cash drawer) for my business in Kenya. Could you provide recommendations and pricing?`;

      case 'delivery':
        return `Hello ${storeName}, I would like to inquire about delivery fees, pickup station locations, and order processing times for delivery to my county.`;

      case 'general':
      default:
        return (
          whatsappConfig?.autoGreeting ||
          systemSettings?.whatsappDefaultMessage ||
          `Hello ${storeName}, I am browsing your online tech store and have an inquiry. Could you please assist me?`
        );
    }
  };

  const finalMessage = getGeneratedMessage();
  const whatsappUrl = `https://wa.me/${currentPhoneClean}?text=${encodeURIComponent(finalMessage)}`;

  // Copy message text to clipboard
  const handleCopyMessage = () => {
    navigator.clipboard.writeText(finalMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="fixed bottom-6 right-6 z-40" ref={popoverRef}>
      {/* WhatsApp Support Popover Panel */}
      {isOpen && (
        <div
          id="whatsapp-support-popover"
          className="absolute bottom-16 right-0 w-[92vw] sm:w-[380px] bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-200 text-slate-800"
          style={{ maxHeight: '85vh' }}
        >
          {/* Header with WhatsApp Dark Green Theme */}
          <div className="bg-[#075E54] text-white p-4 relative">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-md">
                    <MessageCircle className="w-5 h-5 fill-white" />
                  </div>
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#075E54] rounded-full" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm leading-tight text-white flex items-center gap-1.5">
                    <span>{storeName}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 inline" />
                  </h3>
                  <p className="text-[11px] text-emerald-100 flex items-center gap-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Live Support • Online Now</span>
                  </p>
                </div>
              </div>

              <button
                id="close-whatsapp-support-btn"
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title="Close chat support"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-3 pt-2.5 border-t border-emerald-800/60 flex items-center justify-between text-[10px] text-emerald-200">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{workingHours}</span>
              </span>
              <span>Typically replies in &lt; 5 mins</span>
            </div>
          </div>

          {/* Body */}
          <div className="p-4 space-y-3.5 overflow-y-auto max-h-[calc(85vh-190px)] bg-slate-50/50">
            {/* Phone Number Selector from System Settings */}
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1.5 uppercase tracking-wide">
                Chat With Support Line (From System Settings)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <button
                  id="select-phone-line-1-btn"
                  type="button"
                  onClick={() => setActivePhoneIndex(0)}
                  className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                    activePhoneIndex === 0
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs'
                      : 'bg-white border-gray-200 text-slate-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-700">Line 1 (Sales)</span>
                    {activePhoneIndex === 0 && <Check className="w-3 h-3 text-emerald-600" />}
                  </div>
                  <div className="text-xs font-mono font-bold mt-0.5 truncate">{phone1}</div>
                </button>

                <button
                  id="select-phone-line-2-btn"
                  type="button"
                  onClick={() => setActivePhoneIndex(1)}
                  className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                    activePhoneIndex === 1
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs'
                      : 'bg-white border-gray-200 text-slate-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-700">Line 2 (Support)</span>
                    {activePhoneIndex === 1 && <Check className="w-3 h-3 text-emerald-600" />}
                  </div>
                  <div className="text-xs font-mono font-bold mt-0.5 truncate">{phone2}</div>
                </button>

                <button
                  id="select-phone-line-3-btn"
                  type="button"
                  onClick={() => setActivePhoneIndex(2)}
                  className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                    activePhoneIndex === 2
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs'
                      : 'bg-white border-gray-200 text-slate-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-700">Line 3 (Uganda)</span>
                    {activePhoneIndex === 2 && <Check className="w-3 h-3 text-emerald-600" />}
                  </div>
                  <div className="text-xs font-mono font-bold mt-0.5 truncate">{phone3}</div>
                </button>
              </div>
            </div>

            {/* Inquiry Topic Selection */}
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1.5 uppercase tracking-wide">
                What are you inquiring about?
              </label>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <button
                  id="inquiry-type-product-btn"
                  type="button"
                  onClick={() => setInquiryType('product')}
                  className={`p-2 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer transition-colors ${
                    inquiryType === 'product'
                      ? 'bg-blue-50 border-[#0052cc] text-blue-950 font-bold'
                      : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#0052cc] flex-shrink-0" />
                  <span className="truncate">Product Inquiry</span>
                </button>

                <button
                  id="inquiry-type-pos-btn"
                  type="button"
                  onClick={() => setInquiryType('pos')}
                  className={`p-2 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer transition-colors ${
                    inquiryType === 'pos'
                      ? 'bg-blue-50 border-[#0052cc] text-blue-950 font-bold'
                      : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#e61e2b] flex-shrink-0" />
                  <span className="truncate">POS &amp; Retail</span>
                </button>

                <button
                  id="inquiry-type-delivery-btn"
                  type="button"
                  onClick={() => setInquiryType('delivery')}
                  className={`p-2 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer transition-colors ${
                    inquiryType === 'delivery'
                      ? 'bg-blue-50 border-[#0052cc] text-blue-950 font-bold'
                      : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 text-[#0052cc] flex-shrink-0" />
                  <span className="truncate">Delivery &amp; Fees</span>
                </button>

                <button
                  id="inquiry-type-general-btn"
                  type="button"
                  onClick={() => setInquiryType('general')}
                  className={`p-2 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer transition-colors ${
                    inquiryType === 'general'
                      ? 'bg-blue-50 border-[#0052cc] text-blue-950 font-bold'
                      : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span className="truncate">General Chat</span>
                </button>
              </div>
            </div>

            {/* Product Picker if inquiring about a product */}
            {inquiryType === 'product' && (
              <div className="bg-white p-2.5 rounded-xl border border-gray-200 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-700">Selected Product:</span>
                  {activeInquiryProduct && (
                    <span className="text-amber-700 font-extrabold">
                      {formatKSh(activeInquiryProduct.price)}
                    </span>
                  )}
                </div>

                {products.length > 0 && (
                  <select
                    id="whatsapp-product-select"
                    value={activeInquiryProduct?.id || ''}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-gray-200 bg-slate-50 focus:border-emerald-500 focus:outline-none truncate"
                  >
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} ({formatKSh(prod.price)})
                      </option>
                    ))}
                  </select>
                )}

                {activeInquiryProduct && (
                  <div className="flex items-center gap-2.5 pt-1">
                    {activeInquiryProduct.images?.[0] && (
                      <img
                        src={activeInquiryProduct.images[0]}
                        alt={activeInquiryProduct.name}
                        className="w-11 h-11 object-cover rounded-lg border border-gray-200 flex-shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-slate-900 line-clamp-1">
                        {activeInquiryProduct.name}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        SKU: {activeInquiryProduct.sku || 'ROH-TECH'} • {activeInquiryProduct.condition}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Pre-filled Message Preview / Custom Text */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                  Pre-filled Message Preview
                </label>
                <button
                  id="copy-whatsapp-message-btn"
                  type="button"
                  onClick={handleCopyMessage}
                  className="text-[10px] text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1 cursor-pointer"
                  title="Copy message to clipboard"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <textarea
                id="whatsapp-message-textarea"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder={finalMessage}
                rows={3}
                className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white text-slate-800 placeholder-gray-400 focus:border-emerald-500 focus:outline-none resize-none leading-relaxed"
              />
              <p className="text-[10px] text-gray-400 mt-0.5">
                Tip: You can add specific questions above, or leave blank to send the pre-filled template.
              </p>
            </div>
          </div>

          {/* Action Footer */}
          <div className="p-3 bg-white border-t border-gray-100 flex flex-col gap-2">
            <a
              id="start-whatsapp-chat-btn"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-[#25D366] hover:bg-[#20ba59] text-white py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>Start WhatsApp Chat ({currentPhone})</span>
              <ExternalLink className="w-3.5 h-3.5 text-white/80" />
            </a>

            <div className="flex items-center justify-between px-1 text-[10px] text-gray-500">
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-600" />
                <span>Line: {currentPhoneLabel}</span>
              </span>
              <span>Encrypted via WhatsApp</span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Trigger Button on Bottom Right */}
      <button
        id="floating-whatsapp-support-btn"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`relative group flex items-center gap-2.5 px-4 py-3 rounded-full font-bold text-xs text-white shadow-2xl transition-all duration-200 cursor-pointer select-none ${
          isOpen
            ? 'bg-slate-900 hover:bg-slate-800 ring-2 ring-emerald-500/50'
            : 'bg-[#25D366] hover:bg-[#20ba59] shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-105 active:scale-95'
        }`}
        aria-label="Chat with Support on WhatsApp"
        aria-expanded={isOpen}
      >
        {!isOpen && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white" />
        )}

        <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0">
          {isOpen ? (
            <X className="w-5 h-5 text-white" />
          ) : (
            <MessageCircle className="w-5 h-5 fill-white" />
          )}
        </div>

        <div className="flex flex-col text-left">
          <span className="leading-tight font-extrabold tracking-wide">
            {isOpen ? 'Close Chat' : 'Chat with Support'}
          </span>
          {!isOpen && (
            <span className="text-[10px] text-emerald-100 font-medium leading-none mt-0.5">
              WhatsApp ({phone1})
            </span>
          )}
        </div>
      </button>
    </div>
  );
};
