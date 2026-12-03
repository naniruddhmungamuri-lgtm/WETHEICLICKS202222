import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  Music,
  Film,
  X,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ArrowUpRight,
  Grid,
  Layers,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { Reel } from '../types';
import {
  extractGoogleDriveFileId,
  getGoogleDriveEmbedUrl,
  getGoogleDriveProxyThumbUrl,
  getGoogleDriveShareUrl,
  getGoogleDriveStreamUrl,
  getGoogleDriveThumbnailUrl,
} from '../lib/googleDrive';

interface ReelsSectionProps {
  reels: Reel[];
  onBookClick?: () => void;
}

function normalizeDirectVideoUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  const url = rawUrl.trim();
  if (/dropbox\.com/i.test(url)) {
    return url.replace(/[?&]dl=0\b/i, '?raw=1').replace(/[?&]dl=1\b/i, '?raw=1');
  }
  return url;
}

function getEmbedUrl(rawUrl?: string, driveFileId?: string): string | null {
  if (driveFileId) {
    return getGoogleDriveEmbedUrl(driveFileId);
  }
  if (!rawUrl) return null;
  const url = rawUrl.trim();

  // YouTube standard, shorts, or youtu.be
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  if (ytMatch?.[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch?.[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
  }

  // Instagram Reel / Post
  const igMatch = url.match(/instagram\.com\/(?:reel|p)\/([a-zA-Z0-9_-]+)/i);
  if (igMatch?.[1]) {
    return `https://www.instagram.com/reel/${igMatch[1]}/embed`;
  }

  // Google Drive shared file link (file/d/, open?id=, uc?id=, thumbnail?id=)
  const gdriveId = extractGoogleDriveFileId(url);
  if (gdriveId) {
    return getGoogleDriveEmbedUrl(gdriveId);
  }

  return null;
}

interface ReelCardVideoProps {
  src: string;
  shouldPlay: boolean;
  posterUrl?: string;
  fallbackAlt?: string;
}

const ReelCardVideo: React.FC<ReelCardVideoProps> = ({ src, shouldPlay, posterUrl, fallbackAlt }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasError, setHasError] = useState(false);
  const [posterStep, setPosterStep] = useState(0);

  const driveIdForPoster = extractGoogleDriveFileId(src) || (posterUrl ? extractGoogleDriveFileId(posterUrl) : null);
  const resolvedPoster =
    posterStep === 0
      ? posterUrl
      : posterStep === 1 && driveIdForPoster
      ? getGoogleDriveThumbnailUrl(driveIdForPoster)
      : undefined;

  useEffect(() => {
    setHasError(false);
    setPosterStep(0);
  }, [src, posterUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || hasError) return;
    if (shouldPlay) {
      el.play().catch(() => {
        // Ignore browser autoplay block if any
      });
    } else {
      el.pause();
    }
  }, [shouldPlay, hasError]);

  if (hasError) {
    if (resolvedPoster) {
      return (
        <img
          src={resolvedPoster}
          alt={fallbackAlt || 'Reel preview'}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setPosterStep((s) => s + 1)}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      );
    }
    return <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a20] via-[#101010] to-[#050505]" />;
  }

  return (
    <video
      ref={videoRef}
      src={src}
      poster={posterUrl}
      muted
      loop
      playsInline
      preload="metadata"
      onLoadedData={(e) => {
        const el = e.currentTarget;
        if (el.videoWidth === 0 && el.videoHeight === 0) {
          setHasError(true);
        }
      }}
      onError={() => setHasError(true)}
      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
    />
  );
};

const DriveCardPoster: React.FC<{ fileId: string; alt: string }> = ({ fileId, alt }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a20] via-[#101010] to-[#050505]" />;
  }

  return (
    <img
      src={getGoogleDriveThumbnailUrl(fileId)}
      alt={alt}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
    />
  );
};

export const ReelsSection: React.FC<ReelsSectionProps> = ({ reels, onBookClick }) => {
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [videoModalReel, setVideoModalReel] = useState<Reel | null>(null);
  const [videoLoadError, setVideoLoadError] = useState(false);
  const [videoCodecUnsupported, setVideoCodecUnsupported] = useState(false);
  const [useDriveEmbedFallback, setUseDriveEmbedFallback] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const allTags: string[] = ['All', ...(Array.from(new Set(reels.flatMap((r) => r.tags || []))) as string[])];
  const filteredReels = selectedTag === 'All' ? reels : reels.filter((r) => (r.tags || []).includes(selectedTag));
  const displayReels = filteredReels.length > 0 ? filteredReels : reels;

  const currentActiveReel = displayReels[activeReelIndex % displayReels.length] || displayReels[0];

  const stopStandaloneAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
  };

  const handleOpenReel = (reel: Reel) => {
    stopStandaloneAudio();
    setVideoLoadError(false);
    setVideoCodecUnsupported(false);
    setUseDriveEmbedFallback(false);
    setVideoModalReel(reel);
  };

  const handleNext = () => {
    if (displayReels.length === 0) return;
    stopStandaloneAudio();
    setActiveReelIndex((prev) => (prev + 1) % displayReels.length);
  };

  const handlePrev = () => {
    if (displayReels.length === 0) return;
    stopStandaloneAudio();
    setActiveReelIndex((prev) => (prev - 1 + displayReels.length) % displayReels.length);
  };

  const togglePlayAudio = (reel: Reel) => {
    if (reel.videoUrl || reel.driveFileId) {
      handleOpenReel(reel);
      return;
    }

    if (!reel.audioUrl) return;

    if (currentActiveReel?.id !== reel.id) {
      const idx = displayReels.findIndex((r) => r.id === reel.id);
      if (idx !== -1) setActiveReelIndex(idx);
      setIsPlaying(true);
      if (audioRef.current) {
        audioRef.current.src = reel.audioUrl;
        audioRef.current.play().catch((e) => console.log('Audio error:', e));
      }
    } else if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      if (audioRef.current) {
        audioRef.current.src = reel.audioUrl;
        audioRef.current.play().catch((e) => console.log('Audio error:', e));
      }
      setIsPlaying(true);
    }
  };

  const getCardStyle = (index: number) => {
    const total = displayReels.length;
    if (total === 0) return {};

    let diff = index - (activeReelIndex % total);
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
    const stepX = isMobile ? 85 : isTablet ? 130 : 175;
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

  const modalDriveId = videoModalReel
    ? videoModalReel.driveFileId || extractGoogleDriveFileId(videoModalReel.videoUrl)
    : null;
  const modalEmbedUrl = videoModalReel
    ? getEmbedUrl(videoModalReel.videoUrl, videoModalReel.driveFileId)
    : null;
  const modalDirectVideoUrl = videoModalReel ? normalizeDirectVideoUrl(videoModalReel.videoUrl) : '';

  return (
    <section id="reels-section" className="py-16 sm:py-24 px-3 sm:px-6 md:px-12 bg-transparent border-t border-white/10 text-white relative overflow-hidden">
      {/* Standalone Audio Player (only loaded when a reel actually has its own audioUrl) */}
      <audio
        ref={audioRef}
        onEnded={() => setIsPlaying(false)}
        src={currentActiveReel?.audioUrl || undefined}
      />

      {/* FULLSCREEN THEATER VIDEO MODAL FOR ORIGINAL UPLOADED REELS */}
      {videoModalReel && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-6 animate-fade-in"
          onClick={() => setVideoModalReel(null)}
        >
          <div
            className="relative w-full max-w-3xl glass-surface-strong rounded-3xl overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/12 bg-white/[0.04]">
              <div className="flex items-center gap-2">
                <Film className="text-[#00cbfe]" size={20} />
                <div>
                  <h3 className="font-heading font-extrabold text-white text-base leading-tight">
                    {videoModalReel.title}
                  </h3>
                  <span className="text-[10px] font-heading font-bold text-[#00cbfe] uppercase">
                    {videoModalReel.category}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setVideoModalReel(null)}
                className="p-2.5 text-neutral-300 hover:text-white glass-pill hover:bg-white/15 rounded-full transition-colors"
                aria-label="Close reel player"
              >
                <X size={20} />
              </button>
            </div>

            <div className="relative flex-1 bg-black flex flex-col items-center justify-center overflow-hidden p-3 sm:p-5 min-h-[320px]">
              {videoModalReel.videoUrl || modalDriveId ? (
                modalDriveId ? (
                  <div className="w-full flex flex-col items-center gap-3">
                    {!useDriveEmbedFallback ? (
                      <video
                        key={`drive-${modalDriveId}`}
                        src={getGoogleDriveStreamUrl(modalDriveId)}
                        poster={getGoogleDriveProxyThumbUrl(modalDriveId)}
                        controls
                        autoPlay
                        playsInline
                        onError={() => setUseDriveEmbedFallback(true)}
                        className="w-full max-h-[68vh] rounded-2xl bg-black object-contain"
                      />
                    ) : (
                      <div className="w-full max-w-[400px] sm:max-w-full aspect-[9/16] sm:aspect-video max-h-[66vh] mx-auto rounded-2xl overflow-hidden bg-black">
                        <iframe
                          src={getGoogleDriveEmbedUrl(modalDriveId)}
                          title={videoModalReel.title}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 w-full px-1 text-[11px] text-neutral-400">
                      <button
                        type="button"
                        onClick={() => setUseDriveEmbedFallback((prev) => !prev)}
                        className="text-neutral-300 hover:text-white underline cursor-pointer"
                      >
                        {useDriveEmbedFallback ? 'Use Direct Video Player' : 'Switch to Google Drive Player'}
                      </button>
                      <a
                        href={getGoogleDriveShareUrl(modalDriveId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#00cbfe] hover:underline shrink-0"
                      >
                        Open in Drive <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                ) : modalEmbedUrl ? (
                  <div className="w-full flex flex-col items-center gap-2.5">
                    <div className="w-full aspect-video max-h-[66vh] rounded-2xl overflow-hidden bg-black">
                      <iframe
                        src={modalEmbedUrl}
                        title={videoModalReel.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  </div>
                ) : videoLoadError ? (
                  <div className="text-center space-y-3 py-12 px-6 max-w-md">
                    <AlertCircle size={32} className="text-amber-400 mx-auto" />
                    <p className="text-sm text-white font-heading font-semibold">
                      Video file is not reachable on this host yet.
                    </p>
                    <p className="text-xs text-neutral-400 font-sans leading-relaxed">
                      If this reel was uploaded locally in preview mode, redeploy the updated <code className="text-[#00cbfe]">public/uploads</code> folder or use Google Drive, YouTube, Vimeo, or a direct MP4 URL so it streams on the live domain.
                    </p>
                  </div>
                ) : (
                  <div className="w-full flex flex-col items-center gap-3">
                    <video
                      key={modalDirectVideoUrl}
                      src={modalDirectVideoUrl}
                      controls
                      autoPlay
                      playsInline
                      onLoadedData={(e) => {
                        const el = e.currentTarget;
                        if (el.videoWidth === 0 && el.videoHeight === 0) {
                          setVideoCodecUnsupported(true);
                        } else {
                          setVideoCodecUnsupported(false);
                        }
                      }}
                      onError={() => setVideoLoadError(true)}
                      className="w-full max-h-[70vh] rounded-2xl bg-black object-contain"
                    />
                    {videoCodecUnsupported && (
                      <div className="w-full max-w-lg rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-2.5 text-center text-xs text-amber-200">
                        This video uses HEVC/H.265 encoding which some desktop browsers play as audio-only. Re-upload via the studio portal to convert it to H.264, or{' '}
                        <a
                          href={modalDirectVideoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline font-semibold text-[#00cbfe]"
                        >
                          open video directly
                        </a>
                        .
                      </div>
                    )}
                  </div>
                )
              ) : videoModalReel.audioUrl ? (
                <div className="text-center space-y-4 max-w-md w-full py-10 px-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#00cbfe]/15 border border-[#00cbfe]/30 text-[#00cbfe] flex items-center justify-center mx-auto">
                    <Music size={28} />
                  </div>
                  <h4 className="text-lg font-bold text-white font-heading">{videoModalReel.title}</h4>
                  <p className="text-xs text-neutral-400 font-sans">
                    {videoModalReel.category} · {videoModalReel.duration}
                  </p>
                  <audio src={videoModalReel.audioUrl} controls autoPlay className="w-full" />
                </div>
              ) : (
                <div className="text-center space-y-3 py-12 px-4">
                  <Film size={32} className="text-neutral-600 mx-auto" />
                  <p className="text-sm text-neutral-300 font-heading font-semibold">
                    No video source attached to this reel yet.
                  </p>
                  <p className="text-xs text-neutral-400 font-sans">
                    Upload an MP4 file or paste a Google Drive / YouTube / Vimeo link from the Admin Dashboard.
                  </p>
                </div>
              )}

              {videoModalReel.videoUrl && videoModalReel.audioUrl && (
                <div className="w-full max-w-md mt-4 pt-3 border-t border-white/10">
                  <p className="text-[11px] font-mono text-neutral-400 mb-1.5">Separate Soundtrack</p>
                  <audio src={videoModalReel.audioUrl} controls className="w-full" />
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-white/[0.04] border-t border-white/12 flex items-center justify-between font-heading font-medium text-xs text-neutral-300">
              <span>{videoModalReel.category}</span>
              <span>{videoModalReel.duration}</span>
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
            <div className="glass-pill rounded-full p-1 flex items-center shadow-md">
              <button
                onClick={() => setViewMode('3d')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === '3d'
                    ? 'bg-[#00cbfe] text-black shadow-sm'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Layers size={14} /> Deck View
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-[#00cbfe] text-black shadow-sm'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Grid size={14} /> Grid View
              </button>
            </div>

            {/* Play Active Reel Button or Audio Track Pill */}
            {currentActiveReel && (currentActiveReel.videoUrl || currentActiveReel.driveFileId || currentActiveReel.audioUrl) && (
              <div className="glass-pill rounded-full px-3.5 py-1.5 flex items-center gap-3 shadow-md">
                {currentActiveReel.videoUrl || currentActiveReel.driveFileId ? (
                  <Film className="w-4 h-4 text-[#00cbfe]" />
                ) : (
                  <Music className="w-4 h-4 text-[#00cbfe]" />
                )}
                <span className="text-xs font-heading font-bold text-white truncate max-w-[140px]">
                  {currentActiveReel.title}
                </span>
                <button
                  onClick={() => togglePlayAudio(currentActiveReel)}
                  className="p-1.5 rounded-full bg-[#00cbfe] text-black hover:bg-sky-300 transition-transform"
                  aria-label={currentActiveReel.videoUrl || currentActiveReel.driveFileId ? 'Watch active reel' : 'Play audio track'}
                >
                  {isPlaying && !(currentActiveReel.videoUrl || currentActiveReel.driveFileId) ? <Pause size={12} /> : <Play size={12} />}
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
                    : 'glass-pill text-neutral-300 hover:text-white hover:border-white/30'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Empty state when no reels exist */}
        {displayReels.length === 0 && (
          <div className="py-20 px-6 text-center glass-surface rounded-3xl max-w-xl mx-auto my-8">
            <div className="w-16 h-16 bg-[#00cbfe]/15 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#00cbfe] border border-[#00cbfe]/35">
              <Film size={32} />
            </div>
            <h3 className="text-xl font-bold text-white font-heading mb-2">Reels Coming Soon</h3>
            <p className="text-neutral-300 text-xs font-sans max-w-md mx-auto mb-6 leading-relaxed">
              Our latest wedding highlights and short films will be shared here shortly.
            </p>
            {onBookClick && (
              <button
                onClick={onBookClick}
                className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-300 text-black font-heading font-bold text-xs tracking-wide rounded-full transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)]"
              >
                Book Your Date
              </button>
            )}
          </div>
        )}

        {/* 3D FANNED CAROUSEL SHOWCASE */}
        {viewMode === '3d' && displayReels.length > 0 && (
          <div className="relative w-full py-8 sm:py-14 flex flex-col items-center">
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
                const directUrl = normalizeDirectVideoUrl(reel.videoUrl);
                const driveId = reel.driveFileId || extractGoogleDriveFileId(reel.videoUrl);
                const isDirectVideo = Boolean(directUrl && !getEmbedUrl(directUrl, reel.driveFileId));

                return (
                  <div
                    key={reel.id}
                    onClick={() => {
                      if (!isCenter) {
                        stopStandaloneAudio();
                        setActiveReelIndex(index);
                      } else {
                        handleOpenReel(reel);
                      }
                    }}
                    style={style}
                    className={`absolute top-0 w-[210px] sm:w-[260px] md:w-[290px] aspect-[9/16] rounded-[28px] overflow-hidden bg-black border cursor-pointer select-none shadow-2xl transition-all duration-300 group ${
                      isCenter
                        ? 'border-[#00cbfe] ring-4 ring-[#00cbfe]/30 shadow-[0_20px_50px_rgba(0,0,0,0.35)]'
                        : 'border-white/20 hover:border-white/60 hover:brightness-110'
                    }`}
                  >
                    {/* Render Actual Uploaded Video Preview, Google Drive Stream+Poster, or Fallback Backdrop */}
                    {isDirectVideo ? (
                      <ReelCardVideo src={directUrl} shouldPlay={isCenter} />
                    ) : driveId ? (
                      <ReelCardVideo
                        src={getGoogleDriveStreamUrl(driveId)}
                        shouldPlay={isCenter}
                        posterUrl={getGoogleDriveProxyThumbUrl(driveId)}
                        fallbackAlt={reel.title}
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a20] via-[#101010] to-[#050505]" />
                    )}

                    <div className="absolute top-3.5 right-3.5 z-20 pointer-events-none flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20">
                      <span className="text-[9px] font-heading font-extrabold text-white tracking-wider uppercase">
                        iCLICKS
                      </span>
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent opacity-85 pointer-events-none" />

                    <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none">
                      <span className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-heading font-bold text-white uppercase tracking-wider border border-white/20">
                        {reel.category}
                      </span>
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                      <div
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full backdrop-blur-md flex items-center justify-center transition-all ${
                          isCenter
                            ? 'scale-100 bg-black/55 border border-[#00cbfe]/70 text-[#00cbfe] group-hover:bg-[#00cbfe] group-hover:text-black shadow-lg'
                            : 'scale-90 bg-white/85 text-[#1B1512] group-hover:scale-105'
                        }`}
                      >
                        <Play size={20} className="ml-0.5 fill-current" />
                      </div>
                    </div>

                    <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 z-20 pointer-events-none text-left">
                      <h3 className="text-base sm:text-lg font-extrabold text-white font-heading leading-snug line-clamp-2">
                        {reel.title}
                      </h3>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Controls */}
            <div className="w-full max-w-4xl mt-8 sm:mt-12 flex flex-col md:flex-row items-center justify-between gap-6 px-4">
              <div className="flex items-center gap-3 w-full md:w-auto justify-center md:justify-start">
                <button
                  onClick={onBookClick}
                  className="px-6 sm:px-8 py-3.5 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold text-xs tracking-wide rounded-full transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center gap-2 transform hover:-translate-y-0.5"
                >
                  Book Your Date <ArrowUpRight size={16} className="text-black" />
                </button>

                <button
                  onClick={() => currentActiveReel && handleOpenReel(currentActiveReel)}
                  className="px-5 sm:px-6 py-3.5 glass-pill hover:bg-white/15 text-white font-heading font-semibold text-xs tracking-wide rounded-full transition-all shadow-sm"
                >
                  Watch Full Reel
                </button>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={handlePrev}
                  className="w-10 h-10 rounded-full glass-pill text-white hover:bg-[#00cbfe] hover:text-black transition-all flex items-center justify-center shadow-md active:scale-95"
                  title="Previous Reel"
                >
                  <ChevronLeft size={20} />
                </button>

                <div className="flex items-center gap-1.5">
                  {displayReels.slice(0, 10).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        stopStandaloneAudio();
                        setActiveReelIndex(idx);
                      }}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeReelIndex % displayReels.length
                          ? 'w-6 bg-[#00cbfe]'
                          : 'w-2 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={handleNext}
                  className="w-10 h-10 rounded-full glass-pill text-white hover:bg-[#00cbfe] hover:text-black transition-all flex items-center justify-center shadow-md active:scale-95"
                  title="Next Reel"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="https://wa.me/919876543210?text=Hi%20iCLICKS!%20I%20saw%20your%20Reel%20Showcase%20and%20want%20to%20book%20a%20creator."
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

        {/* GRID VIEW */}
        {viewMode === 'grid' && displayReels.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {displayReels.map((reel) => {
              const directUrl = normalizeDirectVideoUrl(reel.videoUrl);
              const driveId = reel.driveFileId || extractGoogleDriveFileId(reel.videoUrl);
              const isDirectVideo = Boolean(directUrl && !getEmbedUrl(directUrl, reel.driveFileId));

              return (
                <div
                  key={reel.id}
                  onClick={() => handleOpenReel(reel)}
                  className="group relative aspect-[9/16] rounded-3xl overflow-hidden bg-black border border-neutral-800 hover:border-[#00cbfe] transition-all duration-300 cursor-pointer shadow-md hover:shadow-2xl flex flex-col justify-between p-5"
                >
                  {isDirectVideo ? (
                    <ReelCardVideo src={directUrl} shouldPlay />
                  ) : driveId ? (
                    <ReelCardVideo
                      src={getGoogleDriveStreamUrl(driveId)}
                      shouldPlay
                      posterUrl={getGoogleDriveProxyThumbUrl(driveId)}
                      fallbackAlt={reel.title}
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0e1a20] via-[#101010] to-[#050505]" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent opacity-85 pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-[10px] font-heading font-extrabold text-white uppercase">
                      {reel.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-heading text-white font-semibold">
                      iCLICKS
                    </span>
                  </div>

                  <div className="relative z-10 self-center my-auto w-14 h-14 rounded-full bg-black/55 border border-[#00cbfe]/70 text-[#00cbfe] flex items-center justify-center group-hover:bg-[#00cbfe] group-hover:text-black transition-all shadow-xl">
                    <Play size={22} className="ml-0.5 fill-current" />
                  </div>

                  <div className="relative z-10 text-left">
                    <h3 className="text-lg font-extrabold text-white font-heading line-clamp-1">
                      {reel.title}
                    </h3>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
