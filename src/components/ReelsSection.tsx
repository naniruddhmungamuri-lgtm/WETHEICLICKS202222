import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  Music,
  Volume2,
  VolumeX,
  Eye,
  Tag,
  Film,
  Sparkles,
  X,
  Pin,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ArrowUpRight,
  Grid,
  Layers,
  ArrowRight,
  Maximize2,
} from 'lucide-react';
import { Reel } from '../types';

interface ReelsSectionProps {
  reels: Reel[];
  onBookClick?: () => void;
}

export const ReelsSection: React.FC<ReelsSectionProps> = ({ reels, onBookClick }) => {
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [videoModalReel, setVideoModalReel] = useState<Reel | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  // Screen size detection for responsive 3D transform spacing
  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const allTags: string[] = ['All', ...(Array.from(new Set(reels.flatMap((r) => r.tags || []))) as string[])];
  const filteredReels = selectedTag === 'All' ? reels : reels.filter((r) => r.tags.includes(selectedTag));

  // If filtered reels list is empty, fallback to original reels
  const displayReels = filteredReels.length > 0 ? filteredReels : reels;

  const currentActiveReel = displayReels[activeReelIndex % displayReels.length] || displayReels[0];

  const handleNext = () => {
    if (displayReels.length === 0) return;
    setActiveReelIndex((prev) => (prev + 1) % displayReels.length);
  };

  const handlePrev = () => {
    if (displayReels.length === 0) return;
    setActiveReelIndex((prev) => (prev - 1 + displayReels.length) % displayReels.length);
  };

  const togglePlayAudio = (reel: Reel) => {
    if (reel.videoUrl) {
      setVideoModalReel(reel);
      return;
    }

    if (currentActiveReel?.id !== reel.id) {
      const idx = displayReels.findIndex((r) => r.id === reel.id);
      if (idx !== -1) setActiveReelIndex(idx);
      setIsPlaying(true);
      if (audioRef.current) {
        audioRef.current.src = reel.audioUrl || 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3';
        audioRef.current.play().catch((e) => console.log('Audio error:', e));
      }
    } else {
      if (isPlaying) {
        audioRef.current?.pause();
        setIsPlaying(false);
      } else {
        audioRef.current?.play().catch((e) => console.log('Audio error:', e));
        setIsPlaying(true);
      }
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  // Compute 3D Transform styles for fanned curved cards deck
  const getCardStyle = (index: number) => {
    const total = displayReels.length;
    if (total === 0) return {};

    let diff = index - (activeReelIndex % total);
    
    // Circular wrapping math so cards seamlessly wrap around
    if (diff > Math.floor(total / 2)) diff -= total;
    if (diff < -Math.floor(total / 2)) diff += total;

    const absDiff = Math.abs(diff);

    // Hide cards that are too far out in 3D arc space
    if (absDiff > 3) {
      return {
        opacity: 0,
        pointerEvents: 'none' as const,
        transform: 'scale(0.5) translateZ(-500px)',
        zIndex: 0,
      };
    }

    // Responsive position offsets matching ReelOnGo arc curves
    const isMobile = windowWidth < 640;
    const isTablet = windowWidth >= 640 && windowWidth < 1024;
    
    const stepX = isMobile ? 85 : isTablet ? 130 : 175;
    const translateX = diff * stepX;
    
    // Slight parabolic arc drop for side cards (creates curved fan line)
    const translateY = absDiff * absDiff * (isMobile ? 6 : 9);
    
    // 3D rotation inward towards central viewer
    const rotateY = -diff * (isMobile ? 18 : 22);
    
    // Scale hierarchy (Center = 1.08x, 1 step away = 0.92x, 2 steps away = 0.8x)
    const scale = absDiff === 0 ? (isMobile ? 1.02 : 1.08) : Math.max(0.7, 0.92 - (absDiff - 1) * 0.12);
    
    // Stack order
    const zIndex = 40 - absDiff * 10;
    
    // Opacity fade on outer edges
    const opacity = absDiff === 0 ? 1 : absDiff === 1 ? 0.95 : absDiff === 2 ? 0.82 : 0.55;

    return {
      transform: `translateX(${translateX}px) translateY(${translateY}px) rotateY(${rotateY}deg) scale(${scale})`,
      zIndex,
      opacity,
      transition: 'transform 0.5s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.4s ease, z-index 0.3s ease',
    };
  };

  return (
    <section id="reels-section" className="py-16 sm:py-24 px-3 sm:px-6 md:px-12 bg-[#050505] text-white relative overflow-hidden">
      {/* Invisible HTML5 Audio Player */}
      <audio
        ref={audioRef}
        onEnded={() => setIsPlaying(false)}
        src={currentActiveReel?.audioUrl || 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3'}
      />

      {/* FULLSCREEN THEATER VIDEO MODAL FOR DIRECT MP4 REELS */}
      {videoModalReel && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-6 animate-fade-in">
          <div className="relative w-full max-w-3xl bg-[#121212] border border-[#00cbfe]/40 rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.8)] flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800 bg-[#1A1A1A]">
              <div className="flex items-center gap-2">
                <Film className="text-[#00cbfe]" size={20} />
                <div>
                  <h3 className="font-heading font-extrabold text-white text-base leading-tight">
                    {videoModalReel.title}
                  </h3>
                  <span className="text-[10px] font-heading font-bold text-[#00cbfe] uppercase">
                    {videoModalReel.category} • Shot on iPhone 16 Pro Max
                  </span>
                </div>
              </div>
              <button
                onClick={() => setVideoModalReel(null)}
                className="p-2.5 text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="relative flex-1 bg-neutral-950 flex items-center justify-center overflow-hidden p-8 min-h-[260px]">
              <div className="text-center space-y-4 max-w-md w-full">
                <div className="w-16 h-16 rounded-2xl bg-[#00cbfe]/15 border border-[#00cbfe]/30 text-[#00cbfe] flex items-center justify-center mx-auto">
                  <Film size={28} />
                </div>
                <h4 className="text-lg font-bold text-white font-heading">{videoModalReel.title}</h4>
                <p className="text-xs text-neutral-400 font-sans">
                  {videoModalReel.category} • {videoModalReel.duration}
                </p>
                {videoModalReel.audioUrl && (
                  <div className="pt-2">
                    <p className="text-[11px] font-mono text-neutral-400 mb-2">Audio Track</p>
                    <audio src={videoModalReel.audioUrl} controls autoPlay className="w-full" />
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 bg-[#1A1A1A] border-t border-neutral-800 flex items-center justify-between font-heading font-medium text-xs text-neutral-400">
              <span>Category: {videoModalReel.category}</span>
              <span>Views: {videoModalReel.views}</span>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-12 gap-6">
          <div>
            <p className="text-xs font-heading uppercase tracking-[0.22em] text-[#00cbfe] font-bold mb-2">
              Selected Work
            </p>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white font-heading tracking-tight">
              Films &amp; Reels
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Switcher (Deck vs Grid) */}
            <div className="bg-[#121212] border border-neutral-800 rounded-full p-1 flex items-center shadow-md">
              <button
                onClick={() => setViewMode('3d')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === '3d'
                    ? 'bg-[#00cbfe] text-black shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Layers size={14} /> Deck View
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-[#00cbfe] text-black shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Grid size={14} /> Grid View
              </button>
            </div>

            {/* Audio Track Indicator Pill */}
            {currentActiveReel && (
              <div className="bg-[#121212] border border-neutral-800 rounded-full px-3.5 py-1.5 flex items-center gap-3 shadow-md">
                <Music className={`w-4 h-4 text-[#00cbfe] ${isPlaying ? 'animate-bounce' : ''}`} />
                <span className="text-xs font-heading font-bold text-white truncate max-w-[140px]">
                  {currentActiveReel.title}
                </span>
                <button
                  onClick={() => togglePlayAudio(currentActiveReel)}
                  className="p-1.5 rounded-full bg-[#00cbfe] text-black hover:bg-sky-300 transition-transform"
                >
                  {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tag Filters */}
        {allTags.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 sm:mb-10 scrollbar-none">
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => {
                  setSelectedTag(tag);
                  setActiveReelIndex(0);
                }}
                className={`px-4 py-2 rounded-full text-xs font-heading uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  selectedTag === tag
                    ? 'bg-[#00cbfe] text-black font-bold shadow-md'
                    : 'bg-[#121212] text-neutral-400 border border-neutral-800 hover:text-white hover:border-neutral-700'
                }`}
              >
                {tag.toLowerCase().includes('iphone') && <span>📱</span>}
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Empty state when no reels exist */}
        {displayReels.length === 0 && (
          <div className="py-20 px-6 text-center bg-[#121212]/90 border border-neutral-800 rounded-3xl max-w-xl mx-auto my-8 shadow-2xl">
            <div className="w-16 h-16 bg-[#00cbfe]/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#00cbfe] border border-[#00cbfe]/30">
              <Film size={32} />
            </div>
            <h3 className="text-xl font-bold text-white font-heading mb-2">Reels Coming Soon</h3>
            <p className="text-neutral-400 text-xs font-sans max-w-md mx-auto mb-6 leading-relaxed">
              Our latest wedding highlights and short films will be shared here shortly.
            </p>
            {onBookClick && (
              <button
                onClick={onBookClick}
                className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold text-xs tracking-wide rounded-full transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)]"
              >
                Book Your Date
              </button>
            )}
          </div>
        )}

        {/* ------------------- 3D FANNED CAROUSEL SHOWCASE (REELONGO STYLE) ------------------- */}
        {viewMode === '3d' && displayReels.length > 0 && (
          <div className="relative w-full py-8 sm:py-14 flex flex-col items-center">
            {/* 3D Perspective Stage */}
            <div
              ref={carouselRef}
              className="relative w-full max-w-5xl h-[420px] sm:h-[500px] md:h-[560px] flex items-center justify-center"
              style={{ perspective: '1200px' }}
            >
              {displayReels.map((reel, index) => {
                const total = displayReels.length;
                let diff = index - (activeReelIndex % total);
                if (diff > Math.floor(total / 2)) diff -= total;
                if (diff < -Math.floor(total / 2)) diff += total;
                const isCenter = diff === 0;

                const style = getCardStyle(index);

                return (
                  <div
                    key={reel.id}
                    onClick={() => {
                      if (!isCenter) {
                        setActiveReelIndex(index);
                      } else {
                        setVideoModalReel(reel);
                      }
                    }}
                    style={style}
                    className={`absolute top-0 w-[210px] sm:w-[260px] md:w-[290px] aspect-[9/16] rounded-[28px] overflow-hidden bg-black border cursor-pointer select-none shadow-2xl transition-all duration-300 group ${
                      isCenter
                        ? 'border-[#00cbfe] ring-4 ring-[#00cbfe]/30 shadow-[0_20px_50px_rgba(0,0,0,0.35)]'
                        : 'border-white/20 hover:border-white/60 hover:brightness-110'
                    }`}
                  >
                    {/* Clean Cinema Gradient Surface (No Photos or Videos) */}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a20] via-[#101010] to-[#050505]" />

                    {/* ReelOnGo / iCLICKS Watermark Badge in top right */}
                    <div className="absolute top-3.5 right-3.5 z-20 pointer-events-none flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00cbfe] animate-pulse" />
                      <span className="text-[9px] font-heading font-extrabold text-white tracking-wider uppercase">
                        iCLICKS
                      </span>
                    </div>

                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent opacity-85 pointer-events-none" />

                    {/* Category pill on top left */}
                    <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none">
                      <span className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-heading font-bold text-white uppercase tracking-wider border border-white/20">
                        {reel.category}
                      </span>
                    </div>

                    {/* Center Play Button Icon */}
                    <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                      <div
                        className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/90 backdrop-blur-md text-[#1B1512] flex items-center justify-center transition-all ${
                          isCenter
                            ? 'scale-100 bg-[#00cbfe] text-black shadow-lg'
                            : 'scale-90 group-hover:scale-105'
                        }`}
                      >
                        <Play size={22} className="ml-1 fill-current" />
                      </div>
                    </div>

                    {/* Bottom Info Overlay */}
                    <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 z-20 pointer-events-none text-left">
                      <h3 className="text-base sm:text-lg font-extrabold text-white font-heading leading-snug line-clamp-2 mb-1">
                        {reel.title}
                      </h3>
                      <div className="flex items-center justify-between text-[11px] font-sans text-neutral-300 font-medium">
                        <span className="flex items-center gap-1">
                          <Eye size={12} className="text-[#00cbfe]" /> {reel.views} views
                        </span>
                        <span>{reel.duration}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ------------------- BOTTOM CONTROLS & CALL TO ACTION STRIP ------------------- */}
            <div className="w-full max-w-4xl mt-8 sm:mt-12 flex flex-col md:flex-row items-center justify-between gap-6 px-4">
              {/* Left Action Buttons matching ReelOnGo screenshot */}
              <div className="flex items-center gap-3 w-full md:w-auto justify-center md:justify-start">
                <button
                  onClick={onBookClick}
                  className="px-6 sm:px-8 py-3.5 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold text-xs tracking-wide rounded-full transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center gap-2 transform hover:-translate-y-0.5"
                >
                  Book Your Date <ArrowUpRight size={16} className="text-black" />
                </button>

                <button
                  onClick={() => setVideoModalReel(currentActiveReel)}
                  className="px-5 sm:px-6 py-3.5 bg-[#121212] hover:bg-[#1E1E1E] text-white border border-neutral-800 hover:border-neutral-700 font-heading font-semibold text-xs tracking-wide rounded-full transition-all shadow-sm"
                >
                  View Details
                </button>
              </div>

              {/* Center Carousel Navigation Controls */}
              <div className="flex items-center gap-4">
                <button
                  onClick={handlePrev}
                  className="w-10 h-10 rounded-full bg-[#121212] border border-neutral-800 text-white hover:bg-[#00cbfe] hover:text-black transition-all flex items-center justify-center shadow-md active:scale-95"
                  title="Previous Reel"
                >
                  <ChevronLeft size={20} />
                </button>

                {/* Pagination Dots */}
                <div className="flex items-center gap-1.5">
                  {displayReels.slice(0, 10).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveReelIndex(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeReelIndex % displayReels.length
                          ? 'w-6 bg-[#00cbfe]'
                          : 'w-2 bg-neutral-700 hover:bg-neutral-500'
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={handleNext}
                  className="w-10 h-10 rounded-full bg-[#121212] border border-neutral-800 text-white hover:bg-[#00cbfe] hover:text-black transition-all flex items-center justify-center shadow-md active:scale-95"
                  title="Next Reel"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              {/* Right Side Quick WhatsApp Direct Link */}
              <div className="flex items-center gap-2">
                <a
                  href="https://wa.me/919876543210?text=Hi%20iCLICKS%20Studio!%20I%20saw%20your%20Reel%20Showcase%20and%20want%20to%20book%20a%20creator."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-[0_0_15px_rgba(37,211,102,0.4)] hover:scale-105 transition-transform"
                  title="Chat with iCLICKS Team on WhatsApp"
                >
                  <MessageCircle size={20} />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ------------------- STANDARD GRID VIEW (IF USER SWITCHES) ------------------- */}
        {viewMode === 'grid' && displayReels.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {displayReels.map((reel) => (
              <div
                key={reel.id}
                onClick={() => setVideoModalReel(reel)}
                className="group relative aspect-[9/16] rounded-3xl overflow-hidden bg-black border border-[#E9E3D7] hover:border-[#A04A2C] transition-all duration-300 cursor-pointer shadow-md hover:shadow-2xl flex flex-col justify-between p-5"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a20] via-[#101010] to-[#050505]" />

                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-85" />

                {/* Top Badges */}
                <div className="relative z-10 flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-[10px] font-heading font-extrabold text-white uppercase">
                    {reel.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-heading text-white font-semibold">
                    Shot on iPhone
                  </span>
                </div>

                {/* Center Play Icon */}
                <div className="relative z-10 self-center my-auto w-14 h-14 rounded-full bg-white/90 text-[#1B1512] flex items-center justify-center group-hover:bg-[#00cbfe] group-hover:text-black transition-all shadow-xl">
                  <Play size={22} className="ml-1 fill-current" />
                </div>

                {/* Bottom Details */}
                <div className="relative z-10 text-left">
                  <h3 className="text-lg font-extrabold text-white font-heading line-clamp-1 mb-1">
                    {reel.title}
                  </h3>
                  <div className="flex items-center justify-between text-xs text-neutral-300">
                    <span>Views: {reel.views}</span>
                    <span>{reel.duration}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
