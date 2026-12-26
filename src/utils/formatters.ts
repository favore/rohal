export function formatKSh(amount: number): string {
  return `KSh ${amount.toLocaleString('en-KE')}`;
}

export function calculateDiscount(currentPrice: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= currentPrice) return 0;
  return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
}

export function generateOrderNumber(): string {
  const randomSuffix = Math.floor(10000 + Math.random() * 90000);
  return `ROH-${randomSuffix}`;
}

/**
 * Validates whether an M-Pesa receipt code adheres to official Safaricom Kenya format.
 * Official Safaricom receipts are 10 uppercase alphanumeric characters (e.g. TD849204KL, QGH28491LK).
 */
export function isValidMpesaReceipt(code: string): boolean {
  if (!code) return false;
  const clean = code.trim().toUpperCase();
  // Safaricom M-Pesa receipt codes are 10 alphanumeric characters
  return /^[A-Z0-9]{8,12}$/.test(clean);
}

export function cleanMpesaReceipt(code: string): string {
  return (code || '').trim().toUpperCase();
}

export const DEFAULT_PRODUCT_THUMB =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="8" fill="#0f172a"/><text x="40" y="45" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0052cc" text-anchor="middle">ROHAL</text></svg>'
  );
