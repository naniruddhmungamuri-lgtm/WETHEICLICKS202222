import React, { useState, useEffect } from 'react';
import { Camera, ChevronLeft, ChevronRight, Grid, Layers, X } from 'lucide-react';
import { TeamMember } from '../types';

interface TeamSectionProps {
  teamMembers: TeamMember[];
}

export const TeamSection: React.FC<TeamSectionProps> = ({ teamMembers }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');
  const [activeModalMember, setActiveModalMember] = useState<TeamMember | null>(null);
  const [brokenAvatarIds, setBrokenAvatarIds] = useState<Record<string, boolean>>({});
  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (teamMembers.length > 0 && activeIndex >= teamMembers.length) {
      setActiveIndex(0);
    }
  }, [teamMembers.length, activeIndex]);

  useEffect(() => {
    if (!activeModalMember) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModalMember(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModalMember]);

  const handleNext = () => {
    if (teamMembers.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % teamMembers.length);
  };

  const handlePrev = () => {
    if (teamMembers.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + teamMembers.length) % teamMembers.length);
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const getDescription = (member: TeamMember) =>
    member.bio?.trim() ||
    `${member.name} brings a calm eye and natural storytelling to every frame.`;

  const getCardStyle = (index: number) => {
    const total = teamMembers.length;
    if (total === 0) return {};

    let diff = index - (activeIndex % total);
    if (diff > Math.floor(total / 2)) diff -= total;
    if (diff < -Math.floor(total / 2)) diff += total;

    const absDiff = Math.abs(diff);

    if (absDiff > 3) {
      return {
        opacity: 0,
        pointerEvents: 'none' as const,
        transform: 'scale(0.5) translateZ(-500px)',
        zIndex: 0,
      };
    }

    const isMobile = windowWidth < 640;
    const isTablet = windowWidth >= 640 && windowWidth < 1024;
    const stepX = isMobile ? 85 : isTablet ? 135 : 185;
    const translateX = diff * stepX;
    const translateY = absDiff * absDiff * (isMobile ? 6 : 9);
    const rotateY = -diff * (isMobile ? 18 : 22);
    const scale = absDiff === 0 ? (isMobile ? 1.02 : 1.08) : Math.max(0.7, 0.92 - (absDiff - 1) * 0.12);
    const zIndex = 40 - absDiff * 10;
    const opacity = absDiff === 0 ? 1 : absDiff === 1 ? 0.95 : absDiff === 2 ? 0.82 : 0.55;

    return {
      transform: `translateX(${translateX}px) translateY(${translateY}px) rotateY(${rotateY}deg) scale(${scale})`,
      zIndex,
      opacity,
      transition: 'transform 0.5s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.4s ease, z-index 0.3s ease',
    };
  };

  return (
    <section
      id="team-section"
      className="py-16 sm:py-24 px-3 sm:px-6 md:px-12 bg-transparent border-t border-white/10 text-white relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header Section matching Reels Showcase */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-12 gap-6">
          <div>
            <p className="text-xs font-heading uppercase tracking-[0.22em] text-[#00cbfe] font-bold mb-2">
              Our Crew
            </p>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white font-heading tracking-tight text-balance">
              The People Behind the Lens
            </h2>
          </div>

          {teamMembers.length > 0 && (
            <div className="glass-pill rounded-full p-1 flex items-center shadow-md self-start md:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  viewMode === '3d'
                    ? 'bg-[#00cbfe] text-black shadow-sm'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Layers size={14} /> Deck View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  viewMode === 'grid'
                    ? 'bg-[#00cbfe] text-black shadow-sm'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Grid size={14} /> Grid View
              </button>
            </div>
          )}
        </div>

        {/* Empty State */}
        {teamMembers.length === 0 && (
          <div className="py-20 px-6 text-center glass-surface rounded-3xl max-w-xl mx-auto my-8">
            <div className="w-16 h-16 bg-[#00cbfe]/15 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#00cbfe] border border-[#00cbfe]/35">
              <Camera size={32} />
            </div>
            <h3 className="text-xl font-bold text-white font-heading mb-2">Crew Profiles Coming Soon</h3>
            <p className="text-neutral-300 text-xs font-sans max-w-md mx-auto leading-relaxed">
              Profiles for our photographers and filmmakers will appear here shortly.
            </p>
          </div>
        )}

        {/* 3D FANNED CAROUSEL DECK (MATCHING REELS SECTION) */}
        {viewMode === '3d' && teamMembers.length > 0 && (
          <div className="relative w-full py-8 sm:py-12 flex flex-col items-center">
            <div
              className="relative w-full max-w-5xl h-[400px] sm:h-[470px] md:h-[520px] flex items-center justify-center"
              style={{ perspective: '1200px' }}
            >
              {teamMembers.map((member, index) => {
                const total = teamMembers.length;
                let diff = index - (activeIndex % total);
                if (diff > Math.floor(total / 2)) diff -= total;
                if (diff < -Math.floor(total / 2)) diff += total;
                const isCenter = diff === 0;
                const style = getCardStyle(index);
                const hasPhoto = Boolean(member.avatar && !brokenAvatarIds[member.id]);

                return (
                  <div
                    key={member.id}
                    onClick={() => {
                      if (!isCenter) {
                        setActiveIndex(index);
                      } else {
                        setActiveModalMember(member);
                      }
                    }}
                    style={style}
                    className={`absolute top-0 w-[225px] sm:w-[270px] md:w-[300px] aspect-[3/4] rounded-[28px] overflow-hidden bg-[#070b12] border cursor-pointer select-none shadow-2xl transition-all duration-300 group ${
                      isCenter
                        ? 'border-[#00cbfe] ring-4 ring-[#00cbfe]/30 shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
                        : 'border-white/20 hover:border-white/60 hover:brightness-110'
                    }`}
                  >
                    {/* Member Photo or Stylised Fallback */}
                    {hasPhoto ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenAvatarIds((prev) => ({ ...prev, [member.id]: true }))
                        }
                        className="absolute inset-0 w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a24] via-[#090d14] to-[#04060a] flex items-center justify-center">
                        <span className="text-5xl sm:text-6xl font-heading font-black text-[#00cbfe]/35 tracking-tight select-none">
                          {getInitials(member.name)}
                        </span>
                      </div>
                    )}

                    {/* Contrast Scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent pointer-events-none" />

                    {/* Name and Description Only */}
                    <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 z-20 pointer-events-none text-left">
                      <h3 className="text-lg sm:text-xl font-extrabold text-white font-heading leading-snug line-clamp-1 mb-1.5">
                        {member.name}
                      </h3>
                      <p className="text-xs sm:text-[13px] font-sans text-neutral-200/90 leading-relaxed line-clamp-3">
                        {getDescription(member)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Carousel Controls */}
            {teamMembers.length > 1 && (
              <div className="w-full max-w-4xl mt-6 sm:mt-8 flex items-center justify-center gap-4 px-4">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="w-10 h-10 rounded-full glass-pill text-white hover:bg-[#00cbfe] hover:text-black transition-all flex items-center justify-center shadow-md active:scale-95"
                  aria-label="Previous team member"
                >
                  <ChevronLeft size={20} />
                </button>

                <div className="flex items-center gap-1.5">
                  {teamMembers.slice(0, 12).map((_, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View team member ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeIndex % teamMembers.length
                          ? 'w-6 bg-[#00cbfe]'
                          : 'w-2 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-10 h-10 rounded-full glass-pill text-white hover:bg-[#00cbfe] hover:text-black transition-all flex items-center justify-center shadow-md active:scale-95"
                  aria-label="Next team member"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* GRID VIEW (PHOTO, NAME & DESCRIPTION ONLY) */}
        {viewMode === 'grid' && teamMembers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {teamMembers.map((member) => {
              const hasPhoto = Boolean(member.avatar && !brokenAvatarIds[member.id]);

              return (
                <div
                  key={member.id}
                  onClick={() => setActiveModalMember(member)}
                  className="group relative aspect-[3/4] rounded-3xl overflow-hidden bg-[#070b12] border border-white/15 hover:border-[#00cbfe] transition-all duration-300 cursor-pointer shadow-lg hover:shadow-2xl flex flex-col justify-end p-6"
                >
                  {hasPhoto ? (
                    <img
                      src={member.avatar}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenAvatarIds((prev) => ({ ...prev, [member.id]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a24] via-[#090d14] to-[#04060a] flex items-center justify-center">
                      <span className="text-6xl font-heading font-black text-[#00cbfe]/35 tracking-tight select-none">
                        {getInitials(member.name)}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent pointer-events-none" />

                  <div className="relative z-10 text-left">
                    <h3 className="text-xl font-extrabold text-white font-heading line-clamp-1 mb-1.5">
                      {member.name}
                    </h3>
                    <p className="text-xs sm:text-sm font-sans text-neutral-200/90 leading-relaxed line-clamp-3">
                      {getDescription(member)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Member Photo & Description Lightbox Modal */}
      {activeModalMember && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setActiveModalMember(null)}
        >
          <div
            className="glass-surface-strong rounded-3xl max-w-lg w-full overflow-hidden relative flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModalMember(null)}
              aria-label="Close member preview"
              className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 transition-all"
            >
              <X size={18} />
            </button>

            <div className="relative w-full aspect-[4/3] sm:aspect-square max-h-[55vh] bg-[#070b12] overflow-hidden shrink-0">
              {activeModalMember.avatar && !brokenAvatarIds[activeModalMember.id] ? (
                <img
                  src={activeModalMember.avatar}
                  alt={activeModalMember.name}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenAvatarIds((prev) => ({ ...prev, [activeModalMember.id]: true }))
                  }
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0e1a24] via-[#090d14] to-[#04060a] flex items-center justify-center">
                  <span className="text-7xl font-heading font-black text-[#00cbfe]/35 tracking-tight select-none">
                    {getInitials(activeModalMember.name)}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
            </div>

            <div className="p-6 sm:p-7 overflow-y-auto space-y-2.5">
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white font-heading tracking-tight">
                {activeModalMember.name}
              </h3>
              <p className="text-sm text-neutral-200 font-sans leading-relaxed">
                {getDescription(activeModalMember)}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
