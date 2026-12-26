import { Review, Product } from '../types';

const HELPFUL_VOTES_KEY = 'rohal_review_helpful_votes_v1';

export function getDefaultReviewsForProduct(product: Product): Review[] {
  if (product.reviews && Array.isArray(product.reviews) && product.reviews.length > 0) {
    return product.reviews.filter(
      (r) => r.moderationStatus !== 'rejected' && r.moderationStatus !== 'pending'
    );
  }

  return [];
}

export function getAllProductReviewsForAdmin(product: Product): Review[] {
  if (product.reviews && Array.isArray(product.reviews)) {
    return product.reviews;
  }
  return [];
}

export function getStoredHelpfulVotes(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(HELPFUL_VOTES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveStoredHelpfulVote(reviewId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getStoredHelpfulVotes();
    existing[reviewId] = true;
    localStorage.setItem(HELPFUL_VOTES_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}

export interface ProductReviewSummary {
  averageRating: number;
  totalReviews: number;
  verifiedCount: number;
  fiveStarPercent: number;
  reviews: Review[];
  featuredReview: Review | null;
}

export function getProductRatingWithReviews(product: Product): ProductReviewSummary {
  const reviews = getDefaultReviewsForProduct(product);
  const customReviewsExist = Boolean(reviews.length > 0);

  const computedFromReviews =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1))
      : product.rating || 0;

  const averageRating = customReviewsExist
    ? computedFromReviews
    : typeof product.rating === 'number' && product.rating > 0
      ? Number(product.rating.toFixed(1))
      : computedFromReviews;

  const totalReviews = reviews.length > 0 ? reviews.length : product.reviewsCount || 0;
  const verifiedCount = reviews.filter((r) => r.verifiedPurchase).length;
  const fiveStarCount = reviews.filter((r) => Math.round(r.rating) === 5).length;
  const fiveStarPercent =
    reviews.length > 0 ? Math.round((fiveStarCount / reviews.length) * 100) : 0;

  const sortedByRating = [...reviews].sort((a, b) => b.rating - a.rating);
  const featuredReview = sortedByRating.length > 0 ? sortedByRating[0] : null;

  return {
    averageRating,
    totalReviews,
    verifiedCount,
    fiveStarPercent,
    reviews,
    featuredReview,
  };
}
