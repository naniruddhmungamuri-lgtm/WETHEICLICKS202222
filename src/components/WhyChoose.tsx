import React from 'react';
import { Film, Wand2, Compass, Sparkles, Camera, Smartphone, Award, ShieldCheck, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { WhyChoosePillar } from '../types';

interface WhyChooseProps {
  pillars?: WhyChoosePillar[];
  headerTitle?: string;
  headerSubtitle?: string;
  onOpenIPhoneModal?: () => void;
}

export const WhyChoose: React.FC<WhyChooseProps> = ({
  pillars = [],
  headerTitle = 'Crafted with Care, Delivered on Time',
  headerSubtitle = 'Thoughtful storytelling, dedicated in-house editing, and reliable turnarounds so you can relive your celebrations without the wait.',
  onOpenIPhoneModal,
}) => {
  const getIcon = (type?: string) => {
    switch (type) {
      case 'iphone':
        return Smartphone;
      case 'wand':
        return Wand2;
      case 'compass':
        return Compass;
      case 'sparkles':
        return Sparkles;
      case 'camera':
        return Camera;
      case 'award':
        return Award;
      default:
        return ShieldCheck;
    }
  };

  return (
    <section id="why-us-section" className="py-24 px-5 md:px-16 relative bg-[#050505] border-t border-neutral-900">
      <div className="max-w-6xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16">
          <p className="text-xs font-heading uppercase tracking-[0.22em] text-[#00cbfe] font-bold mb-3">
            Our Approach
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-white font-heading tracking-tight mb-4 text-balance">
            {headerTitle}
          </h2>
          <p className="max-w-xl mx-auto text-neutral-300 text-base font-sans leading-relaxed">
            {headerSubtitle}
          </p>
        </div>

        {/* Bento Grid Layout for Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pillars.map((pillar, idx) => {
            const Icon = getIcon(pillar.iconType);
            const isFeatured = idx === 0;

            return (
              <div
                key={pillar.id || idx}
                className={`group bg-[#121212] border border-neutral-800 rounded-3xl p-7 md:p-9 transition-all duration-300 hover:border-[#00cbfe]/50 hover:shadow-[0_0_25px_rgba(0,203,254,0.15)] hover:-translate-y-1 flex flex-col justify-between ${
                  isFeatured ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-5">
                    <div className="w-13 h-13 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-[#00cbfe] group-hover:bg-[#00cbfe] group-hover:text-black transition-all">
                      <Icon className="w-6 h-6 stroke-[1.75]" />
                    </div>
                    <span className="text-xs font-sans font-medium text-neutral-400">
                      {pillar.tagline || `0${idx + 1}`}
                    </span>
                  </div>

                  <h3 className="text-xl md:text-2xl font-extrabold text-white font-heading mb-2 group-hover:text-[#00cbfe] transition-colors">
                    {pillar.title}
                  </h3>

                  <p className="text-neutral-300 text-sm md:text-base leading-relaxed font-sans mb-6">
                    {pillar.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-neutral-800/80 flex items-center gap-2 mt-2">
                  <CheckCircle2 className="w-4 h-4 text-[#00cbfe] shrink-0" />
                  <span className="text-xs font-sans font-medium text-neutral-300">
                    {pillar.badgeText || 'iCLICKS Studio Standard'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Studio Statement Box */}
        <div className="mt-14 bg-[#121212] border border-neutral-800 rounded-3xl p-8 md:p-12 relative overflow-hidden text-center shadow-xl">
          <p className="text-xs font-heading font-semibold uppercase tracking-[0.2em] text-[#00cbfe] mb-3">
            Mobile Film Workflow
          </p>

          <h3 className="text-2xl md:text-4xl font-extrabold text-white font-heading mb-4 tracking-tight text-balance">
            Every moment deserves to be remembered clearly.
          </h3>
          <p className="text-neutral-300 max-w-2xl mx-auto text-base mb-8 font-sans leading-relaxed">
            Our photographers, filmmakers, and editors work together as one crew—capturing your day quietly and sharing highlight reels within 24 hours.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            {onOpenIPhoneModal && (
              <button
                onClick={onOpenIPhoneModal}
                className="px-8 py-4 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold text-xs uppercase tracking-wider rounded-full transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center gap-2"
              >
                <span>See Our iPhone Workflow</span>
                <ArrowUpRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};


