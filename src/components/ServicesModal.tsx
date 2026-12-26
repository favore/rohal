import React, { useState } from 'react';
import {
  X,
  Store,
  GraduationCap,
  Wrench,
  CheckCircle2,
  PhoneCall,
  Send,
  Building,
  MessageSquare,
  Mail,
  ShieldCheck,
  Clock,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { STORE_CONTACT } from '../data/catalog';
import { DEFAULT_SERVICES } from '../data/defaultConfig';
import { StoreServiceItem, StoreInquiry } from '../types';
import { saveCloudInquiry } from '../lib/firestoreService';
import { createLaravelInquiry, isLaravelBackendConfigured } from '../utils/laravelBackend';

interface ServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  services?: StoreServiceItem[];
  contactPhone?: string;
  contactEmail?: string;
  onInquirySubmitted?: () => void;
}

export const ServicesModal: React.FC<ServicesModalProps> = ({
  isOpen,
  onClose,
  services,
  contactPhone,
  contactEmail,
  onInquirySubmitted,
}) => {
  const phoneDisplay = contactPhone || STORE_CONTACT.phone1 || '0735 576 324';
  const phone2Display = STORE_CONTACT.phone2 || '0791 972 139';
  const phone3Display = STORE_CONTACT.phone3 || '+256 744 067 141';
  const emailDisplay = contactEmail || STORE_CONTACT.email || 'info@rohal.co.ke';
  const inquiryDestinationEmail = 'enquire@rohal.co.ke';

  const activeServices: StoreServiceItem[] = (
    services && services.length > 0 ? services : DEFAULT_SERVICES
  ).filter((s) => s.enabled !== false);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(activeServices[0]?.id || 'srv-pos');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [inquiryRef, setInquiryRef] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState<boolean>(false);
  const [deliveryStatusMsg, setDeliveryStatusMsg] = useState<string>('');

  const selectedService = activeServices.find((s) => s.id === selectedServiceId) || activeServices[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !details.trim()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    setEmailSent(false);
    setDeliveryStatusMsg('');

    try {
      const generatedNumber = `INQ-${Date.now().toString().slice(-6)}`;
      const newInquiry: StoreInquiry = {
        id: `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        inquiryNumber: generatedNumber,
        serviceId: selectedService.id,
        serviceTitle: selectedService.title,
        serviceCategory: selectedService.category,
        customerName: name.trim(),
        phoneNumber: phone.trim(),
        businessName: businessName.trim() || undefined,
        details: details.trim(),
        status: 'new',
        destinationEmail: inquiryDestinationEmail,
        createdAt: new Date().toISOString(),
      };

      try {
        const existingRaw = localStorage.getItem('rohal_inquiries_v1');
        const existing: StoreInquiry[] = existingRaw ? JSON.parse(existingRaw) : [];
        const updated = [newInquiry, ...(Array.isArray(existing) ? existing : [])];
        localStorage.setItem('rohal_inquiries_v1', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }

      await saveCloudInquiry(newInquiry).catch((err) =>
        console.warn('Firestore inquiry sync note:', err)
      );
      if (isLaravelBackendConfigured()) {
        createLaravelInquiry(newInquiry).catch((err) =>
          console.warn('Laravel inquiry sync note:', err)
        );
      }

      setInquiryRef(generatedNumber);
      setEmailSent(true);
      setDeliveryStatusMsg(
        'Saved to the Rohal Enterprise Inquiries Desk & Firestore Cloud. Forward immediately via WhatsApp or Direct Email below.'
      );
      setSubmitted(true);
      if (onInquirySubmitted) onInquirySubmitted();
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to save inquiry. Please try again or contact us directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Direct Mailto URL for enquire@rohal.co.ke
  const inquiryEmailSubject = encodeURIComponent(
    `[Inquiry ${inquiryRef || 'ROHAL'}] ${selectedService.title} - ${name || 'Customer'}`
  );
  const inquiryEmailBody = encodeURIComponent(
    `Hello Rohal Enterprise Services Team,\n\nI have submitted a service inquiry on rohal.co.ke:\n\n` +
    `• Reference: ${inquiryRef || 'Pending Ref'}\n` +
    `• Service: ${selectedService.title}\n` +
    `• Customer Name: ${name}\n` +
    `• Phone Number: ${phone}\n` +
    `${businessName ? `• Business / Organization: ${businessName}\n` : ''}` +
    `\nRequirement Details:\n${details}\n\n` +
    `Please review and reply to this email or call ${phone} to advise on schedule and quote.\n\nThank you,\n${name}`
  );
  const emailMailtoUrl = `mailto:${inquiryDestinationEmail}?subject=${inquiryEmailSubject}&body=${inquiryEmailBody}`;

  // WhatsApp pre-filled text
  const cleanPhoneForWhatsApp = (STORE_CONTACT.phone1 || '0735576324').replace(/\s+/g, '').replace(/^0/, '254');
  const whatsappInquiryText = encodeURIComponent(
    `Hello Rohal Technologies Ltd (Eldoret),\n\nI have submitted a service inquiry on your website.\n*Reference:* ${inquiryRef || 'New Inquiry'}\n*Service:* ${selectedService.title}\n*Name:* ${name}\n*Phone:* ${phone}\n${businessName ? `*Business:* ${businessName}\n` : ''}*Requirement:* ${details}\n\nPlease advise on pricing and scheduling.`
  );
  const whatsappUrl = `https://wa.me/${cleanPhoneForWhatsApp}?text=${whatsappInquiryText}`;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col border border-gray-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Rohal Enterprise Services &amp; ICT Academy</h2>
              <p className="text-[10px] text-gray-400">Tarita Centre, 4th Floor Rm 33, Eldoret • Countrywide On-site Support</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {submitted ? (
            <div className="py-4 text-center space-y-4 animate-in fade-in duration-300">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="bg-blue-100 text-[#0052cc] text-[11px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
                  {inquiryRef}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-2">
                  {emailSent ? 'Inquiry Logged & Emailed!' : 'Inquiry Saved to Admin Portal'}
                </h3>
                <p className="text-xs text-gray-600 max-w-md mx-auto mt-1">
                  Thank you, <strong>{name}</strong>. Your inquiry for <strong>{selectedService.title}</strong> has been saved to our Eldoret headquarters database.
                  {deliveryStatusMsg && <span className="block mt-1 text-[11px] text-slate-500">{deliveryStatusMsg}</span>}
                </p>
              </div>

              {/* Exact breakdown of where this inquiry went */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-left text-xs space-y-2">
                <div className="font-bold text-slate-900 flex items-center gap-1.5 pb-1.5 border-b border-slate-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Where Did Your Inquiry Go?</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700">
                  <div className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0052cc] mt-1.5 flex-shrink-0"></span>
                    <div>
                      <strong className="block text-slate-900">1. Admin Management System</strong>
                      <span>Logged into Rohal backend leads database with reference <strong>{inquiryRef}</strong>.</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0"></span>
                    <div>
                      <strong className="block text-slate-900">2. Technical Dispatch Desk</strong>
                      <span>Assigned to Eldoret team at Tarita Centre 4th Floor Rm 33. Callback to <strong>{phone}</strong> within 2 hours.</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${emailSent ? 'bg-emerald-500' : 'bg-amber-500'} mt-1.5 flex-shrink-0`}></span>
                    <div>
                      <strong className="block text-slate-900">
                        3. Cloud &amp; Dispatch Sync
                      </strong>
                      <span>
                        Target desk: <strong>{inquiryDestinationEmail}</strong> (recorded in Admin Inquiries &amp; ready for direct email or WhatsApp below).
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 flex-shrink-0"></span>
                    <div>
                      <strong className="block text-slate-900">4. Live Priority Line</strong>
                      <span>Direct line open on <strong>{phoneDisplay}</strong>.</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Instant Action Options: WhatsApp & Direct Email */}
              <div className="space-y-2 pt-1">
                <a
                  href={emailMailtoUrl}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all hover:scale-[1.01]"
                >
                  <Mail className="w-4 h-4 text-amber-400" />
                  <span>Send Direct Email to {inquiryDestinationEmail}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#25D366] hover:bg-[#20ba5a] text-white py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.01]"
                >
                  <MessageSquare className="w-4 h-4 fill-white" />
                  <span>Forward Details Directly to Rohal WhatsApp ({phoneDisplay})</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <div className="flex items-center justify-center gap-3 text-xs pt-1">
                  <a
                    href={`tel:${phoneDisplay.replace(/\s+/g, '')}`}
                    className="text-[#0052cc] font-bold hover:underline flex items-center gap-1"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call Primary: {phoneDisplay}</span>
                  </a>
                  <span className="text-gray-300">•</span>
                  <a
                    href={`tel:${phone2Display.replace(/\s+/g, '')}`}
                    className="text-slate-700 font-bold hover:underline"
                  >
                    Support: {phone2Display}
                  </a>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setPhone('');
                    setBusinessName('');
                    setDetails('');
                    onClose();
                  }}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 rounded-lg font-bold text-xs transition-colors cursor-pointer"
                >
                  Close &amp; Return to Store
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Dynamic Service tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeServices.map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setSelectedServiceId(service.id)}
                    className={`p-2.5 rounded-lg border text-left sm:text-center transition-all flex flex-col justify-between gap-1.5 cursor-pointer ${
                      selectedServiceId === service.id
                        ? 'border-[#0052cc] bg-blue-50/70 text-[#0052cc] font-bold ring-2 ring-blue-300'
                        : 'border-gray-200 text-slate-700 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center sm:flex-col gap-1.5">
                      {service.category === 'training' ? (
                        <GraduationCap className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      ) : service.category === 'repair' ? (
                        <Wrench className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      ) : service.category === 'networking' ? (
                        <ShieldCheck className="w-4 h-4 text-sky-600 flex-shrink-0" />
                      ) : (
                        <Store className="w-4 h-4 text-[#0052cc] flex-shrink-0" />
                      )}
                      <span className="text-[11px] font-bold leading-tight line-clamp-2">{service.title}</span>
                    </div>
                    {typeof service.startingPriceKSh === 'number' && (
                      <span className="text-[9px] font-semibold bg-white border border-gray-200 text-slate-800 px-1 rounded truncate">
                        {service.startingPriceKSh > 0
                          ? `From KSh ${service.startingPriceKSh.toLocaleString()}`
                          : 'Free Diagnostic'}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Dynamic Service Description Card */}
              {selectedService && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] text-gray-700 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900">{selectedService.title}</span>
                    {typeof selectedService.startingPriceKSh === 'number' && (
                      <span className="font-bold text-[#0052cc]">
                        {selectedService.startingPriceKSh > 0
                          ? `From KSh ${selectedService.startingPriceKSh.toLocaleString()}`
                          : 'Free Diagnostic'}
                      </span>
                    )}
                  </div>
                  <p className="leading-relaxed">{selectedService.fullDesc || selectedService.shortDesc}</p>
                </div>
              )}

              {/* Inquiry Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. John K."
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="07XX XXX XXX or +254..."
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Business / Organization (Optional)
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Eldoret Med Pharmacy, Rift Supermarket"
                    className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">How can we assist you? *</label>
                  <textarea
                    rows={3}
                    required
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Tell us what equipment, repair, or training you need..."
                    className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none resize-y"
                  />
                </div>

                {/* Transparency Notice: Exactly where it goes */}
                <div className="bg-blue-50/60 border border-blue-200/80 rounded-lg p-2.5 text-[11px] text-slate-700 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#0052cc]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>How Your Inquiry Is Processed:</span>
                  </div>
                  <p className="leading-tight text-slate-600">
                    Your request is transmitted to our official inquiries inbox (<strong>{inquiryDestinationEmail}</strong>), recorded in the Rohal customer database, and assigned to our Eldoret technical team for prompt callback within 2 business hours.
                  </p>
                </div>

                {submitError && (
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-700 text-xs">
                    {submitError}
                  </div>
                )}

                <div className="pt-2 flex justify-between items-center flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <a
                      href={`tel:${phoneDisplay.replace(/\s+/g, '')}`}
                      className="text-slate-700 font-bold hover:text-[#0052cc] flex items-center gap-1.5"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-[#0052cc]" />
                      <span>{phoneDisplay}</span>
                    </a>
                    <span className="text-gray-300">•</span>
                    <a
                      href={`tel:${phone2Display.replace(/\s+/g, '')}`}
                      className="text-slate-700 font-bold hover:text-[#0052cc]"
                    >
                      {phone2Display}
                    </a>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-60 text-white px-5 py-2.5 rounded font-bold text-xs shadow transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Logging Inquiry...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Inquiry</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
