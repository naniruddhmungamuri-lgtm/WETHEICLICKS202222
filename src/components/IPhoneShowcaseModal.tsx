import React, { useState } from 'react';
import { X, Sparkles, Film, Volume2, ShieldCheck, ArrowRight, CheckCircle2, Play, Sliders } from 'lucide-react';

interface IPhoneShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookNow: () => void;
}

export const IPhoneShowcaseModal: React.FC<IPhoneShowcaseModalProps> = ({
  isOpen,
  onClose,
  onBookNow,
}) => {
  const [activeFeature, setActiveFeature] = useState<'4k' | 'log' | 'audio' | 'zoom'>('4k');
  const [logGraded, setLogGraded] = useState(true);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl glass-surface-strong border-[#00cbfe]/35 rounded-3xl overflow-hidden my-auto">
        {/* Top Header */}
        <div className="relative bg-white/[0.03] border-b border-white/10 p-4 sm:p-5 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold font-heading text-white">Shot on iPhone</h3>
            <p className="text-xs font-sans text-slate-400">Same-Day Mobile Films &amp; Reels</p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full glass-pill text-slate-300 hover:text-white transition-all"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="p-5 sm:p-8 space-y-6">
          {/* Hero Banner inside popup */}
          <div className="text-center space-y-2">
            <p className="text-xs font-heading font-bold uppercase tracking-[0.2em] text-[#00cbfe]">
              Mobile Cinema Workflow
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white font-heading tracking-tight text-balance">
              Shot on iPhone, Graded Like Film
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto font-sans leading-relaxed">
              We shoot every celebration and vertical story exclusively on stabilized iPhone Pro rigs in 4K Apple Log so you receive crisp, color-graded reels the very same day.
            </p>
          </div>

          {/* Interactive Feature Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              onClick={() => setActiveFeature('4k')}
              className={`p-3 rounded-2xl text-left transition-all ${
                activeFeature === '4k'
                  ? 'glass-accent border-[#00cbfe] text-white'
                  : 'glass-subtle text-slate-400 hover:text-white'
              }`}
            >
              <Film size={18} className={activeFeature === '4k' ? 'text-[#00cbfe] mb-1' : 'mb-1'} />
              <p className="text-xs font-bold font-heading">4K 120fps</p>
              <p className="text-[11px] font-sans opacity-80">Smooth Slow Motion</p>
            </button>

            <button
              onClick={() => setActiveFeature('log')}
              className={`p-3 rounded-2xl text-left transition-all ${
                activeFeature === 'log'
                  ? 'glass-accent border-[#00cbfe] text-white'
                  : 'glass-subtle text-slate-400 hover:text-white'
              }`}
            >
              <Sliders size={18} className={activeFeature === 'log' ? 'text-[#00cbfe] mb-1' : 'mb-1'} />
              <p className="text-xs font-bold font-heading">Apple Log</p>
              <p className="text-[11px] font-sans opacity-80">Film Color Grading</p>
            </button>

            <button
              onClick={() => setActiveFeature('audio')}
              className={`p-3 rounded-2xl text-left transition-all ${
                activeFeature === 'audio'
                  ? 'glass-accent border-[#00cbfe] text-white'
                  : 'glass-subtle text-slate-400 hover:text-white'
              }`}
            >
              <Volume2 size={18} className={activeFeature === 'audio' ? 'text-[#00cbfe] mb-1' : 'mb-1'} />
              <p className="text-xs font-bold font-heading">Clean Audio</p>
              <p className="text-[11px] font-sans opacity-80">Live Sound Capture</p>
            </button>

            <button
              onClick={() => setActiveFeature('zoom')}
              className={`p-3 rounded-2xl text-left transition-all ${
                activeFeature === 'zoom'
                  ? 'glass-accent border-[#00cbfe] text-white'
                  : 'glass-subtle text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck size={18} className={activeFeature === 'zoom' ? 'text-[#00cbfe] mb-1' : 'mb-1'} />
              <p className="text-xs font-bold font-heading">5x Telephoto</p>
              <p className="text-[11px] font-sans opacity-80">Candid Portraits</p>
            </button>
          </div>

          {/* Interactive Feature Showcase Card */}
          <div className="glass-surface rounded-2xl p-5 sm:p-6 space-y-4">
            {activeFeature === '4k' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-bold font-heading text-white flex items-center gap-2">
                    <Film className="text-[#00cbfe]" size={20} /> Smooth Slow-Motion Moments
                  </h4>
                  <span className="text-xs font-sans text-[#00cbfe] font-semibold">
                    ProRes 422
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  From dramatic varmala entrances and flower showers to lively dance floors, 4K 120fps capture turns fast moments into graceful slow motion.
                </p>
                <div className="relative rounded-xl overflow-hidden glass-subtle p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <span className="text-xs font-sans font-medium text-white">Varmala &amp; Entry Coverage</span>
                    <span className="text-xs font-sans bg-[#00cbfe] text-black font-semibold px-2.5 py-0.5 rounded">
                      10-Bit Color
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center font-sans">
                    <div className="glass-subtle rounded-lg p-3">
                      <span className="text-[11px] text-slate-400 block">Resolution</span>
                      <span className="text-sm font-bold text-white tabular-nums">3840×2160</span>
                    </div>
                    <div className="glass-subtle rounded-lg p-3">
                      <span className="text-[11px] text-slate-400 block">Frame Rate</span>
                      <span className="text-sm font-bold text-[#00cbfe] tabular-nums">120 fps</span>
                    </div>
                    <div className="glass-subtle rounded-lg p-3">
                      <span className="text-[11px] text-slate-400 block">Format</span>
                      <span className="text-sm font-bold text-white">ProRes 422</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeFeature === 'log' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-bold font-heading text-white flex items-center gap-2">
                    <Sliders className="text-[#00cbfe]" size={20} /> Natural Skin Tones &amp; Film Color
                  </h4>
                  <button
                    onClick={() => setLogGraded(!logGraded)}
                    className="text-xs font-sans bg-[#00cbfe] hover:bg-sky-300 text-black px-3 py-1 rounded-lg font-bold transition-all"
                  >
                    Preview: {logGraded ? 'Graded Film Look' : 'Flat Log'}
                  </button>
                </div>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  Shooting in Apple Log preserves detail across bright sunlit mandaps and warm evening lights, letting our editors grade every frame seamlessly into your wedding film.
                </p>
                <div className="relative rounded-xl overflow-hidden glass-subtle p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-sans text-white">
                      {logGraded ? 'Finished Color Grade' : 'Unedited Camera Log'}
                    </span>
                    <span className="text-xs font-sans text-[#00cbfe]">In-House Grading</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2 h-8">
                    <div className={`rounded-md transition-all duration-500 ${logGraded ? 'bg-amber-500' : 'bg-amber-900/40'}`} />
                    <div className={`rounded-md transition-all duration-500 ${logGraded ? 'bg-rose-500' : 'bg-rose-900/40'}`} />
                    <div className={`rounded-md transition-all duration-500 ${logGraded ? 'bg-[#00cbfe]' : 'bg-sky-900/40'}`} />
                    <div className={`rounded-md transition-all duration-500 ${logGraded ? 'bg-emerald-500' : 'bg-emerald-900/40'}`} />
                    <div className={`rounded-md transition-all duration-500 ${logGraded ? 'bg-yellow-400' : 'bg-yellow-900/40'}`} />
                  </div>
                </div>
              </div>
            )}

            {activeFeature === 'audio' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-bold font-heading text-white flex items-center gap-2">
                    <Volume2 className="text-[#00cbfe]" size={20} /> Clear Vows, Music &amp; Ambient Sound
                  </h4>
                  <span className="text-xs font-sans text-emerald-400 font-medium">
                    Directional Audio
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  From quiet laughter during family rituals to the energy of the dhol and shehnai, clean directional audio brings your short reels to life.
                </p>
                <div className="p-4 glass-subtle rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#00cbfe]/20 text-[#00cbfe] flex items-center justify-center">
                      <Volume2 size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white font-heading">Baraat &amp; Ceremony Audio</p>
                      <p className="text-[11px] font-sans text-slate-400">Balanced ambient &amp; voice capture</p>
                    </div>
                  </div>
                  <div className="flex gap-1 h-6 items-center">
                    <div className="w-1 bg-[#00cbfe] h-full animate-pulse" />
                    <div className="w-1 bg-[#00cbfe] h-2/3 animate-bounce" />
                    <div className="w-1 bg-[#00cbfe] h-full animate-pulse" />
                    <div className="w-1 bg-[#00cbfe] h-1/2 animate-bounce" />
                  </div>
                </div>
              </div>
            )}

            {activeFeature === 'zoom' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-bold font-heading text-white flex items-center gap-2">
                    <ShieldCheck className="text-[#00cbfe]" size={20} /> Discreet Candid Portraits
                  </h4>
                  <span className="text-xs font-sans text-purple-300 font-medium">
                    120mm Telephoto
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  The 5x optical lens lets our crew capture emotional reactions and fine jewelry details from a respectful distance during solemn rituals.
                </p>
                <div className="relative rounded-xl overflow-hidden glass-subtle p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-sans font-medium text-white">Intimate Ceremony Framing</span>
                    <span className="text-xs font-sans text-purple-300">f/2.8 · Optical Stabilization</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center font-sans">
                    <div className="glass-subtle rounded-lg p-3">
                      <span className="text-[11px] text-slate-400 block">Focal Length</span>
                      <span className="text-sm font-bold text-white tabular-nums">120 mm</span>
                    </div>
                    <div className="glass-subtle rounded-lg p-3">
                      <span className="text-[11px] text-slate-400 block">Optical Zoom</span>
                      <span className="text-sm font-bold text-[#00cbfe] tabular-nums">5.0×</span>
                    </div>
                    <div className="glass-subtle rounded-lg p-3">
                      <span className="text-[11px] text-slate-400 block">Stabilization</span>
                      <span className="text-sm font-bold text-white">Sensor-Shift</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs font-sans text-slate-400">
              <CheckCircle2 size={14} className="text-[#00cbfe]" />
              <span>Available across India &amp; destination celebrations</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-3 rounded-full glass-pill text-slate-200 font-heading font-semibold text-xs tracking-wide transition-all"
              >
                Back to Site
              </button>

              <button
                onClick={() => {
                  onClose();
                  onBookNow();
                }}
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#00cbfe] hover:bg-sky-300 text-black font-heading font-bold text-xs tracking-wide transition-all shadow-[0_0_20px_rgba(0,203,254,0.4)] flex items-center justify-center gap-2"
              >
                <span>Book Mobile Coverage</span> <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
