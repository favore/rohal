import { collection, doc, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { StaffUser } from '../types';

const STAFF_RECORDS_KEY = 'rohal_staff_records_v1';
const STAFF_TOKEN_KEY = 'rohal_staff_token';
const STAFF_SESSION_KEY = 'rohal_staff_session_v1';

export interface StoredStaffRecord {
  user: StaffUser;
  passwordDigest: string; // format: "<salt>:<sha256_hex>"
}

const DEFAULT_OWNER_DIGEST =
  'rohal_v1_owner:f472a08d7481ba4ab307891bc2ff9a897b1cf5e8bfe8eb67c8b917635ca6d049';

const SEEDED_STAFF_RECORDS: Record<string, StoredStaffRecord> = {
  'info@rohal.co.ke': {
    passwordDigest: DEFAULT_OWNER_DIGEST,
    user: {
      id: 'staff-owner-01',
      email: 'info@rohal.co.ke',
      name: 'Rohal Technologies (Primary Super Admin)',
      role: 'admin',
      roleTitle: 'Primary Super Administrator & Store Owner',
      phone: '+254 735 576 324',
      department: 'Executive Store Administration',
      permissions: [
        'all',
        'manage_cms',
        'manage_themes',
        'manage_plugins',
        'manage_mpesa_api',
        'manage_orders',
        'manage_inventory',
        'manage_taxonomy',
        'manage_promotions',
        'manage_loyalty',
        'manage_staff',
        'manage_users',
      ],
      createdAt: '2025-01-01T00:00:00.000Z',
      isActive: true,
      isApproved: true,
      approvalStatus: 'approved',
      isOwner: true,
      approvedBy: 'system_root',
      approvedAt: '2025-01-01T00:00:00.000Z',
    },
  },
  'technologiesrohal@gmail.com': {
    passwordDigest: DEFAULT_OWNER_DIGEST,
    user: {
      id: 'staff-owner-02',
      email: 'technologiesrohal@gmail.com',
      name: 'Rohal Technologies Gmail (Super Admin & Owner)',
      role: 'admin',
      roleTitle: 'Store Owner & Super Administrator (Gmail)',
      phone: '+254 791 972 139',
      department: 'Executive Store Administration',
      permissions: [
        'all',
        'manage_cms',
        'manage_themes',
        'manage_plugins',
        'manage_mpesa_api',
        'manage_orders',
        'manage_inventory',
        'manage_taxonomy',
        'manage_promotions',
        'manage_loyalty',
        'manage_staff',
        'manage_users',
      ],
      createdAt: '2025-01-01T00:00:00.000Z',
      isActive: true,
      isApproved: true,
      approvalStatus: 'approved',
      isOwner: true,
      approvedBy: 'system_root',
      approvedAt: '2025-01-01T00:00:00.000Z',
    },
  },
};

export async function hashPasswordWithSalt(password: string, customSalt?: string): Promise<string> {
  const salt = customSalt || `rhl_${Math.random().toString(36).slice(2, 10)}`;
  const raw = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(raw);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `${salt}:${hashHex}`;
  }
  throw new Error('Web Crypto API is unavailable in this browser.');
}

async function verifyPasswordDigest(password: string, storedDigest: string): Promise<boolean> {
  if (!storedDigest || !storedDigest.includes(':')) return false;
  const [salt, expectedHex] = storedDigest.split(':');
  if (!salt || !expectedHex) return false;
  const computed = await hashPasswordWithSalt(password, salt);
  return computed === storedDigest;
}

function loadStaffRecordMap(): Record<string, StoredStaffRecord> {
  const base: Record<string, StoredStaffRecord> = { ...SEEDED_STAFF_RECORDS };
  if (typeof window === 'undefined') return base;
  try {
    const raw = localStorage.getItem(STAFF_RECORDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, StoredStaffRecord>;
      if (parsed && typeof parsed === 'object') {
        for (const [email, rec] of Object.entries(parsed)) {
          const norm = email.toLowerCase().trim();
          if (norm === 'admin@rohal.co.ke' || norm === 'sanukinstitute@gmail.com') continue;
          if (rec?.user && rec?.passwordDigest) {
            base[norm] = rec;
          }
        }
      }
    }
  } catch {
    // keep base
  }
  // Ensure owners always maintain approved owner flags
  Object.keys(SEEDED_STAFF_RECORDS).forEach((ownerEmail) => {
    if (base[ownerEmail]) {
      base[ownerEmail].user = {
        ...base[ownerEmail].user,
        isOwner: true,
        isApproved: true,
        approvalStatus: 'approved',
        role: 'admin',
      };
    }
  });
  return base;
}

function saveStaffRecordMap(map: Record<string, StoredStaffRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STAFF_RECORDS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export async function syncStaffFromCloud(): Promise<StaffUser[]> {
  const map = loadStaffRecordMap();
  try {
    const snap = await getDocs(collection(db, 'staff'));
    snap.forEach((docSnap) => {
      const data = docSnap.data() as StoredStaffRecord;
      if (data?.user?.email && data?.passwordDigest) {
        const key = data.user.email.toLowerCase().trim();
        if (key !== 'admin@rohal.co.ke' && key !== 'sanukinstitute@gmail.com') {
          map[key] = data;
        }
      }
    });
    saveStaffRecordMap(map);
  } catch {
    // local storage remains source if offline
  }
  return Object.values(map).map((r) => r.user);
}

export function getStaffUsersList(): StaffUser[] {
  return Object.values(loadStaffRecordMap()).map((r) => r.user);
}

export async function authenticateStaffStandalone(
  email: string,
  password: string
): Promise<{
  success: boolean;
  token?: string;
  user?: StaffUser;
  error?: string;
  isPendingApproval?: boolean;
}> {
  await syncStaffFromCloud();
  const normalizedEmail = email.trim().toLowerCase();
  const map = loadStaffRecordMap();
  const record = map[normalizedEmail];

  if (!record) {
    return {
      success: false,
      error: 'Invalid credentials. Access is strictly restricted to authorized personnel.',
    };
  }

  const valid = await verifyPasswordDigest(password, record.passwordDigest);
  if (!valid) {
    return {
      success: false,
      error: 'Invalid credentials. Access is strictly restricted to authorized personnel.',
    };
  }

  if (record.user.isApproved === false || record.user.approvalStatus === 'pending') {
    return {
      success: false,
      isPendingApproval: true,
      error:
        'Account pending administrator approval. Authorized accounts must be approved by info@rohal.co.ke or technologiesrohal@gmail.com.',
    };
  }

  if (record.user.isActive === false || record.user.approvalStatus === 'rejected') {
    return {
      success: false,
      error:
        'This account has been deactivated. Contact the Primary Super Administrator (info@rohal.co.ke / technologiesrohal@gmail.com).',
    };
  }

  const updatedUser: StaffUser = {
    ...record.user,
    lastLogin: new Date().toISOString(),
  };
  map[normalizedEmail] = { ...record, user: updatedUser };
  saveStaffRecordMap(map);

  const token = `rhl_auth_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  try {
    sessionStorage.setItem(STAFF_TOKEN_KEY, token);
    sessionStorage.setItem(STAFF_SESSION_KEY, JSON.stringify({ token, email: normalizedEmail, expiresAt }));
  } catch {
    // ignore
  }

  return { success: true, token, user: updatedUser };
}

export function getActiveStaffSession(): { token: string; user: StaffUser } | null {
  if (typeof window === 'undefined') return null;
  try {
    localStorage.removeItem('rohal_staff_user');
    const raw = sessionStorage.getItem(STAFF_SESSION_KEY);
    const token = sessionStorage.getItem(STAFF_TOKEN_KEY);
    if (!raw || !token) return null;
    const parsed = JSON.parse(raw) as { token: string; email: string; expiresAt: number };
    if (!parsed || parsed.token !== token || parsed.expiresAt <= Date.now()) {
      sessionStorage.removeItem(STAFF_SESSION_KEY);
      sessionStorage.removeItem(STAFF_TOKEN_KEY);
      return null;
    }
    const map = loadStaffRecordMap();
    const record = map[parsed.email.toLowerCase()];
    if (!record || record.user.isActive === false || record.user.isApproved === false) {
      return null;
    }
    return { token, user: record.user };
  } catch {
    return null;
  }
}

export function logoutStaffStandalone(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(STAFF_TOKEN_KEY);
    sessionStorage.removeItem(STAFF_SESSION_KEY);
    localStorage.removeItem(STAFF_TOKEN_KEY);
    localStorage.removeItem('rohal_staff_user');
  } catch {
    // ignore
  }
}

export async function saveStaffMemberStandalone(
  payload: Partial<StaffUser> & { password?: string }
): Promise<{ user: StaffUser; staffList: StaffUser[] }> {
  const map = loadStaffRecordMap();
  const cleanEmail = (payload.email || '').trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Staff email address is required.');
  }

  const existing = map[cleanEmail];
  let digest = existing?.passwordDigest;
  if (payload.password && payload.password.trim().length >= 6) {
    digest = await hashPasswordWithSalt(payload.password.trim());
  } else if (!digest) {
    throw new Error('Password (minimum 6 characters) is required when creating a new staff account.');
  }

  const isOwner = Boolean(existing?.user?.isOwner || SEEDED_STAFF_RECORDS[cleanEmail]);
  const user: StaffUser = {
    id: existing?.user?.id || payload.id || `staff-${Date.now()}`,
    email: cleanEmail,
    name: payload.name?.trim() || existing?.user?.name || cleanEmail.split('@')[0],
    role: isOwner ? 'admin' : payload.role || existing?.user?.role || 'editor',
    roleTitle: payload.roleTitle?.trim() || existing?.user?.roleTitle || 'Store Staff',
    phone: payload.phone?.trim() || existing?.user?.phone || '+254 700 000 000',
    department: payload.department || existing?.user?.department || 'Operations',
    permissions: payload.permissions || existing?.user?.permissions || ['manage_orders', 'manage_inventory'],
    createdAt: existing?.user?.createdAt || new Date().toISOString(),
    lastLogin: existing?.user?.lastLogin,
    isActive: payload.isActive ?? existing?.user?.isActive ?? true,
    isApproved: isOwner ? true : (payload.isApproved ?? existing?.user?.isApproved ?? true),
    approvalStatus: isOwner
      ? 'approved'
      : (payload.approvalStatus || existing?.user?.approvalStatus || 'approved'),
    isOwner,
  };

  map[cleanEmail] = { user, passwordDigest: digest };
  saveStaffRecordMap(map);
  setDoc(doc(db, 'staff', user.id), map[cleanEmail], { merge: true }).catch(() => {});

  return { user, staffList: Object.values(map).map((r) => r.user) };
}

export function deleteStaffMemberStandalone(id: string): StaffUser[] {
  const map = loadStaffRecordMap();
  for (const [email, rec] of Object.entries(map)) {
    if (rec.user.id === id && !rec.user.isOwner) {
      delete map[email];
      deleteDoc(doc(db, 'staff', id)).catch(() => {});
      break;
    }
  }
  saveStaffRecordMap(map);
  return Object.values(map).map((r) => r.user);
}

export function updateStaffApprovalStandalone(
  id: string,
  approved: boolean,
  approverName: string
): { updatedUser: StaffUser | null; staffList: StaffUser[] } {
  const map = loadStaffRecordMap();
  let updatedUser: StaffUser | null = null;
  for (const [email, rec] of Object.entries(map)) {
    if (rec.user.id === id) {
      updatedUser = {
        ...rec.user,
        isApproved: approved,
        isActive: approved,
        approvalStatus: approved ? 'approved' : 'rejected',
        approvedBy: approverName,
        approvedAt: new Date().toISOString(),
      };
      map[email] = { ...rec, user: updatedUser };
      setDoc(doc(db, 'staff', updatedUser.id), map[email], { merge: true }).catch(() => {});
      break;
    }
  }
  saveStaffRecordMap(map);
  return { updatedUser, staffList: Object.values(map).map((r) => r.user) };
}

export async function updateStaffPasswordStandalone(id: string, newPassword: string): Promise<boolean> {
  if (!newPassword || newPassword.trim().length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }
  const map = loadStaffRecordMap();
  for (const [email, rec] of Object.entries(map)) {
    if (rec.user.id === id) {
      const digest = await hashPasswordWithSalt(newPassword.trim());
      map[email] = { ...rec, passwordDigest: digest };
      saveStaffRecordMap(map);
      setDoc(doc(db, 'staff', rec.user.id), map[email], { merge: true }).catch(() => {});
      return true;
    }
  }
  return false;
}
