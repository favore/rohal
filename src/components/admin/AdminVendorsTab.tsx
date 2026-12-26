import React, { useState } from 'react';
import {
  Store,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ShieldCheck,
  Percent,
  Search,
  Filter,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  Clock,
  Building2,
  Trash2,
} from 'lucide-react';
import { VendorStore, VendorStatus, StaffUser } from '../../types';
import { formatKSh } from '../../utils/formatters';

interface AdminVendorsTabProps {
  vendors: VendorStore[];
  onUpdateVendorStatus: (vendorId: string, newStatus: VendorStatus, approvedBy?: string) => void;
  onUpdateVendorCommission: (vendorId: string, commissionPercent: number) => void;
  onDeleteVendor?: (vendorId: string) => void;
  staffUser?: StaffUser;
}

export const AdminVendorsTab: React.FC<AdminVendorsTabProps> = ({
  vendors = [],
  onUpdateVendorStatus,
  onUpdateVendorCommission,
  onDeleteVendor,
  staffUser,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | VendorStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCommissionVendorId, setEditingCommissionVendorId] = useState<string | null>(null);
  const [commissionRateInput, setCommissionRateInput] = useState<number>(10);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [pendingDeleteVendorId, setPendingDeleteVendorId] = useState<string | null>(null);

  const filteredVendors = vendors.filter((v) => {
    if (filterStatus !== 'all' && v.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = v.storeName.toLowerCase().includes(q);
      const matchOwner = v.ownerName.toLowerCase().includes(q);
      const matchEmail = v.ownerEmail.toLowerCase().includes(q);
      const matchCounty = (v.county || '').toLowerCase().includes(q);
      const matchSub = (v.subcounty || '').toLowerCase().includes(q);
      return matchName || matchOwner || matchEmail || matchCounty || matchSub;
    }
    return true;
  });

  const pendingCount = vendors.filter((v) => v.status === 'pending_approval').length;
  const activeCount = vendors.filter((v) => v.status === 'active').length;

  const handleActivate = (vendor: VendorStore) => {
    onUpdateVendorStatus(vendor.id, 'active', staffUser?.name || 'Administrator');
    setActionNotice(`Store "${vendor.storeName}" has been APPROVED and ACTIVATED! The merchant can now upload products.`);
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleSuspend = (vendor: VendorStore) => {
    onUpdateVendorStatus(vendor.id, 'suspended');
    setActionNotice(`Store "${vendor.storeName}" has been SUSPENDED.`);
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleSaveCommission = (vendorId: string) => {
    onUpdateVendorCommission(vendorId, commissionRateInput);
    setEditingCommissionVendorId(null);
    setActionNotice(`Updated commission rate to ${commissionRateInput}%`);
    setTimeout(() => setActionNotice(null), 4000);
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 text-white p-4 rounded-xl border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base">Multi-Vendor Merchant Management</h3>
            <p className="text-xs text-gray-300">
              Review new store applications, activate merchant product privileges, and set commission percentages.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="bg-amber-500/20 text-amber-300 border border-amber-400/30 px-2.5 py-1 rounded-lg font-bold">
            {pendingCount} Pending Activation
          </span>
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-1 rounded-lg font-bold">
            {activeCount} Active Stores
          </span>
        </div>
      </div>

      {actionNotice && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Filter and Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200">
        <div className="flex items-center gap-1 overflow-x-auto text-xs pb-1 sm:pb-0">
          <span className="text-gray-400 font-semibold mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" />
            <span>Status:</span>
          </span>
          {(['all', 'pending_approval', 'active', 'suspended'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg font-bold capitalize whitespace-nowrap transition-colors cursor-pointer text-xs ${
                filterStatus === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {st === 'all'
                ? `All (${vendors.length})`
                : st === 'pending_approval'
                ? `Pending (${pendingCount})`
                : st === 'active'
                ? `Active (${activeCount})`
                : st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search store, owner, county..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-gray-400 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Vendors List Table */}
      {filteredVendors.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-xs text-gray-500 space-y-2">
          <Store className="w-8 h-8 mx-auto text-gray-300" />
          <p>No vendor stores match this filter.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs text-xs divide-y divide-gray-100">
          {filteredVendors.map((vendor) => {
            const isEditingComm = editingCommissionVendorId === vendor.id;

            return (
              <div key={vendor.id} className="p-4 sm:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                {/* Store Profile Column */}
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-extrabold text-sm text-slate-900">{vendor.storeName}</h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                        vendor.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : vendor.status === 'pending_approval'
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : 'bg-red-100 text-red-800 border-red-300'
                      }`}
                    >
                      {vendor.status === 'active'
                        ? 'Active (Authorized)'
                        : vendor.status === 'pending_approval'
                        ? 'Pending Staff Activation'
                        : 'Suspended'}
                    </span>
                    {vendor.isVerified && (
                      <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.2 rounded flex items-center gap-0.5">
                        <ShieldCheck className="w-3 h-3 text-blue-600" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-slate-600 text-[11px] pt-0.5">
                    <p className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>Owner: <strong>{vendor.ownerName}</strong></span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{vendor.ownerEmail}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{vendor.ownerPhone}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{vendor.storeAddress}, {vendor.subcounty} ({vendor.county})</span>
                    </p>
                  </div>

                  {vendor.description && (
                    <p className="text-[11px] text-gray-500 italic pt-0.5">{vendor.description}</p>
                  )}

                  {vendor.approvedBy && (
                    <p className="text-[10px] text-emerald-700 font-medium">
                      ✓ Activated by: {vendor.approvedBy} on {new Date(vendor.approvedAt || '').toLocaleDateString()}
                    </p>
                  )}
                </div>

                {/* Commission and Financial Column */}
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg min-w-[200px] space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 font-bold uppercase text-[10px]">Commission Rate:</span>
                    {isEditingComm ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={commissionRateInput}
                          onChange={(e) => setCommissionRateInput(Number(e.target.value))}
                          className="w-14 px-1.5 py-0.5 border border-amber-500 rounded text-center font-bold text-xs bg-white"
                        />
                        <span className="font-bold">%</span>
                        <button
                          type="button"
                          onClick={() => handleSaveCommission(vendor.id)}
                          className="bg-emerald-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-amber-900 bg-amber-100 px-2 py-0.5 rounded border border-amber-200">
                          {vendor.commissionRatePercent}%
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommissionVendorId(vendor.id);
                            setCommissionRateInput(vendor.commissionRatePercent || 10);
                          }}
                          className="text-blue-600 hover:text-blue-800 text-[10px] font-bold underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between text-slate-700 pt-1 border-t border-slate-200">
                    <span>Products Listed:</span>
                    <strong className="font-mono">{vendor.totalProducts || 0}</strong>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Gross Sales:</span>
                    <strong className="font-mono text-slate-900">{formatKSh(vendor.totalSalesRevenue || 0)}</strong>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-bold">
                    <span>Pending Payout:</span>
                    <strong className="font-mono">{formatKSh(vendor.netPayoutPending || 0)}</strong>
                  </div>
                </div>

                {/* Staff Actions Column */}
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2 w-full lg:w-auto self-stretch lg:self-center justify-center">
                  {vendor.status !== 'active' ? (
                    <button
                      type="button"
                      onClick={() => handleActivate(vendor)}
                      className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white px-3.5 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                      title="Activate store so merchant can upload products"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Activate Store</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSuspend(vendor)}
                      className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 px-3.5 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      title="Suspend merchant store"
                    >
                      <XCircle className="w-4 h-4 text-amber-700" />
                      <span>Suspend Store</span>
                    </button>
                  )}

                  {onDeleteVendor && (
                    pendingDeleteVendorId === vendor.id ? (
                      <div className="flex items-center justify-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteVendor(vendor.id);
                            setPendingDeleteVendorId(null);
                          }}
                          className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-1 rounded text-[11px] font-bold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteVendorId(null)}
                          className="bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteVendorId(vendor.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1.5 rounded text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
