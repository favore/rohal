import React, { useState, useMemo } from 'react';
import {
  Star,
  CheckCircle2,
  ThumbsUp,
  MessageSquarePlus,
  Filter,
  User,
  MapPin,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
} from 'lucide-react';
import { Product, Review } from '../types';
import { ReviewsPluginConfig } from '../utils/pluginBridge';
import { getStoredHelpfulVotes, saveStoredHelpfulVote } from '../utils/reviews';

interface ProductReviewsSectionProps {
  product: Product;
  reviews: Review[];
  reviewsConfig?: ReviewsPluginConfig;
  onAddReview: (
    productId: string,
    review: {
      author: string;
      location: string;
      rating: number;
      comment: string;
      verifiedPurchase: boolean;
    }
  ) => void;
}

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  product,
  reviews,
  reviewsConfig,
  onAddReview,
}) => {
  // Form visibility state
  const [isFormOpen, setIsFormOpen] = useState(false);

  // New review form fields
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState('');
  const [location, setLocation] = useState('Eldoret');
  const [comment, setComment] = useState('');
  const [verifiedPurchase, setVerifiedPurchase] = useState(
    reviewsConfig?.requireVerifiedBadge !== false
  );

  // Validation & UI feedback state
  const [formError, setFormError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [helpfulCounts, setHelpfulCounts] = useState<Record<string, number>>({});
  const [votedReviews, setVotedReviews] = useState<Record<string, boolean>>(() =>
    getStoredHelpfulVotes()
  );

  // Filtering & Sorting
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');

  const isReviewsEnabled = reviewsConfig ? reviewsConfig.enabled !== false : true;
  const allowNewReviews = reviewsConfig ? reviewsConfig.allowNewReviews !== false : true;
  const minCommentLength = reviewsConfig?.minCommentLength || 10;
  const showLocationTag = reviewsConfig ? reviewsConfig.showLocationTag !== false : true;
  const enableHelpfulVotes = reviewsConfig ? reviewsConfig.enableHelpfulVotes !== false : true;
  const requiresModeration = reviewsConfig?.moderationMode === 'require_approval';

  if (!isReviewsEnabled) {
    return (
      <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-1.5">
        <p className="text-sm font-bold text-slate-800">Customer Reviews Module Paused</p>
        <p className="text-xs text-slate-500">
          Enable a customer reviews plugin in Admin &rarr; Plugins to collect and display verified product reviews.
        </p>
      </div>
    );
  }

  // Rating labels description
  const ratingLabels: Record<number, string> = {
    1: 'Poor - Not satisfied',
    2: 'Fair - Below expectations',
    3: 'Good - Met expectations',
    4: 'Very Good - Satisfied with purchase',
    5: 'Excellent - Highly recommended',
  };

  // Compute breakdown statistics
  const stats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        total: 0,
        average: 0,
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        percentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      };
    }

    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;

    reviews.forEach((r) => {
      const star = Math.min(Math.max(Math.round(r.rating || 5), 1), 5);
      distribution[star] = (distribution[star] || 0) + 1;
      sum += r.rating || 5;
    });

    const average = Number((sum / total).toFixed(1));
    const percentages: Record<number, number> = {
      5: Math.round((distribution[5] / total) * 100),
      4: Math.round((distribution[4] / total) * 100),
      3: Math.round((distribution[3] / total) * 100),
      2: Math.round((distribution[2] / total) * 100),
      1: Math.round((distribution[1] / total) * 100),
    };

    return { total, average, distribution, percentages };
  }, [reviews]);

  // Filtered and sorted reviews
  const displayReviews = useMemo(() => {
    return reviews
      .filter((r) => {
        if (ratingFilter === 'all') return true;
        return Math.round(r.rating) === ratingFilter;
      })
      .sort((a, b) => {
        if (sortBy === 'highest') return b.rating - a.rating;
        if (sortBy === 'lowest') return a.rating - b.rating;
        return 0; // Default order (newest first as prepended)
      });
  }, [reviews, ratingFilter, sortBy]);

  // Handle form submission
  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanAuthor = authorName.trim();
    const cleanComment = comment.trim();
    const cleanLocation = location.trim() || 'Kenya';

    if (!cleanAuthor) {
      setFormError('Please enter your name.');
      return;
    }

    if (rating < 1 || rating > 5) {
      setFormError('Please select a 5-star rating.');
      return;
    }

    if (cleanComment.length < minCommentLength) {
      setFormError(`Please write at least ${minCommentLength} characters sharing your feedback.`);
      return;
    }

    // Submit review to persist in product.reviews
    onAddReview(product.id, {
      author: cleanAuthor,
      location: cleanLocation,
      rating,
      comment: cleanComment,
      verifiedPurchase,
    });

    // Reset form and show success
    setAuthorName('');
    setComment('');
    setRating(5);
    setSubmitSuccess(true);
    setTimeout(() => {
      setSubmitSuccess(false);
      setIsFormOpen(false);
    }, 2500);
  };

  const handleHelpfulClick = (id: string) => {
    if (!enableHelpfulVotes || votedReviews[id]) return;
    saveStoredHelpfulVote(id);
    setHelpfulCounts((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));
    setVotedReviews((prev) => ({
      ...prev,
      [id]: true,
    }));
  };

  // Helper to get initials
  const getInitials = (name: string) => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-6">
      {/* 1. Rating Overview & Breakdown Header Card */}
      <div className="bg-gradient-to-br from-slate-50 to-amber-50/30 border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Overall Rating Score */}
          <div className="md:col-span-4 text-center md:text-left border-b md:border-b-0 md:border-r border-slate-200/70 pb-4 md:pb-0 md:pr-5">
            <div className="flex items-baseline justify-center md:justify-start gap-2 tabular-nums">
              <span className="text-4xl font-extrabold text-slate-900 tracking-tight">
                {stats.total > 0 ? stats.average.toFixed(1) : '0.0'}
              </span>
              <span className="text-sm font-medium text-slate-500">/ 5.0</span>
            </div>

            {/* 5-Star Visual Row */}
            <div className="flex items-center justify-center md:justify-start gap-1 mt-1.5 text-amber-400">
              {[1, 2, 3, 4, 5].map((starIndex) => {
                const effectiveAvg = stats.total > 0 ? stats.average : 0;
                const isFilled = starIndex <= Math.round(effectiveAvg);
                return (
                  <Star
                    key={starIndex}
                    className={`w-4 h-4 ${
                      isFilled ? 'fill-amber-400 text-amber-400' : 'fill-gray-100 text-gray-300'
                    }`}
                  />
                );
              })}
            </div>

            <p className="text-xs text-slate-600 mt-2">
              {stats.total > 0 ? (
                <>
                  Based on{' '}
                  <strong className="text-slate-900 font-bold tabular-nums">
                    {stats.total} verified customer review{stats.total === 1 ? '' : 's'}
                  </strong>
                </>
              ) : (
                <span className="text-gray-500">No verified reviews submitted yet</span>
              )}
            </p>

            {reviewsConfig && reviewsConfig.activeReviewPluginNames.length > 0 && (
              <p className="text-[10px] font-semibold text-emerald-700 mt-1">
                Powered by {reviewsConfig.activeReviewPluginNames[0]}
              </p>
            )}

            {allowNewReviews && (
              <button
                onClick={() => setIsFormOpen(!isFormOpen)}
                className="mt-3.5 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>{isFormOpen ? 'Close Review Form' : 'Write a Customer Review'}</span>
              </button>
            )}
          </div>

          {/* 5-Star Distribution Bars */}
          <div className="md:col-span-8 space-y-1.5 text-xs">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = stats.distribution[stars] || 0;
              const percent = stats.percentages[stars] || 0;
              const isSelected = ratingFilter === stars;

              return (
                <button
                  key={stars}
                  type="button"
                  onClick={() => setRatingFilter(isSelected ? 'all' : (stars as 1 | 2 | 3 | 4 | 5))}
                  className={`w-full flex items-center gap-2 py-0.5 px-1.5 rounded transition-colors group text-left ${
                    isSelected ? 'bg-blue-100/70 font-semibold' : 'hover:bg-slate-100/80'
                  }`}
                  title={`Filter by ${stars} star reviews`}
                >
                  <span className="w-12 text-slate-700 font-medium flex items-center gap-0.5">
                    {stars} <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline" />
                  </span>

                  {/* Progress Bar Container */}
                  <div className="flex-1 h-2 bg-gray-200/90 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        isSelected ? 'bg-[#0052cc]' : 'bg-blue-500 group-hover:bg-[#0052cc]'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <span className="w-10 text-right text-[11px] text-slate-500 font-mono tabular-nums">
                    {percent}%
                  </span>
                  <span className="w-8 text-right text-[11px] text-slate-400 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Collapsible Interactive Review Submission Form */}
      {isFormOpen && (
        <div className="bg-white border-2 border-amber-300/80 rounded-xl p-4 sm:p-5 shadow-md space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Write a Customer Review</h4>
                <p className="text-[11px] text-gray-500">
                  Reviewed item: <span className="font-semibold text-slate-800">{product.name}</span>
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsFormOpen(false)}
              className="text-xs text-gray-400 hover:text-slate-700 font-medium"
            >
              Cancel
            </button>
          </div>

          {submitSuccess ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-3 text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold">
                  {requiresModeration ? 'Submitted for moderation!' : 'Review published successfully!'}
                </p>
                <p className="text-[11px] text-emerald-700">
                  {requiresModeration
                    ? 'Thank you! An administrator will approve your review shortly in the Moderation Queue.'
                    : 'Thank you for rating your purchase from Rohal Technologies Eldoret. Your review is now persisted.'}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* 5-Star Rating Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Overall Rating <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const activeStarCount = hoverRating || rating;
                    const isHighlighted = starValue <= activeStarCount;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        onClick={() => setRating(starValue)}
                        onMouseEnter={() => setHoverRating(starValue)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 rounded-md transition-transform hover:scale-110 focus:outline-none"
                        aria-label={`Rate ${starValue} out of 5 stars`}
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            isHighlighted
                              ? 'fill-amber-400 text-amber-400 drop-shadow-xs'
                              : 'fill-gray-100 text-gray-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    {ratingLabels[hoverRating || rating] || `${rating} Stars`}
                  </span>
                </div>
              </div>

              {/* Author & Location Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Your Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full text-xs pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0052cc] focus:border-[#0052cc]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Your Town / County in Kenya
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Eldoret, Nairobi, Kisumu, Nakuru"
                      className="w-full text-xs pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0052cc] focus:border-[#0052cc]"
                    />
                  </div>
                </div>
              </div>

              {/* Text-Based Feedback Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-800">
                    Your Written Feedback & Experience <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-gray-400">
                    {comment.length} character{comment.length === 1 ? '' : 's'}
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us what you liked about the performance, battery life, condition, packaging, or customer service at Rohal Technologies..."
                  className="w-full text-xs p-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0052cc] focus:border-[#0052cc] leading-relaxed"
                  required
                />
              </div>

              {/* Verified Badge Checkbox */}
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={verifiedPurchase}
                    onChange={(e) => setVerifiedPurchase(e.target.checked)}
                    className="w-4 h-4 text-[#0052cc] rounded focus:ring-0"
                  />
                  <span className="flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Mark as Verified Kenya Purchase
                  </span>
                </label>
                <span className="text-[10px] text-gray-500">Includes verified badge</span>
              </div>

              {/* Form error warning */}
              {formError && (
                <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2 rounded">
                  {formError}
                </div>
              )}

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-3.5 py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-[#0052cc] hover:bg-[#0747a6] text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                >
                  <Star className="w-3.5 h-3.5 fill-white" />
                  <span>Submit Review</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 3. Review Filter Bar & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gray-100">
        {/* Rating Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] text-gray-500 font-bold flex items-center gap-1 mr-1">
            <Filter className="w-3 h-3 text-gray-400" />
            Filter:
          </span>
          <button
            type="button"
            onClick={() => setRatingFilter('all')}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
              ratingFilter === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All ({reviews.length})
          </button>
          {[5, 4, 3, 2, 1].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setRatingFilter(st as 1 | 2 | 3 | 4 | 5)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition-colors ${
                ratingFilter === st
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span>{st}</span>
              <Star className="w-2.5 h-2.5 fill-current" />
              <span className="text-[10px] opacity-80">({stats.distribution[st] || 0})</span>
            </button>
          ))}
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="text-gray-400 text-[11px]">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'highest' | 'lowest')}
            className="text-xs bg-white border border-gray-200 rounded px-2 py-1 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0052cc]"
          >
            <option value="newest">Most Recent</option>
            <option value="highest">Highest Rating (5★ first)</option>
            <option value="lowest">Lowest Rating</option>
          </select>
        </div>
      </div>

      {/* 4. Customer Reviews List Feed */}
      <div className="space-y-3">
        {displayReviews.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-500 space-y-2">
            <p className="font-semibold text-slate-700">No customer reviews found for this rating filter.</p>
            <button
              onClick={() => setRatingFilter('all')}
              className="text-[#0052cc] font-bold hover:underline"
            >
              Show all reviews
            </button>
          </div>
        ) : (
          displayReviews.map((rev) => {
            const helpfulCount = helpfulCounts[rev.id] || 0;
            const hasVoted = votedReviews[rev.id] || false;

            return (
              <div
                key={rev.id}
                className="p-3.5 sm:p-4 bg-white rounded-xl border border-gray-200/90 shadow-2xs space-y-2.5 hover:border-gray-300 transition-colors"
              >
                {/* Header with avatar, author & verified badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {/* Customer Initials Avatar */}
                    <div className="w-8 h-8 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center font-bold text-xs shadow-2xs flex-shrink-0">
                      {getInitials(rev.author)}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-xs">{rev.author}</span>
                        {showLocationTag && rev.location && (
                          <span className="text-[11px] text-gray-500 font-medium">
                            • {rev.location}
                          </span>
                        )}
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-100/90 text-emerald-800 px-1.5 py-0.2 rounded-full">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            Verified Kenya Buyer
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-400">{rev.date}</span>
                    </div>
                  </div>

                  {/* 5-Star Rating Indicators */}
                  <div className="flex items-center gap-0.5 text-amber-400 flex-shrink-0">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-gray-100 text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Text-based Customer Feedback */}
                <p className="text-slate-700 text-xs leading-relaxed pl-10 border-l-2 border-slate-100">
                  {rev.comment}
                </p>

                {/* Footer with Helpful Upvote Counter */}
                <div className="flex items-center justify-between text-[11px] pt-1 pl-10 text-gray-500">
                  <span className="text-[10px] text-gray-400">Feedback for {product.name.slice(0, 32)}...</span>
                  {enableHelpfulVotes && (
                    <button
                      onClick={() => handleHelpfulClick(rev.id)}
                      disabled={hasVoted}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                        hasVoted
                          ? 'text-emerald-700 bg-emerald-50 font-bold'
                          : 'text-gray-500 hover:text-slate-900 hover:bg-gray-100 cursor-pointer'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span className="tabular-nums">
                        {hasVoted ? 'Marked Helpful' : 'Helpful'} ({helpfulCount})
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
