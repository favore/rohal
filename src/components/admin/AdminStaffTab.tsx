import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  UserCheck,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Lock,
  Key,
  Phone,
  Mail,
  Building,
  CheckCircle2,
  AlertCircle,
  Search,
  Server,
  Filter,
  User,
  KeyRound,
  ShieldAlert,
  BadgeCheck,
  ShieldX,
  Clock,
  Sparkles,
} from 'lucide-react';
import { StaffUser, UserRole } from '../../types';
import { updateStaffPasswordStandalone } from '../../utils/standaloneAuth';

interface AdminStaffTabProps {
  staffList: StaffUser[];
  onSaveStaff: (user: Partial<StaffUser> & { password?: string; isApproved?: boolean }) => void;
  onDeleteStaff: (id: string) => void;
  onApproveStaff?: (id: string) => void;
  onRejectStaff?: (id: string) => void;
  onUpdateStaffPassword?: (id: string, password: string) => void;
  currentStaffEmail?: string;
  isSaving?: boolean;
}

const AVAILABLE_PERMISSIONS = [
  { id: 'all', label: 'Super Admin Full Access (All Subsystems)' },
  { id: 'manage_inventory', label: 'Manage Inventory, Stock & Products' },
  { id: 'manage_orders', label: 'Process, Verify & Dispatch Orders' },
  { id: 'view_mpesa_transactions', label: 'View M-Pesa Receipts & Payment Audits' },
  { id: 'manage_cms', label: 'WordPress CMS Content, Themes & Layouts' },
  { id: 'manage_plugins', label: 'Install & Configure WordPress Plugins' },
  { id: 'manage_taxonomy', label: 'Catalog Categories, Brands & Specs' },
  { id: 'manage_promotions', label: 'Promotions, Vouchers & Flash Sales' },
  { id: 'manage_loyalty', label: 'Customer Loyalty Points & Rewards' },
  { id: 'manage_mpesa_api', label: 'Safaricom Daraja M-Pesa Gateways' },
  { id: 'manage_staff', label: 'Manage Staff & Create New Users' },
  { id: 'manage_users', label: 'User Directory & Permissions RBAC' },
];

const ROLE_CONFIGS: Record<
  UserRole,
  { label: string; badgeClass: string; defaultTitle: string; defaultPermissions: string[] }
> = {
  admin: {
    label: 'System Administrator',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-200',
    defaultTitle: 'Chief System Administrator',
    defaultPermissions: ['all'],
  },
  manager: {
    label: 'Store Operations Manager',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-200',
    defaultTitle: 'Eldoret Store Operations Manager',
    defaultPermissions: [
      'manage_orders',
      'view_mpesa_transactions',
      'manage_inventory',
      'manage_promotions',
      'manage_plugins',
    ],
  },
  editor: {
    label: 'Catalog & Content Editor',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    defaultTitle: 'Digital Catalog & SEO Editor',
    defaultPermissions: ['manage_inventory', 'manage_cms', 'manage_taxonomy'],
  },
  cashier: {
    label: 'POS & Dispatch Cashier',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    defaultTitle: 'Courier Dispatch Supervisor',
    defaultPermissions: ['manage_orders', 'view_mpesa_transactions'],
  },
  customer: {
    label: 'Verified Customer Account',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
    defaultTitle: 'Registered Rohal Customer',
    defaultPermissions: [],
  },
};

export const AdminStaffTab: React.FC<AdminStaffTabProps> = ({
  staffList,
  onSaveStaff,
  onDeleteStaff,
  onApproveStaff,
  onRejectStaff,
  onUpdateStaffPassword,
  currentStaffEmail,
  isSaving = false,
}) => {
  const [editingUser, setEditingUser] = useState<Partial<StaffUser> | null>(null);
  const [password, setPassword] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Password reset modal state
  const [passwordModalUser, setPasswordModalUser] = useState<StaffUser | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordStatusMsg, setPasswordStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Store Operations');
  const [role, setRole] = useState<UserRole>('manager');
  const [roleTitle, setRoleTitle] = useState('');
  const [permissions, setPermissions] = useState<string[]>(['manage_orders', 'manage_inventory']);
  const [isApprovedInput, setIsApprovedInput] = useState(true);

  const OWNER_EMAILS = ['info@rohal.co.ke', 'technologiesrohal@gmail.com'];
  const isOwnerEmail = (em?: string) => Boolean(em && OWNER_EMAILS.includes(em.toLowerCase().trim()));

  // Identify primary owners
  const ownerUsers = staffList.filter(
    (u) => u.isOwner || isOwnerEmail(u.email)
  );
  const ownerUser = ownerUsers[0];

  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    if (!roleTitle || Object.values(ROLE_CONFIGS).some((c) => c.defaultTitle === roleTitle)) {
      setRoleTitle(ROLE_CONFIGS[newRole].defaultTitle);
    }
    setPermissions(ROLE_CONFIGS[newRole].defaultPermissions);
  };

  const startEdit = (user: StaffUser) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone || '');
    setDepartment(user.department || 'Store Operations');
    setRole(user.role);
    setRoleTitle(user.roleTitle || ROLE_CONFIGS[user.role]?.defaultTitle || '');
    setPermissions(user.permissions || []);
    setIsApprovedInput(user.isApproved !== false && user.approvalStatus !== 'pending');
    setPassword('');
  };

  const cancelEdit = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPhone('');
    setDepartment('Store Operations');
    setRole('manager');
    setRoleTitle('');
    setPassword('');
    setIsApprovedInput(true);
    setPermissions(['manage_orders', 'manage_inventory']);
  };

  const togglePermission = (permId: string) => {
    if (permId === 'all') {
      setPermissions((prev) => (prev.includes('all') ? [] : ['all']));
      return;
    }
    setPermissions((prev) => {
      const withoutAll = prev.filter((p) => p !== 'all');
      return withoutAll.includes(permId)
        ? withoutAll.filter((p) => p !== permId)
        : [...withoutAll, permId];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email || !name) return;

    if (!editingUser?.id && (!password || password.trim().length < 6)) {
      setFormError('A password of at least 6 characters is strictly required when registering a new staff account.');
      return;
    }

    onSaveStaff({
      id: editingUser?.id,
      email: email.trim().toLowerCase(),
      name: name.trim(),
      phone: phone.trim(),
      department: department.trim(),
      role,
      roleTitle: roleTitle.trim() || ROLE_CONFIGS[role].defaultTitle,
      permissions,
      password: password ? password.trim() : undefined,
      isApproved: isApprovedInput,
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
    cancelEdit();
  };

  const handleRequestDelete = (id: string, userEmail: string) => {
    if (isOwnerEmail(userEmail)) {
      setActionNotice({
        text: 'Primary Super Administrator accounts (info@rohal.co.ke & technologiesrohal@gmail.com) are store owners and cannot be deleted.',
        isError: true,
      });
      setTimeout(() => setActionNotice(null), 5000);
      return;
    }
    if (userEmail.toLowerCase() === currentStaffEmail?.toLowerCase()) {
      setActionNotice({
        text: 'You cannot delete your currently active administrator session.',
        isError: true,
      });
      setTimeout(() => setActionNotice(null), 5000);
      return;
    }
    setPendingDeleteId(id);
  };

  const handleConfirmDelete = (id: string, userEmail: string) => {
    onDeleteStaff(id);
    setPendingDeleteId(null);
    setActionNotice({ text: `Staff account for ${userEmail} permanently removed.`, isError: false });
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleExecutePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalUser) return;
    if (!newPasswordInput || newPasswordInput.trim().length < 6) {
      setPasswordStatusMsg({ text: 'Password must be at least 6 characters long.', isError: true });
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordStatusMsg(null);

    try {
      if (onUpdateStaffPassword) {
        await onUpdateStaffPassword(passwordModalUser.id, newPasswordInput.trim());
      } else {
        await updateStaffPasswordStandalone(passwordModalUser.id, newPasswordInput.trim());
      }

      setPasswordStatusMsg({ text: `Password successfully updated for ${passwordModalUser.email}!`, isError: false });
      setTimeout(() => {
        setPasswordModalUser(null);
        setNewPasswordInput('');
        setPasswordStatusMsg(null);
      }, 1800);
    } catch (err: any) {
      setPasswordStatusMsg({ text: err.message || 'Failed to update password', isError: true });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Filter staff list
  const approvedCount = staffList.filter((u) => u.isApproved !== false && u.approvalStatus !== 'pending').length;
  const pendingCount = staffList.filter((u) => u.isApproved === false || u.approvalStatus === 'pending').length;

  const filteredStaff = staffList.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const isApprovedUser = u.isApproved !== false && u.approvalStatus !== 'pending';
    const matchesApproval =
      approvalFilter === 'all' ||
      (approvalFilter === 'approved' && isApprovedUser) ||
      (approvalFilter === 'pending' && !isApprovedUser);
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.department && u.department.toLowerCase().includes(q)) ||
      (u.roleTitle && u.roleTitle.toLowerCase().includes(q));
    return matchesRole && matchesApproval && matchesSearch;
  });

  return (
    <div id="admin-staff-tab" className="space-y-6 animate-fade-in text-slate-800">
      {/* 1. PRIMARY SUPER ADMINISTRATOR & STORE OWNER SHOWCASE BANNER */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-5 sm:p-6 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-36 h-36 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-xs">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>Primary Store Owner &amp; Super Admin</span>
              </span>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Permanent &amp; Verified</span>
              </span>
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2 flex-wrap">
                <span>info@rohal.co.ke</span>
                <span className="text-slate-400 font-normal">&amp;</span>
                <span>technologiesrohal@gmail.com</span>
                <BadgeCheck className="w-5 h-5 text-blue-400" />
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Designated Super Administrators and store controllers. Outsiders and newly registered accounts are held in the approval queue until you explicitly authorize them.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap flex-shrink-0">
            {ownerUsers.map((owner) => (
              <button
                key={owner.id}
                type="button"
                onClick={() => {
                  setPasswordModalUser(owner);
                  setNewPasswordInput('');
                  setPasswordStatusMsg(null);
                }}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                <span>Password ({owner.email.includes('@gmail.com') ? 'Gmail' : 'info@'})</span>
              </button>
            ))}

            {!editingUser && (
              <button
                type="button"
                onClick={() => {
                  setEditingUser({ id: undefined });
                  setName('');
                  setEmail('');
                  setPhone('');
                  setDepartment('Store Operations');
                  handleRoleChange('manager');
                  setPassword('');
                  setIsApprovedInput(true);
                }}
                className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Approved Staff</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. PENDING APPROVAL QUEUE ALERT BANNER */}
      {pendingCount > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 text-amber-950 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 bg-amber-200/70 text-amber-900 rounded-lg flex-shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-amber-950 flex items-center gap-2">
                <span>{pendingCount} Staff Account{pendingCount > 1 ? 's' : ''} Awaiting Your Approval</span>
                <span className="bg-amber-200 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-full">
                  Action Required
                </span>
              </h4>
              <p className="text-xs text-amber-800 mt-0.5">
                Outsiders and unapproved staff cannot sign in to the store console. Review their identity below and click <strong>Approve</strong> to grant access.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setApprovalFilter('pending')}
            className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg shadow-xs cursor-pointer flex-shrink-0"
          >
            Filter Pending Queue ({pendingCount})
          </button>
        </div>
      )}

      {/* 3. FILTER TABS & SEARCH BAR */}
      <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Approval filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
            <span className="text-gray-400 mr-1 flex items-center gap-1 font-semibold text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Status:</span>
            </span>
            <button
              type="button"
              onClick={() => setApprovalFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer text-xs ${
                approvalFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All ({staffList.length})
            </button>
            <button
              type="button"
              onClick={() => setApprovalFilter('approved')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer text-xs flex items-center gap-1.5 ${
                approvalFilter === 'approved'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approved ({approvedCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setApprovalFilter('pending')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer text-xs flex items-center gap-1.5 ${
                approvalFilter === 'pending'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pending Approval ({pendingCount})</span>
            </button>
          </div>

          {/* Search bar */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, role..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-gray-400 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Secondary role filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-gray-100 text-xs">
          <span className="text-gray-400 mr-1 flex items-center gap-1 font-semibold text-[11px]">
            <Filter className="w-3 h-3" />
            <span>Role:</span>
          </span>
          {['all', 'admin', 'manager', 'editor', 'cashier'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-2.5 py-1 rounded-md font-semibold capitalize whitespace-nowrap transition-colors cursor-pointer text-[11px] ${
                roleFilter === r
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Action Notice Banner */}
      {actionNotice && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            actionNotice.isError
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{actionNotice.text}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4. ADD / EDIT USER FORM */}
      {editingUser && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border-2 border-blue-500 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4 animate-fade-in"
        >
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-blue-600" />
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                  {editingUser.id ? `Edit Account (${editingUser.email})` : 'Create New Authorized Staff Account'}
                </h4>
                <p className="text-[11px] text-gray-500">
                  Direct browser &amp; Cloud Firestore persistence. Outsiders cannot login unless approved by the administrator.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={cancelEdit}
              className="text-gray-400 hover:text-slate-900 p-1 rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label className="block text-gray-700 font-bold mb-1">Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Kamau"
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1">Official Email Address *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isOwnerEmail(editingUser.email)}
                placeholder="staff@rohal.co.ke"
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100 disabled:text-gray-500"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1">Role Type (RBAC) *</label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                disabled={isOwnerEmail(editingUser.email)}
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none font-medium disabled:bg-gray-100"
              >
                <option value="admin">Administrator (Super User / Full Control)</option>
                <option value="manager">Manager (Store, Inventory, Orders &amp; Plugins)</option>
                <option value="editor">Editor (Products, CMS &amp; Taxonomy)</option>
                <option value="cashier">Cashier (Orders, Payments &amp; Dispatch)</option>
                <option value="customer">Customer (Verified User Account)</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1">Phone Number (Kenyan Format)</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+254 7XX XXX XXX"
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1">Department / Branch</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Eldoret Retail &amp; Logistics"
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1">Official Job Title</label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Logistics Supervisor"
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-gray-700 font-bold mb-1">
                Password {editingUser.id ? '(Leave blank to keep current password)' : '* (Strict minimum 6 characters)'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder={editingUser.id ? '••••••••' : 'Enter a strong password (min 6 characters)'}
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                required={!editingUser.id}
              />
              <p className="text-[10px] text-gray-500 mt-1">
                Zero dummy passwords: Every account must have an authentic password explicitly assigned by you.
              </p>
            </div>

            {/* Approval toggle */}
            <div className="sm:col-span-2 lg:col-span-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isApprovedInput}
                  onChange={(e) => setIsApprovedInput(e.target.checked)}
                  disabled={isOwnerEmail(editingUser.email)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <div>
                  <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Administrator Approval Status (Allow Immediate Login)</span>
                  </span>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    When unchecked, this account is placed in the "Pending Approval" queue and the security gateway will block any login attempt until approved.
                  </p>
                </div>
              </label>
            </div>

            {/* Granular Permissions */}
            <div className="sm:col-span-2 lg:col-span-3 pt-2">
              <label className="block text-gray-700 font-bold mb-1.5 flex items-center justify-between">
                <span>Assigned RBAC Permissions</span>
                <span className="text-[11px] text-gray-500 font-normal">
                  {permissions.includes('all') ? 'Full System Access' : `${permissions.length} selected`}
                </span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                {AVAILABLE_PERMISSIONS.map((perm) => (
                  <label
                    key={perm.id}
                    className="flex items-center gap-2 cursor-pointer text-xs p-1 rounded hover:bg-white transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={permissions.includes(perm.id) || permissions.includes('all')}
                      disabled={permissions.includes('all') && perm.id !== 'all'}
                      onChange={() => togglePermission(perm.id)}
                      className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                    />
                    <span className="text-gray-700 font-medium">{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={cancelEdit}
              className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="bg-[#0052cc] hover:bg-[#0747a6] text-white font-bold px-5 py-2 rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>{editingUser.id ? 'Save Changes' : 'Create & Persist User'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 5. STAFF ACCOUNTS DIRECTORY */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs divide-y divide-gray-100">
        {filteredStaff.length === 0 ? (
          <div className="p-12 text-center text-gray-500 text-xs">
            No user accounts found matching your filter criteria.
          </div>
        ) : (
          filteredStaff.map((user) => {
            const isOwner = user.isOwner || isOwnerEmail(user.email);
            const isApproved = user.isApproved !== false && user.approvalStatus !== 'pending';
            const isPending = user.isApproved === false || user.approvalStatus === 'pending';
            const isRejected = user.approvalStatus === 'rejected';

            return (
              <div
                key={user.id}
                className={`p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                  isOwner
                    ? 'bg-purple-50/30 hover:bg-purple-50/50'
                    : isPending
                    ? 'bg-amber-50/40 hover:bg-amber-50/60'
                    : 'hover:bg-gray-50/70'
                }`}
              >
                <div className="space-y-2 min-w-0 flex-1">
                  {/* Name and Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-sm sm:text-base">{user.name}</span>

                    {/* Owner Badge */}
                    {isOwner ? (
                      <span className="bg-purple-100 text-purple-900 border border-purple-300 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                        <BadgeCheck className="w-3.5 h-3.5 text-purple-700" />
                        <span>Store Owner &amp; Super Admin</span>
                      </span>
                    ) : (
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border ${
                          ROLE_CONFIGS[user.role]?.badgeClass || 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {user.role}
                      </span>
                    )}

                    {/* Approval Status Badge */}
                    {isOwner ? (
                      <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Approved</span>
                      </span>
                    ) : isPending ? (
                      <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span>Pending Approval</span>
                      </span>
                    ) : isRejected ? (
                      <span className="bg-rose-100 text-rose-900 border border-rose-300 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <ShieldX className="w-3 h-3 text-rose-600" />
                        <span>Suspended / Rejected</span>
                      </span>
                    ) : (
                      <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Approved</span>
                      </span>
                    )}

                    {user.email.toLowerCase() === currentStaffEmail?.toLowerCase() && (
                      <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-300">
                        Your Active Session
                      </span>
                    )}

                    {user.department && (
                      <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded">
                        {user.department}
                      </span>
                    )}
                  </div>

                  {/* Contact Info & Title */}
                  <div className="flex flex-wrap items-center gap-3 text-gray-600 text-xs">
                    <span className="flex items-center gap-1.5 text-slate-800 font-medium">
                      <Mail className="w-3.5 h-3.5 text-gray-400" />
                      {user.email}
                    </span>
                    {user.phone && (
                      <span className="flex items-center gap-1.5 text-gray-600">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        {user.phone}
                      </span>
                    )}
                    <span className="text-gray-300">•</span>
                    <span className="text-gray-600 font-medium">{user.roleTitle || ROLE_CONFIGS[user.role]?.defaultTitle}</span>
                  </div>

                  {/* Permissions tags */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {(user.permissions || []).map((p) => (
                      <span
                        key={p}
                        className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded font-mono"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 flex-wrap md:flex-nowrap flex-shrink-0 self-start md:self-center pt-2 md:pt-0">
                  {/* Approval Actions for non-owners */}
                  {!isOwner && isPending && (
                    <button
                      type="button"
                      onClick={() => onApproveStaff && onApproveStaff(user.id)}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Approve access to store console"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve Access</span>
                    </button>
                  )}

                  {!isOwner && isApproved && (
                    <button
                      type="button"
                      onClick={() => onRejectStaff && onRejectStaff(user.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      title="Suspend account access"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Suspend</span>
                    </button>
                  )}

                  {/* Password update button */}
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordModalUser(user);
                      setNewPasswordInput('');
                      setPasswordStatusMsg(null);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                    title="Change or reset password"
                  >
                    <Key className="w-3.5 h-3.5 text-slate-500" />
                    <span>Password</span>
                  </button>

                  {/* Edit button */}
                  <button
                    type="button"
                    onClick={() => startEdit(user)}
                    className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    title="Edit user details"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  {/* Delete button (forbidden for store owner and current session) */}
                  {!isOwner && (
                    pendingDeleteId === user.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(user.id, user.email)}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRequestDelete(user.id, user.email)}
                        disabled={user.email.toLowerCase() === currentStaffEmail?.toLowerCase()}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                        title="Delete user account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 6. PASSWORD CHANGE MODAL */}
      {passwordModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/20 text-blue-300 rounded-lg">
                  <KeyRound className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Update Account Password</h3>
                  <p className="text-[11px] text-gray-300">{passwordModalUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalUser(null)}
                className="text-gray-400 hover:text-white p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecutePasswordChange} className="p-5 space-y-4">
              {passwordStatusMsg && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-start gap-2 ${
                    passwordStatusMsg.isError
                      ? 'bg-rose-50 border border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  }`}
                >
                  {passwordStatusMsg.isError ? (
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  )}
                  <span>{passwordStatusMsg.text}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  New Password * (Min 6 characters)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Enter new authentic password"
                    autoComplete="new-password"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono"
                  />
                </div>
                <p className="text-[11px] text-gray-500 mt-1">
                  Once updated, the server requires this new password immediately for all future sign-in sessions.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalUser(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-50 text-white font-bold px-4 py-2 rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  {isUpdatingPassword ? (
                    <span>Updating...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Update Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
