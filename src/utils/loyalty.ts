import { LoyaltyAccount, LoyaltyTransaction, LoyaltyConfig } from '../types';

export const DEFAULT_KSH_PER_POINT = 100;
export const DEFAULT_DISCOUNT_PER_POINT = 1;

export const STORAGE_KEY_LOYALTY = 'rohal_loyalty_account_v1';
export const STORAGE_KEY_LOYALTY_CONFIG = 'rohal_loyalty_config_v1';

/**
 * Calculates the number of loyalty points earned for a given spend amount.
 */
export function calculateEarnedPoints(amountSpent: number, config?: Partial<LoyaltyConfig>): number {
  if (!amountSpent || amountSpent <= 0 || isNaN(amountSpent)) return 0;
  const rate = config?.kshPerPoint || DEFAULT_KSH_PER_POINT;
  return Math.floor(amountSpent / rate);
}

/**
 * Calculates how much more KSh is needed to reach the next loyalty point.
 */
export function calculateKShToNextPoint(amountSpent: number, config?: Partial<LoyaltyConfig>): number {
  const rate = config?.kshPerPoint || DEFAULT_KSH_PER_POINT;
  if (!amountSpent || amountSpent <= 0) return rate;
  const remainder = amountSpent % rate;
  return remainder === 0 ? 0 : rate - remainder;
}

/**
 * Calculates monetary discount in KSh for a given number of points.
 */
export function calculatePointsDiscount(points: number, config?: Partial<LoyaltyConfig>): number {
  if (!points || points <= 0 || isNaN(points)) return 0;
  const value = config?.discountPerPoint || DEFAULT_DISCOUNT_PER_POINT;
  return points * value;
}

/**
 * Initial genuine account starting with 0 points.
 * Points are earned strictly through authentic completed orders.
 */
export const DEFAULT_LOYALTY_ACCOUNT: LoyaltyAccount = {
  pointsBalance: 0,
  lifetimeEarned: 0,
  lifetimeRedeemed: 0,
  history: [],
};

/**
 * Loads the loyalty account from localStorage, strictly validating and purging
 * any legacy unearned demo/welcome points (such as synthetic 250 or 456 point balances).
 */
export function getLoyaltyAccount(): LoyaltyAccount {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOYALTY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const rawHistory: LoyaltyTransaction[] = Array.isArray(parsed.history) ? parsed.history : [];
        // Filter out legacy synthetic welcome rewards or unverified demo transactions
        const genuineHistory = rawHistory.filter(
          (tx) =>
            tx.id !== 'tx-welcome' &&
            !tx.description?.includes('Welcome Reward') &&
            !tx.id?.startsWith('tx-demo')
        );

        // Calculate authentic balance strictly from genuine completed order transactions
        let calculatedBalance = 0;
        let calculatedLifetimeEarned = 0;
        let calculatedLifetimeRedeemed = 0;

        for (const tx of genuineHistory) {
          if (tx.points > 0) {
            calculatedBalance += tx.points;
            calculatedLifetimeEarned += tx.points;
          } else {
            calculatedBalance += tx.points; // deduction
            calculatedLifetimeRedeemed += Math.abs(tx.points);
          }
        }

        const cleanAccount: LoyaltyAccount = {
          pointsBalance: Math.max(0, calculatedBalance),
          lifetimeEarned: calculatedLifetimeEarned,
          lifetimeRedeemed: calculatedLifetimeRedeemed,
          history: genuineHistory,
        };

        // If dirty unearned legacy points existed, overwrite with clean genuine state
        if (cleanAccount.pointsBalance !== parsed.pointsBalance || genuineHistory.length !== rawHistory.length) {
          saveLoyaltyAccount(cleanAccount);
        }

        return cleanAccount;
      }
    }
  } catch (err) {
    console.error('Error loading loyalty account:', err);
  }
  return DEFAULT_LOYALTY_ACCOUNT;
}

/**
 * Persists the loyalty account into localStorage.
 */
export function saveLoyaltyAccount(account: LoyaltyAccount): void {
  try {
    localStorage.setItem(STORAGE_KEY_LOYALTY, JSON.stringify(account));
  } catch (err) {
    console.error('Error saving loyalty account:', err);
  }
}

/**
 * Records an order transaction, deducting any redeemed points and awarding newly earned points.
 */
export function processOrderLoyalty(
  currentAccount: LoyaltyAccount,
  orderNumber: string,
  totalPaid: number,
  pointsRedeemed: number,
  config?: Partial<LoyaltyConfig>
): {
  updatedAccount: LoyaltyAccount;
  pointsEarned: number;
  pointsRedeemed: number;
  discountApplied: number;
} {
  const pointsEarned = calculateEarnedPoints(totalPaid, config);
  const validRedeemed = Math.min(Math.max(0, pointsRedeemed), currentAccount.pointsBalance);
  const discountApplied = calculatePointsDiscount(validRedeemed, config);

  const nowFormatted = new Date().toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const newHistory: LoyaltyTransaction[] = [...currentAccount.history];

  if (validRedeemed > 0) {
    newHistory.unshift({
      id: `tx-red-${Date.now()}`,
      date: nowFormatted,
      type: 'redeemed',
      points: -validRedeemed,
      orderNumber,
      amountKSh: discountApplied,
      description: `Redeemed ${validRedeemed} points for discount on Order #${orderNumber}`,
    });
  }

  if (pointsEarned > 0) {
    newHistory.unshift({
      id: `tx-earn-${Date.now()}`,
      date: nowFormatted,
      type: 'earned',
      points: pointsEarned,
      orderNumber,
      amountKSh: totalPaid,
      description: `Earned ${pointsEarned} points from Order #${orderNumber}`,
    });
  }

  const updatedBalance = Math.max(0, currentAccount.pointsBalance - validRedeemed + pointsEarned);

  const updatedAccount: LoyaltyAccount = {
    pointsBalance: updatedBalance,
    lifetimeEarned: currentAccount.lifetimeEarned + pointsEarned,
    lifetimeRedeemed: currentAccount.lifetimeRedeemed + validRedeemed,
    history: newHistory,
  };

  saveLoyaltyAccount(updatedAccount);

  return {
    updatedAccount,
    pointsEarned,
    pointsRedeemed: validRedeemed,
    discountApplied,
  };
}
