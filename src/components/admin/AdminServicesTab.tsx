import React, { useState, useEffect } from 'react';
import {
  Wrench,
  Store,
  GraduationCap,
  ShieldCheck,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Clock,
  PhoneCall,
  MessageSquare,
  Building,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  Mail,
} from 'lucide-react';
import { StoreServiceItem, StoreInquiry } from '../../types';
import { formatKSh } from '../../utils/formatters';
import {
  fetchCloudInquiries,
  updateCloudInquiry,
  deleteCloudInquiry,
} from '../../lib/firestoreService';
import {
  deleteLaravelInquiry,
  fetchLaravelInquiries,
  isLaravelBackendConfigured,
  updateLaravelInquiry,
} from '../../utils/laravelBackend';

const INQUIRIES_STORAGE_KEY = 'rohal_inquiries_v1';

function readStoredInquiries(): StoreInquiry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(INQUIRIES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredInquiries(items: StoreInquiry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota error
  }
}

interface AdminServicesTabProps {
  services: StoreServiceItem[];
  onSave: (updated: StoreServiceItem[]) => void;
  isSaving?: boolean;
}

const SERVICE_CATEGORIES = [
  { id: 'pos', label: 'POS & Retail Systems' },
  { id: 'repair', label: 'Hardware Repair & Upgrades' },
  { id: 'networking', label: 'Networking & CCTV' },
  { id: 'training', label: 'ICT Academy & Short Courses' },
];

const AVAILABLE_ICONS = ['Store', 'Wrench', 'ShieldCheck', 'GraduationCap', 'Zap', 'Cpu', 'Laptop'];

export const AdminServicesTab: React.FC<AdminServicesTabProps> = ({
  services,
  onSave,
  isSaving = false,
}) => {
  // Navigation mode: 'inquiries' or 'catalog'
  const [activeSection, setActiveSection] = useState<'inquiries' | 'catalog'>('inquiries');

  // Services catalog state
  const [list, setList] = useState<StoreServiceItem[]>(services);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states for service editing
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'pos' | 'repair' | 'networking' | 'training'>('pos');
  const [shortDesc, setShortDesc] = useState('');
  const [fullDesc, setFullDesc] = useState('');
  const [price, setPrice] = useState<number>(5000);
  const [turnaround, setTurnaround] = useState('Same Day');
  const [icon, setIcon] = useState('Store');

  // Inquiries state
  const [inquiries, setInquiries] = useState<StoreInquiry[]>(() => readStoredInquiries());
  const [isLoadingInquiries, setIsLoadingInquiries] = useState(false);
  const [inquiriesFilter, setInquiriesFilter] = useState<'all' | 'new' | 'contacted' | 'resolved'>('all');
  const [inquiriesSearch, setInquiriesSearch] = useState('');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesInput, setNotesInput] = useState('');
  const [pendingDeleteInquiryId, setPendingDeleteInquiryId] = useState<string | null>(null);
  const [pendingDeleteServiceId, setPendingDeleteServiceId] = useState<string | null>(null);

  // Sync inquiries from Cloud Firestore and localStorage
  const fetchInquiries = async () => {
    setIsLoadingInquiries(true);
    try {
      const localList = readStoredInquiries();
      const [cloudList, laravelList] = await Promise.all([
        fetchCloudInquiries().catch(() => []),
        isLaravelBackendConfigured() ? fetchLaravelInquiries().catch(() => null) : Promise.resolve(null),
      ]);
      const mergedMap = new Map<string, StoreInquiry>();
      [...localList, ...(cloudList || []), ...(laravelList || [])].forEach((item) => {
        if (item?.id) mergedMap.set(item.id, item);
      });
      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      writeStoredInquiries(merged);
      setInquiries(merged);
    } finally {
      setIsLoadingInquiries(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const handleUpdateInquiryStatus = async (id: string, newStatus: 'new' | 'contacted' | 'resolved') => {
    setInquiries((prev) => {
      const next = prev.map((inq) =>
        inq.id === id || inq.inquiryNumber === id ? { ...inq, status: newStatus } : inq
      );
      writeStoredInquiries(next);
      return next;
    });
    updateCloudInquiry(id, { status: newStatus }).catch(() => {});
    if (isLaravelBackendConfigured()) {
      updateLaravelInquiry(id, { status: newStatus }).catch(() => {});
    }
  };

  const handleSaveNotes = async (id: string) => {
    const trimmedNotes = notesInput.trim();
    setInquiries((prev) => {
      const next = prev.map((inq) =>
        inq.id === id || inq.inquiryNumber === id ? { ...inq, adminNotes: trimmedNotes } : inq
      );
      writeStoredInquiries(next);
      return next;
    });
    setEditingNotesId(null);
    updateCloudInquiry(id, { adminNotes: trimmedNotes }).catch(() => {});
    if (isLaravelBackendConfigured()) {
      updateLaravelInquiry(id, { adminNotes: trimmedNotes }).catch(() => {});
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setInquiries((prev) => {
      const next = prev.filter((inq) => inq.id !== id && inq.inquiryNumber !== id);
      writeStoredInquiries(next);
      return next;
    });
    setPendingDeleteInquiryId(null);
    deleteCloudInquiry(id).catch(() => {});
    if (isLaravelBackendConfigured()) {
      deleteLaravelInquiry(id).catch(() => {});
    }
  };

  // Service catalog handlers
  const startEdit = (item: StoreServiceItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setShortDesc(item.shortDesc);
    setFullDesc(item.fullDesc || '');
    setPrice(item.startingPriceKSh);
    setTurnaround(item.turnaroundTime);
    setIcon(item.icon || 'Store');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setShortDesc('');
    setFullDesc('');
    setPrice(5000);
    setTurnaround('Same Day');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingId && editingId !== 'NEW') {
      setList((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? {
                ...s,
                title: title.trim(),
                category,
                shortDesc: shortDesc.trim(),
                fullDesc: fullDesc.trim(),
                startingPriceKSh: Number(price) || 0,
                turnaroundTime: turnaround.trim(),
                icon,
              }
            : s
        )
      );
    } else {
      const newItem: StoreServiceItem = {
        id: `srv-${Date.now().toString(36)}`,
        title: title.trim(),
        category,
        shortDesc: shortDesc.trim(),
        fullDesc: fullDesc.trim(),
        startingPriceKSh: Number(price) || 0,
        turnaroundTime: turnaround.trim(),
        icon,
        enabled: true,
      };
      setList((prev) => [newItem, ...prev]);
    }

    cancelEdit();
  };

  const handleToggle = (id: string) => {
    setList((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const handleDelete = (id: string) => {
    setList((prev) => prev.filter((s) => s.id !== id));
    setPendingDeleteServiceId(null);
  };

  const handleSaveAllServices = () => {
    onSave(list);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  // Filtered inquiries
  const unreadCount = inquiries.filter((i) => i.status === 'new').length;
  const filteredInquiries = inquiries.filter((inq) => {
    if (inquiriesFilter !== 'all' && inq.status !== inquiriesFilter) return false;
    if (inquiriesSearch.trim()) {
      const q = inquiriesSearch.toLowerCase();
      const matchName = inq.customerName.toLowerCase().includes(q);
      const matchPhone = inq.phoneNumber.toLowerCase().includes(q);
      const matchRef = inq.inquiryNumber.toLowerCase().includes(q);
      const matchBiz = inq.businessName?.toLowerCase().includes(q);
      const matchService = inq.serviceTitle.toLowerCase().includes(q);
      return matchName || matchPhone || matchRef || matchBiz || matchService;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Top Navigation Tabs: Inquiries vs Catalog */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-2 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('inquiries')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSection === 'inquiries'
                ? 'bg-[#0052cc] text-white shadow-xs'
                : 'bg-gray-100 text-slate-700 hover:bg-gray-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Customer Inquiries &amp; Leads</span>
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                {unreadCount} new
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('catalog')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSection === 'catalog'
                ? 'bg-[#0052cc] text-white shadow-xs'
                : 'bg-gray-100 text-slate-700 hover:bg-gray-200'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>Service &amp; Course Offerings ({list.length})</span>
          </button>
        </div>

        {activeSection === 'inquiries' ? (
          <button
            type="button"
            onClick={fetchInquiries}
            disabled={isLoadingInquiries}
            className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 bg-white border border-gray-200 px-2.5 py-1 rounded cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingInquiries ? 'animate-spin text-[#0052cc]' : ''}`} />
            <span>Refresh Leads</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSaveAllServices}
            disabled={isSaving}
            className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3.5 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            {saveSuccess ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved!</span>
              </>
            ) : (
              <span>Save Catalog Changes</span>
            )}
          </button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: CUSTOMER INQUIRIES & LEADS PIPELINE */}
      {/* ========================================================================= */}
      {activeSection === 'inquiries' && (
        <div className="space-y-3">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
            <div className="bg-white p-2.5 rounded-lg border border-gray-200 shadow-2xs">
              <span className="text-gray-500 text-[10px] uppercase font-bold block">Total Inquiries</span>
              <span className="text-base font-black text-slate-900">{inquiries.length}</span>
            </div>
            <div className="bg-blue-50/70 p-2.5 rounded-lg border border-blue-200 shadow-2xs">
              <span className="text-blue-700 text-[10px] uppercase font-bold block">New / Awaiting Review</span>
              <span className="text-base font-black text-[#0052cc]">{unreadCount}</span>
            </div>
            <div className="bg-amber-50/70 p-2.5 rounded-lg border border-amber-200 shadow-2xs">
              <span className="text-amber-800 text-[10px] uppercase font-bold block">Contacted</span>
              <span className="text-base font-black text-amber-700">
                {inquiries.filter((i) => i.status === 'contacted').length}
              </span>
            </div>
            <div className="bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-200 shadow-2xs">
              <span className="text-emerald-800 text-[10px] uppercase font-bold block">Resolved / Converted</span>
              <span className="text-base font-black text-emerald-700">
                {inquiries.filter((i) => i.status === 'resolved').length}
              </span>
            </div>
          </div>

          {/* Email Destination Routing Banner */}
          <div className="bg-slate-900 text-white rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs border border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center flex-shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 font-bold text-white flex-wrap">
                  <span>Customer Inquiries Destination:</span>
                  <span className="font-mono bg-[#0052cc] text-white px-2 py-0.5 rounded text-[11px] font-black">
                    enquire@rohal.co.ke
                  </span>
                </div>
                <p className="text-[11px] text-gray-300 mt-0.5">
                  Submissions are automatically dispatched to <strong>enquire@rohal.co.ke</strong> and synced to this live pipeline.
                </p>
              </div>
            </div>

            <a
              href="mailto:enquire@rohal.co.ke"
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Open Webmail Inbox</span>
            </a>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white p-2.5 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                value={inquiriesSearch}
                onChange={(e) => setInquiriesSearch(e.target.value)}
                placeholder="Search inquiries by name, phone, ref, or business..."
                className="w-full text-xs border-0 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1">
              {(['all', 'new', 'contacted', 'resolved'] as const).map((filterOpt) => (
                <button
                  key={filterOpt}
                  type="button"
                  onClick={() => setInquiriesFilter(filterOpt)}
                  className={`px-2 py-1 rounded text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                    inquiriesFilter === filterOpt
                      ? 'bg-slate-900 text-white'
                      : 'bg-gray-100 text-slate-600 hover:bg-gray-200'
                  }`}
                >
                  {filterOpt}
                </button>
              ))}
            </div>
          </div>

          {/* Inquiries Feed */}
          {isLoadingInquiries ? (
            <div className="py-8 text-center text-xs text-gray-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#0052cc] mb-1.5" />
              <span>Loading customer inquiries...</span>
            </div>
          ) : filteredInquiries.length === 0 ? (
            <div className="py-8 bg-gray-50 rounded-xl border border-gray-200 text-center text-xs text-gray-500 space-y-1">
              <p className="font-bold text-slate-700">No inquiries found matching current filters.</p>
              <p className="text-[11px] text-gray-400">
                When customers submit the inquiry form on your website, their leads will appear here instantly.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredInquiries.map((inq) => {
                const cleanPhone = inq.phoneNumber.replace(/\s+/g, '');
                const cleanPhoneForWhatsApp = cleanPhone.replace(/^0/, '254');
                const whatsappFollowUpText = encodeURIComponent(
                  `Hello ${inq.customerName}, this is Rohal Technologies Ltd following up on your inquiry (${inq.inquiryNumber}) for "${inq.serviceTitle}". How can our technical team assist you?`
                );
                const whatsappUrl = `https://wa.me/${cleanPhoneForWhatsApp}?text=${whatsappFollowUpText}`;

                return (
                  <div
                    key={inq.id || inq.inquiryNumber}
                    className={`bg-white rounded-xl border p-3.5 space-y-2.5 transition-all shadow-2xs ${
                      inq.status === 'new'
                        ? 'border-blue-300 ring-1 ring-blue-100 bg-blue-50/20'
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                          {inq.inquiryNumber}
                        </span>
                        <span className="font-bold text-xs text-slate-900">{inq.customerName}</span>
                        {inq.businessName && (
                          <span className="text-[11px] text-gray-500 flex items-center gap-1">
                            <Building className="w-3 h-3 text-gray-400" />
                            <span>{inq.businessName}</span>
                          </span>
                        )}
                        <span className="text-[10px] text-gray-400">
                          {new Date(inq.createdAt).toLocaleDateString('en-KE', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            handleUpdateInquiryStatus(inq.id, e.target.value as 'new' | 'contacted' | 'resolved')
                          }
                          className={`text-[10px] font-black px-2 py-1 rounded uppercase border-0 cursor-pointer ${
                            inq.status === 'new'
                              ? 'bg-blue-100 text-[#0052cc]'
                              : inq.status === 'contacted'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          <option value="new">New Lead</option>
                          <option value="contacted">Contacted</option>
                          <option value="resolved">Resolved / Converted</option>
                        </select>

                        {pendingDeleteInquiryId === inq.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(inq.id)}
                              className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteInquiryId(null)}
                              className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-[10px] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteInquiryId(inq.id)}
                            className="p-1 text-gray-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Delete inquiry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Service & Inquiry Requirement Body */}
                    <div className="bg-slate-50 rounded-lg p-2.5 text-xs space-y-1 border border-slate-100">
                      <div className="font-bold text-slate-800 flex items-center justify-between">
                        <span>Service: {inq.serviceTitle}</span>
                        <span className="font-mono text-slate-700 font-semibold">{inq.phoneNumber}</span>
                      </div>
                      <p className="text-slate-600 italic whitespace-pre-wrap leading-relaxed">
                        "{inq.details}"
                      </p>
                    </div>

                    {/* Staff / Admin Notes Section */}
                    {editingNotesId === inq.id ? (
                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          type="text"
                          value={notesInput}
                          onChange={(e) => setNotesInput(e.target.value)}
                          placeholder="Add internal consultation notes (e.g. Quoted KSh 35k, visiting client Tuesday)..."
                          className="flex-1 text-xs px-2.5 py-1 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveNotes(inq.id)}
                          className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3 py-1 rounded text-xs font-bold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNotesId(null)}
                          className="text-gray-500 hover:text-slate-800 px-2 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] text-gray-500 pt-0.5">
                        <span className="truncate">
                          {inq.adminNotes ? (
                            <strong className="text-slate-700">Internal Note: {inq.adminNotes}</strong>
                          ) : (
                            <span className="text-gray-400 italic">No notes added</span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotesId(inq.id);
                            setNotesInput(inq.adminNotes || '');
                          }}
                          className="text-[#0052cc] font-semibold hover:underline cursor-pointer"
                        >
                          {inq.adminNotes ? 'Edit Notes' : '+ Add Note'}
                        </button>
                      </div>
                    )}

                    {/* Action Buttons: Email, Call & WhatsApp */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100 flex-wrap">
                      <div className="text-[10px] text-gray-500 flex items-center gap-1 font-medium">
                        <Mail className="w-3 h-3 text-amber-500" />
                        <span>Routed to: <strong className="text-slate-800">enquire@rohal.co.ke</strong></span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <a
                          href={`mailto:enquire@rohal.co.ke?subject=${encodeURIComponent(`[Follow-up ${inq.inquiryNumber}] ${inq.serviceTitle} - ${inq.customerName}`)}&body=${encodeURIComponent(`Following up on inquiry ${inq.inquiryNumber} for ${inq.customerName} (${inq.phoneNumber}):\n\n${inq.details}`)}`}
                          className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                        >
                          <Mail className="w-3 h-3 text-amber-600" />
                          <span>Reply via Email</span>
                        </a>

                        <a
                          href={`tel:${cleanPhone}`}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-[#0052cc]" />
                          <span>Call ({cleanPhone})</span>
                        </a>

                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-[#25D366] hover:bg-[#20ba5a] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5 fill-white" />
                          <span>WhatsApp</span>
                          <ExternalLink className="w-3 h-3 opacity-80" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: SERVICE CATALOG & COURSE OFFERINGS EDITOR */}
      {/* ========================================================================= */}
      {activeSection === 'catalog' && (
        <div className="space-y-4">
          <div className="bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold">Rohal Enterprise Services &amp; ICT Academy Catalog</h3>
              <p className="text-xs text-gray-300">
                Configure corporate POS solutions, KRA e-TIMS setups, short training courses, and hardware diagnostics.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingId('NEW');
                setTitle('');
                setCategory('pos');
                setShortDesc('');
                setFullDesc('');
                setPrice(5000);
                setTurnaround('Same Day');
                setIcon('Store');
              }}
              className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Service Offering</span>
            </button>
          </div>

          {/* Service Add/Edit Form */}
          {editingId && (
            <form onSubmit={handleSaveForm} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                <span className="font-bold text-slate-900">
                  {editingId === 'NEW' ? 'Create New Service' : 'Edit Service'}
                </span>
                <button type="button" onClick={cancelEdit} className="text-gray-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Service Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Retail POS Setup & KRA e-TIMS"
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none bg-white"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Starting Price (KSh)</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Estimated Turnaround / Schedule</label>
                  <input
                    type="text"
                    value={turnaround}
                    onChange={(e) => setTurnaround(e.target.value)}
                    placeholder="e.g. Same Day, 2 Weeks, Evening Sessions"
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Short Summary (Displayed on Website)</label>
                <input
                  type="text"
                  required
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  placeholder="Brief 1-sentence overview of the service..."
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3.5 py-1.5 border border-gray-300 rounded text-xs text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-4 py-1.5 rounded text-xs font-bold"
                >
                  {editingId === 'NEW' ? 'Create Service' : 'Update Service'}
                </button>
              </div>
            </form>
          )}

          {/* Existing Services List */}
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs">
            {list.map((srv) => (
              <div
                key={srv.id}
                className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                  srv.enabled ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 opacity-60'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-xs">{srv.title}</span>
                    <span className="bg-blue-100 text-[#0052cc] font-bold text-[10px] px-2 py-0.5 rounded font-mono">
                      {formatKSh(srv.startingPriceKSh)}
                    </span>
                    <span className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.2 rounded font-mono">
                      {srv.turnaroundTime}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600 max-w-2xl">{srv.shortDesc}</p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <label className="flex items-center gap-1 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={srv.enabled}
                      onChange={() => handleToggle(srv.id)}
                      className="rounded text-[#0052cc] focus:ring-blue-400 w-3.5 h-3.5"
                    />
                    <span className="text-[10px] text-gray-500">{srv.enabled ? 'Active' : 'Off'}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => startEdit(srv)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="Edit Service"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {pendingDeleteServiceId === srv.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(srv.id)}
                        className="px-2 py-1 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteServiceId(null)}
                        className="px-2 py-1 bg-gray-100 text-slate-700 rounded text-[10px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteServiceId(srv.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                      title="Delete Service"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
