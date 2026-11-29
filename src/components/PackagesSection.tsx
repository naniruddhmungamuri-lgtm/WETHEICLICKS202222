import React from 'react';
import { Check, Sparkles, Shield, ArrowRight } from 'lucide-react';
import { Package } from '../types';

interface PackagesSectionProps {
  packages: Package[];
  onSelectPackage: (pkg: Package) => void;
}

export const PackagesSection: React.FC<PackagesSectionProps> = ({ packages, onSelectPackage }) => {
  const activePackages = packages.filter((p) => p.status === 'Active');

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <section id="packages-section" className="py-24 px-5 md:px-16 bg-[#050505] relative border-t border-neutral-900">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-[#00cbfe] mb-3">
            Collections
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-white font-heading tracking-tight mb-4 text-balance">
            Photography &amp; Film Packages
          </h2>
          <p className="max-w-xl mx-auto text-neutral-300 text-base font-sans leading-relaxed">
            Clear, straightforward coverage options for weddings, pre-weddings, and commercial shoots.
          </p>
        </div>

        {/* Packages Grid */}
        {activePackages.length === 0 ? (
          <div className="bg-[#121212] border border-neutral-800 rounded-2xl p-12 text-center max-w-xl mx-auto">
            <Sparkles className="w-10 h-10 text-[#00cbfe] mx-auto mb-4" />
            <h3 className="text-xl font-bold font-heading text-white mb-2">Bespoke Coverage Quotes</h3>
            <p className="text-sm text-neutral-400 font-sans leading-relaxed mb-6">
              Every celebration has its own pace and scale. Share your dates and requirements below, and we will put together a tailored proposal for you.
            </p>
            <a
              href="#booking-section"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#00cbfe] text-black font-heading font-bold text-xs tracking-wide rounded-full hover:bg-sky-400 transition-all shadow-[0_0_15px_rgba(0,203,254,0.3)]"
            >
              Request a Custom Quote <ArrowRight size={14} />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activePackages.map((pkg, idx) => {
              const isFeatured = pkg.popular || idx === 0;

              return (
                <div
                  key={pkg.id}
                  className={`relative rounded-3xl bg-[#121212] p-8 flex flex-col justify-between transition-all duration-300 shadow-lg hover:shadow-2xl ${
                    isFeatured
                      ? 'md:col-span-2 lg:col-span-2 border-2 border-[#00cbfe]/60 shadow-[0_0_30px_rgba(0,203,254,0.15)]'
                      : 'border border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  {pkg.popular && (
                    <div className="absolute -top-3.5 left-8 bg-[#00cbfe] text-black text-[10px] font-heading font-bold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-md">
                      Most Requested
                    </div>
                  )}

                  <div>
                    {/* Category tag */}
                    <div className="flex items-center justify-between mb-4 mt-1">
                      <span className="text-xs font-sans font-semibold text-[#00cbfe] uppercase tracking-wider">
                        {pkg.category}
                      </span>
                      <Shield className="w-4 h-4 text-[#00cbfe]" />
                    </div>

                    {/* Package Title */}
                    <h3 className="text-2xl md:text-3xl font-extrabold text-white font-heading mb-2">{pkg.name}</h3>

                    <p className="text-neutral-300 text-xs md:text-sm font-sans leading-relaxed mb-6">
                      {pkg.description}
                    </p>

                    {/* Price Display */}
                    <div className="mb-8 pb-6 border-b border-neutral-800">
                      <span className="text-3xl md:text-4xl font-extrabold text-white font-heading tabular-nums">
                        {formatPrice(pkg.basePrice)}
                      </span>
                      <span className="text-xs font-sans text-neutral-400 block mt-1">Taxes and travel as applicable</span>
                    </div>

                    {/* Features List */}
                    <ul className={`space-y-3 mb-8 ${isFeatured ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 space-y-0' : ''}`}>
                      {pkg.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-3 text-xs text-neutral-300 font-sans leading-relaxed bg-neutral-900/60 p-2.5 rounded-xl border border-neutral-800">
                          <div className="w-4 h-4 rounded-full bg-[#00cbfe]/10 text-[#00cbfe] flex items-center justify-center shrink-0 mt-0.5 border border-[#00cbfe]/30">
                            <Check size={10} />
                          </div>
                          <span className="font-medium">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Book Action Button */}
                  <button
                    onClick={() => onSelectPackage(pkg)}
                    className={`w-full py-3.5 rounded-full font-heading font-bold text-xs tracking-wide transition-all flex items-center justify-center gap-2 shadow-md ${
                      pkg.popular
                        ? 'bg-[#00cbfe] hover:bg-sky-400 text-black shadow-[0_0_20px_rgba(0,203,254,0.3)]'
                        : 'bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-800'
                    }`}
                  >
                    <span>Choose {pkg.name}</span> <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
