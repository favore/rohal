import { Coupon, CartItem } from '../types';

const COUPONS_STORAGE_KEY = 'rohal_store_coupons';

export const loadCoupons = (): Coupon[] => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(COUPONS_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read error
  }
  return [];
};

export const saveCoupons = (coupons: Coupon[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
  } catch {
    // ignore storage quota error
  }
};

export interface CouponValidationResult {
  isValid: boolean;
  message: string;
  discountAmount: number;
  coupon?: Coupon;
}

export const validateAndApplyCoupon = (
  code: string,
  subtotal: number,
  coupons: Coupon[],
  _cartItems: CartItem[] = []
): CouponValidationResult => {
  if (!code || !code.trim()) {
    return { isValid: false, message: 'Please enter a coupon code.', discountAmount: 0 };
  }

  const cleanCode = code.trim().toUpperCase();
  const coupon = coupons.find((c) => c.code.toUpperCase() === cleanCode);

  if (!coupon) {
    return {
      isValid: false,
      message: `Coupon code "${cleanCode}" is invalid or does not exist.`,
      discountAmount: 0,
    };
  }

  if (!coupon.active) {
    return {
      isValid: false,
      message: `Coupon "${cleanCode}" has been deactivated.`,
      discountAmount: 0,
    };
  }

  if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date()) {
    return {
      isValid: false,
      message: `Coupon "${cleanCode}" has expired.`,
      discountAmount: 0,
    };
  }

  if (coupon.usageLimit && coupon.timesUsed >= coupon.usageLimit) {
    return {
      isValid: false,
      message: `Coupon "${cleanCode}" usage limit has been reached.`,
      discountAmount: 0,
    };
  }

  if (coupon.minSpend && subtotal < coupon.minSpend) {
    return {
      isValid: false,
      message: `Minimum order spend of KSh ${coupon.minSpend.toLocaleString()} required for this coupon.`,
      discountAmount: 0,
    };
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = Math.min(coupon.discountValue, subtotal);
  }

  return {
    isValid: true,
    message: `Coupon "${cleanCode}" applied! Saved KSh ${discount.toLocaleString()}`,
    discountAmount: discount,
    coupon,
  };
};
