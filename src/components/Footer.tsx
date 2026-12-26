import React, { useState } from 'react';
import {
  MapPin,
  PhoneCall,
  Mail,
  Clock,
  ShieldCheck,
  Truck,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  Tag,
  Sparkles,
  Copy,
  Check,
  Send,
  BellRing,
  Users,
  AlertCircle,
  Store,
} from 'lucide-react';
import { STORE_CONTACT } from '../data/catalog';
import { ProductCategory, NewsletterSubscriber, SystemSettings } from '../types';
import { DataStorageStatus } from './DataStorageStatus';

export interface FooterProps {
  systemSettings?: SystemSettings;
  onCategorySelect: (cat: ProductCategory) => void;
  onOpenServicesModal: () => void;
  onOpenOrderTracking: () => void;
  onOpenStaffLogin?: () => void;
  onOpenMpesaApi?: () => void;
  onOpenVendorPortal?: () => void;
  onSubscribeNewsletter?: (
    email: string,
    interests?: string[]
  ) => { success: boolean; isDuplicate: boolean; message: string };
  newsletterSubscribers?: NewsletterSubscriber[];
}

const MARKETING_INTEREST_OPTIONS = [
  'Weekly Flash Deals',
  'Laptops & Computers',
  'POS & Retail Hardware',
  'Phones & Accessories',
];

export const Footer: React.FC<FooterProps> = ({
  systemSettings,
  onCategorySelect,
  onOpenServicesModal,
  onOpenOrderTracking,
  onOpenStaffLogin,
  onOpenMpesaApi,
  onOpenVendorPortal,
  onSubscribeNewsletter,
  newsletterSubscribers = [],
}) => {
  const [email, setEmail] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'Weekly Flash Deals',
    'Laptops & Computers',
  ]);
  const [agreeMarketing, setAgreeMarketing] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{
    success: boolean;
    isDuplicate: boolean;
    message: string;
    email: string;
  } | null>(null);

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setErrorMsg('Please enter a valid email format (e.g. info@rohal.co.ke).');
      return;
    }

    if (!agreeMarketing) {
      setErrorMsg('Please check the marketing consent box to receive deals.');
      return;
    }

    setIsSubmitting(true);

    let result = {
      success: true,
      isDuplicate: false,
      message: 'Subscribed! Thank you for joining Rohal Tech Alerts.',
    };

    if (onSubscribeNewsletter) {
      result = onSubscribeNewsletter(trimmed, selectedInterests);
    }

    setIsSubmitting(false);
    setSubmissionResult({
      ...result,
      email: trimmed,
    });
    setEmail('');
  };

  const totalSubscribersCount = newsletterSubscribers?.length || 0;

  return (
    <footer id="main-footer" className="mt-12 bg-slate-900 text-gray-300 text-xs">
      {/* Newsletter Marketing Strip */}
      <div id="footer-newsletter-section" className="bg-slate-950 border-b border-slate-800 py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Column 1: Marketing Value Proposition */}
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 text-blue-400 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#e61e2b]" />
                <span>Rohal Tech VIP Alerts &amp; Price Drops</span>
              </div>

              <h3 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug">
                Subscribe to Rohal Deals &amp; Weekly Tech Clearance Alerts
              </h3>

              <p className="text-gray-400 text-xs leading-relaxed">
                Be the first to receive weekly price cuts on refurbished HP &amp; Dell laptops, POS retail
                systems, receipt printers, and phones directly to your inbox.
              </p>

              {/* Marketing Badges */}
              <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
                {totalSubscribersCount > 0 && (
                  <>
                    <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <Users className="w-3.5 h-3.5" />
                      <span>{totalSubscribersCount.toLocaleString()} Subscribers</span>
                    </span>
                    <span className="hidden sm:inline text-slate-700">•</span>
                  </>
                )}
                <span className="flex items-center gap-1 text-gray-300">
                  <Tag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Verified Promotion Alerts</span>
                </span>
                <span className="hidden sm:inline text-slate-700">•</span>
                <span className="flex items-center gap-1 text-gray-300">
                  <BellRing className="w-3.5 h-3.5 text-sky-400" />
                  <span>No Spam, 1-Click Unsubscribe</span>
                </span>
              </div>
            </div>

            {/* Column 2: Newsletter Subscription Form */}
            <div className="lg:col-span-7 bg-slate-900/80 p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-xl backdrop-blur-xs">
              {submissionResult ? (
                <div
                  id="newsletter-success-banner"
                  className={`p-4 rounded-xl border ${
                    submissionResult.isDuplicate
                      ? 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                      : 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                  } space-y-3 animate-in fade-in duration-300`}
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                        submissionResult.isDuplicate ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    />
                    <div className="space-y-1">
                      <h4 className="font-extrabold text-sm text-white">
                        {submissionResult.isDuplicate
                          ? 'Already Subscribed'
                          : 'Subscription Confirmed'}
                      </h4>
                      <p className="text-xs text-gray-300 leading-relaxed">
                        {submissionResult.message}
                      </p>
                      <p className="text-[11px] text-gray-400 font-mono">
                        Subscribed email: <span className="text-white font-bold">{submissionResult.email}</span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      id="newsletter-subscribe-another-btn"
                      type="button"
                      onClick={() => setSubmissionResult(null)}
                      className="px-3 py-1.5 text-xs text-gray-400 hover:text-white underline transition-colors cursor-pointer"
                    >
                      Subscribe another email
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="space-y-4" id="footer-newsletter-form">
                  {/* Category Interests Selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-300 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                      <Tag className="w-3 h-3 text-[#0052cc]" />
                      <span>Select Your Tech Marketing Interests:</span>
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {MARKETING_INTEREST_OPTIONS.map((interest) => {
                        const isSelected = selectedInterests.includes(interest);
                        return (
                          <button
                            key={interest}
                            type="button"
                            onClick={() => toggleInterest(interest)}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                              isSelected
                                ? 'bg-[#0052cc] border-[#0052cc] text-white shadow-xs'
                                : 'bg-slate-800 border-slate-700 text-gray-400 hover:text-gray-200 hover:border-slate-600'
                            }`}
                          >
                            {isSelected ? '✓ ' : '+ '}
                            {interest}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Email Input and Submit Button */}
                  <div className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          id="footer-newsletter-email-input"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errorMsg) setErrorMsg(null);
                          }}
                          placeholder="Enter your email for announcements & updates"
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-gray-500 focus:outline-none focus:border-[#0052cc] focus:ring-1 focus:ring-[#0052cc] text-xs transition-colors"
                        />
                      </div>

                      <button
                        id="footer-newsletter-submit-btn"
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-70 text-white px-6 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg flex-shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{isSubmitting ? 'Subscribing...' : 'Get KSh 500 Voucher'}</span>
                      </button>
                    </div>

                    {errorMsg && (
                      <div className="flex items-center gap-1.5 text-rose-400 text-xs font-semibold pt-1">
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{errorMsg}</span>
                      </div>
                    )}
                  </div>

                  {/* Marketing Consent & Privacy Checkbox */}
                  <div className="flex items-start gap-2 pt-0.5">
                    <input
                      id="newsletter-marketing-consent"
                      type="checkbox"
                      checked={agreeMarketing}
                      onChange={(e) => setAgreeMarketing(e.target.checked)}
                      className="mt-0.5 rounded border-slate-700 bg-slate-950 text-[#0052cc] focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                    />
                    <label
                      htmlFor="newsletter-marketing-consent"
                      className="text-[11px] text-gray-400 cursor-pointer leading-tight select-none"
                    >
                      I agree to receive promotional deals, clearance alerts, and marketing emails from
                      Rohal Technologies Kenya. You can unsubscribe at any time.
                    </label>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Col 1: About Rohal */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              {!logoError ? (
                <img
                  src={systemSettings?.logoUrl || './rohal-logo.jpg'}
                  alt={systemSettings?.storeName || 'Rohal Technologies'}
                  className="h-10 w-auto max-w-[190px] object-contain rounded bg-white px-2 py-1 shadow-xs"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg">
                  <div className="w-8 h-8 relative flex-shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="28" cy="38" r="4.5" fill="#e61e2b" />
                      <circle cx="36" cy="30" r="6" fill="#e61e2b" />
                      <circle cx="45" cy="42" r="8" fill="#e61e2b" />
                      <path d="M15 48 H72 L62 76 H25 Z" fill="#3b82f6" />
                      <path d="M72 48 L80 32 H92" stroke="#3b82f6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="30" cy="85" r="5" stroke="#3b82f6" strokeWidth="4" fill="white" />
                      <circle cx="65" cy="85" r="5" stroke="#3b82f6" strokeWidth="4" fill="white" />
                    </svg>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-lg font-black text-white tracking-tight leading-none">
                      ROHAL
                    </span>
                    <span className="text-[9px] font-black tracking-widest text-[#e61e2b] uppercase leading-tight">
                      ONLINE SOLUTION
                    </span>
                  </div>
                </div>
              )}
            </div>
            <p className="text-gray-400 text-xs leading-relaxed max-w-sm">
              {systemSettings?.tagline ? (
                <span>{systemSettings.tagline}</span>
              ) : (
                <>
                  Kenya's premier ICT solutions and hardware provider. Specializing in brand-new and certified refurbished laptops, supermarket POS retail systems, CCTV security, and professional ICT short courses.
                </>
              )}
            </p>

            <div className="pt-2 space-y-2 text-gray-300">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{systemSettings?.address || STORE_CONTACT.address}</span>
              </div>
              <div className="flex items-start gap-2">
                <PhoneCall className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <a href={`tel:${(systemSettings?.phone1 || STORE_CONTACT.phone1).replace(/\s+/g, '')}`} className="hover:text-white transition-colors font-semibold">
                      {systemSettings?.phone1 || STORE_CONTACT.phone1}
                    </a>
                    <span className="text-gray-500">•</span>
                    <a href={`tel:${(systemSettings?.phone2 || STORE_CONTACT.phone2).replace(/\s+/g, '')}`} className="hover:text-white transition-colors font-semibold">
                      {systemSettings?.phone2 || STORE_CONTACT.phone2}
                    </a>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    <span>Uganda / Regional: </span>
                    <a href={`tel:${(systemSettings?.phone3 || STORE_CONTACT.phone3 || '+256744067141').replace(/\s+/g, '')}`} className="hover:text-white transition-colors font-medium">
                      {systemSettings?.phone3 || STORE_CONTACT.phone3 || '+256 744 067 141'}
                    </a>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-sky-400 flex-shrink-0" />
                <span>{systemSettings?.email || STORE_CONTACT.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span>{systemSettings?.workingHours || STORE_CONTACT.hours}</span>
              </div>
            </div>
          </div>

          {/* Col 2: Categories */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-3">
              Shop Categories
            </h4>
            <ul className="space-y-2 text-gray-400">
              <li>
                <button
                  onClick={() => onCategorySelect('Laptops & Computers')}
                  className="hover:text-amber-400 transition-colors"
                >
                  Laptops & MacBooks
                </button>
              </li>
              <li>
                <button
                  onClick={() => onCategorySelect('Laptops & Computers')}
                  className="hover:text-amber-400 transition-colors"
                >
                  HP 290 Desktop PCs
                </button>
              </li>
              <li>
                <button
                  onClick={() => onCategorySelect('Smartphones & Tablets')}
                  className="hover:text-amber-400 transition-colors"
                >
                  Nokia & Samsung Phones
                </button>
              </li>
              <li>
                <button
                  onClick={() => onCategorySelect('POS Systems & Retail')}
                  className="hover:text-amber-400 transition-colors"
                >
                  Touchscreen POS Systems
                </button>
              </li>
              <li>
                <button
                  onClick={() => onCategorySelect('Computer Accessories')}
                  className="hover:text-amber-400 transition-colors"
                >
                  Monitors & NVMe SSDs
                </button>
              </li>
              <li>
                <button
                  onClick={() => onCategorySelect('Networking & CCTV')}
                  className="hover:text-amber-400 transition-colors"
                >
                  Hikvision Security Kits
                </button>
              </li>
              <li>
                <button
                  onClick={() => onCategorySelect('Power & UPS')}
                  className="hover:text-amber-400 transition-colors"
                >
                  APC & Mercury UPS
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Customer Care & Services */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-3">
              Customer Service
            </h4>
            <ul className="space-y-2 text-gray-400">
              <li>
                <button onClick={onOpenOrderTracking} className="hover:text-amber-400 transition-colors">
                  Track Your Order
                </button>
              </li>
              <li>
                <button onClick={onOpenServicesModal} className="hover:text-amber-400 transition-colors">
                  POS Systems & Quotations
                </button>
              </li>
              <li>
                <button onClick={onOpenServicesModal} className="hover:text-amber-400 transition-colors">
                  ICT Short Courses in Eldoret
                </button>
              </li>
              <li>
                <a
                  href={`tel:${STORE_CONTACT.phone1.replace(/\s+/g, '')}`}
                  className="hover:text-amber-400 transition-colors"
                >
                  Call to Order Helpline
                </a>
              </li>
              <li>
                <a
                  href={STORE_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-emerald-400 transition-colors text-emerald-400 font-semibold flex items-center gap-1"
                >
                  <span>WhatsApp Chat</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <span className="text-gray-500">7 Days Return Guarantee</span>
              </li>
              {onOpenVendorPortal && (
                <li>
                  <button
                    onClick={onOpenVendorPortal}
                    className="text-amber-400 hover:text-amber-300 font-bold transition-colors flex items-center gap-1.5"
                  >
                    <Store className="w-3.5 h-3.5 text-amber-400" />
                    <span>Sell on Rohal (Vendor Portal)</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Col 4: Payments & Delivery Partners */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-3">
              Kenyan Payment & Delivery
            </h4>
            <p className="text-gray-400 text-[11px] mb-3 leading-relaxed">
              We support fast local payment and nationwide logistics across all 47 counties.
            </p>

            <div className="space-y-2">
              <div className="flex items-center gap-2 bg-slate-800/80 p-2 rounded border border-slate-700">
                <span className="font-extrabold text-emerald-400 text-xs">LIPA NA M-PESA</span>
                <span className="text-[10px] text-gray-400">Instant STK Push &amp; Online Checkout</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-800/80 p-2 rounded border border-slate-700">
                <span className="font-bold text-sky-400 text-xs">VISA / MASTERCARD</span>
                <span className="text-[10px] text-gray-400">Instant Checkout</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-800/80 p-2 rounded border border-slate-700">
                <span className="font-bold text-amber-400 text-xs">ROHAL EXPRESS LOGISTICS</span>
                <span className="text-[10px] text-gray-400">Countrywide 47 Counties Dispatch</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal bar */}
      <div className="border-t border-slate-800 py-4 px-4 text-center text-gray-500 text-[11px]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            © {new Date().getFullYear()} Rohal Technologies (rohal.co.ke). All Rights Reserved. Built with
            Jumia-style layout, Kenyan Shilling pricing & M-Pesa integration.
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4 text-gray-400">
            <DataStorageStatus variant="footer" />
            <span className="hidden sm:inline text-slate-700">|</span>
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>KRA e-TIMS Verified</span>
            {onOpenVendorPortal && (
              <button
                onClick={onOpenVendorPortal}
                className="text-amber-400 hover:text-amber-300 font-bold transition-colors cursor-pointer"
                title="Rohal Multi-Vendor Portal"
              >
                Vendor Portal
              </button>
            )}
            {onOpenStaffLogin && (
              <button
                onClick={onOpenStaffLogin}
                className="text-gray-500 hover:text-amber-400 transition-colors cursor-pointer"
                title="Rohal Internal Staff Portal"
              >
                Staff Portal
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
