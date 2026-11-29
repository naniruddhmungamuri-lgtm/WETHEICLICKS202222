import React from 'react';
import { Star, Quote, MessageSquareHeart, ArrowRight } from 'lucide-react';
import { ClientReview } from '../types';

interface ClientReviewsProps {
  reviews: ClientReview[];
  onBookClick?: () => void;
}

export const ClientReviews: React.FC<ClientReviewsProps> = ({ reviews, onBookClick }) => {
  const publishedReviews = reviews
    .filter((r) => r.isPublished !== false)
    .sort((a, b) => {
      if (Boolean(a.featured) !== Boolean(b.featured)) {
        return a.featured ? -1 : 1;
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  const averageRating =
    publishedReviews.length > 0
      ? (publishedReviews.reduce((sum, item) => sum + (Number(item.rating) || 5), 0) / publishedReviews.length).toFixed(1)
      : null;

  return (
    <section
      id="reviews-section"
      className="py-24 px-5 md:px-16 bg-[#050505] relative border-t border-neutral-900"
    >
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-[#00cbfe] mb-3">
              Client Stories
            </p>
            <h2 className="text-3xl md:text-5xl font-extrabold text-white font-heading tracking-tight mb-4 text-balance">
              Words from Recent Celebrations
            </h2>
            <p className="text-neutral-300 text-base font-sans leading-relaxed">
              Reflections from couples, families, and creative teams we have photographed and filmed across India.
            </p>
          </div>

          {averageRating && (
            <div className="shrink-0 flex items-center gap-4 border border-neutral-800 bg-[#121212] rounded-2xl px-5 py-3.5">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-white font-heading tabular-nums">
                    {averageRating}
                  </span>
                  <span className="text-xs text-neutral-400 font-sans">/ 5.0</span>
                </div>
                <p className="text-xs text-neutral-400 font-sans tabular-nums">
                  {publishedReviews.length} {publishedReviews.length === 1 ? 'client review' : 'client reviews'}
                </p>
              </div>
              <div className="flex items-center gap-1 text-[#00cbfe]" aria-label={`Average rating ${averageRating} out of 5`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} size={15} className="fill-[#00cbfe] text-[#00cbfe]" />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Empty State */}
        {publishedReviews.length === 0 ? (
          <div className="bg-[#121212] border border-neutral-800 rounded-2xl p-12 text-center max-w-xl mx-auto">
            <MessageSquareHeart className="w-10 h-10 text-[#00cbfe] mx-auto mb-4" />
            <h3 className="text-xl font-bold font-heading text-white mb-2">Client Stories Coming Soon</h3>
            <p className="text-sm text-neutral-400 font-sans leading-relaxed mb-6">
              Verified testimonials from our recent shoots are published directly from our studio archive. Planning an upcoming celebration or brand film?
            </p>
            {onBookClick ? (
              <button
                onClick={onBookClick}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#00cbfe] text-black font-heading font-bold text-xs tracking-wide rounded-full hover:bg-sky-400 transition-all shadow-[0_0_15px_rgba(0,203,254,0.3)]"
              >
                Check Date Availability <ArrowRight size={14} />
              </button>
            ) : (
              <a
                href="#booking-section"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#00cbfe] text-black font-heading font-bold text-xs tracking-wide rounded-full hover:bg-sky-400 transition-all shadow-[0_0_15px_rgba(0,203,254,0.3)]"
              >
                Check Date Availability <ArrowRight size={14} />
              </a>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedReviews.map((review) => {
              const ratingCount = Math.max(1, Math.min(5, Math.round(Number(review.rating) || 5)));

              return (
                <article
                  key={review.id}
                  className={`rounded-3xl bg-[#121212] p-7 md:p-8 flex flex-col justify-between transition-all duration-300 border ${
                    review.featured
                      ? 'border-[#00cbfe]/45 shadow-[0_0_24px_rgba(0,203,254,0.08)]'
                      : 'border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div>
                    {/* Rating & Featured Indicator */}
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div
                        className="flex items-center gap-1"
                        aria-label={`Rated ${ratingCount} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            className={
                              star <= ratingCount
                                ? 'fill-[#00cbfe] text-[#00cbfe]'
                                : 'text-neutral-700'
                            }
                          />
                        ))}
                      </div>

                      {review.featured && (
                        <span className="text-[11px] font-heading font-semibold uppercase tracking-wider text-[#00cbfe]">
                          Featured Story
                        </span>
                      )}
                    </div>

                    {/* Quote */}
                    <Quote size={20} className="text-[#00cbfe]/35 mb-3" />
                    <blockquote className="text-neutral-200 text-sm md:text-[15px] font-sans leading-relaxed">
                      “{review.quote}”
                    </blockquote>
                  </div>

                  {/* Client Attribution */}
                  <footer className="pt-5 mt-6 border-t border-neutral-800/80">
                    <p className="font-heading font-bold text-white text-base tracking-tight">
                      {review.clientName}
                    </p>
                    <p className="text-xs text-neutral-400 font-sans mt-1">
                      {review.eventType} · {review.city}
                      {review.eventDate ? ` · ${review.eventDate}` : ''}
                    </p>
                    {review.packageOrService && (
                      <p className="text-xs text-[#00cbfe]/90 font-sans mt-1.5">
                        {review.packageOrService}
                      </p>
                    )}
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
