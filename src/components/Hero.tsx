import React, { useState } from 'react';
import { Play, Calendar, Sparkles, Instagram, Youtube, MessageCircle, ArrowRight, ShieldCheck, Zap, Clock, Camera, Video, Award } from 'lucide-react';
import { SocialLinks } from '../types';

interface HeroProps {
  onBookClick: () => void;
  onReelsClick: () => void;
  onOpenIPhoneModal?: () => void;
  socials?: SocialLinks;
  customLogoUrl?: string;
}

export const Hero: React.FC<HeroProps> = ({ onBookClick, onReelsClick, onOpenIPhoneModal, socials, customLogoUrl }) => {
  const [selectedCategory, setSelectedCategory] = useState('Weddings & Events');

  const categories = [
    { label: 'Weddings & Baraat' },
    { label: 'Instagram Reels' },
    { label: 'Pre-Wedding Films' },
    { label: 'Portraits & Fashion' },
    { label: 'Aerial & Drone' },
  ];

  return (
    <section id="hero-section" className="relative min-h-screen flex flex-col justify-between pt-28 pb-16 px-4 sm:px-6 md:px-12 overflow-hidden bg-[#050505]">
      {/* Ambient Dark Cinema Backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,203,254,0.08),transparent_60%)] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050505] via-[#050505]/90 to-[#050505] pointer-events-none" />

      {/* Quiet Studio Location Strip */}
      <div className="relative z-20 max-w-7xl mx-auto w-full flex items-center justify-between text-xs font-sans text-neutral-400 px-2 mb-6">
        <span>Vijayawada &amp; Pan-India</span>
        <span className="hidden sm:inline">Wedding Films · Portraits · Commercial</span>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto w-full text-center flex flex-col items-center my-auto">
        
        {/* Top Tagline & Mobile Workflow Trigger */}
        <div className="flex flex-wrap justify-center items-center gap-3 mb-6 animate-fade-in">
          <p className="text-xs font-heading font-semibold uppercase tracking-[0.22em] text-[#00cbfe]">
            Cinema · Photography · Storytelling
          </p>

          {onOpenIPhoneModal && (
            <button
              onClick={onOpenIPhoneModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-neutral-900/90 hover:bg-neutral-800 text-neutral-200 border border-neutral-800 transition-all cursor-pointer font-heading font-semibold text-[11px] tracking-wide"
              title="Explore our mobile film workflow"
            >
              <span className="text-[#00cbfe]">Shot on iPhone</span>
            </button>
          )}
        </div>

        {/* Brand Logo Emblem Badge displaying CAPTURE CORRECT CREATE */}
        <div className="mb-8 animate-fade-in group transition-transform duration-300 hover:scale-[1.02]">
          <div className="px-6 py-2 rounded-2xl bg-black backdrop-blur-xl border-2 border-[#00cbfe]/60 shadow-[0_0_40px_rgba(0,203,254,0.3)] flex flex-col items-center justify-center relative overflow-hidden">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-28_at_4.14.50_PM_6b28f81b.jpeg"
              alt="iCLICKS — CAPTURE CORRECT CREATE"
              className="h-28 sm:h-36 w-auto object-contain -my-5 select-none"
            />
          </div>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-white font-heading tracking-tight leading-[1.05] mb-6 max-w-5xl text-balance">
          We frame the moments <br className="hidden sm:inline" />
          worth <span className="text-[#00cbfe] italic font-serif font-normal drop-shadow-[0_0_25px_rgba(0,203,254,0.4)]">replaying.</span>
        </h1>

        {/* Sub-description */}
        <p className="max-w-2xl text-neutral-300 text-sm sm:text-base md:text-lg leading-relaxed font-sans mb-8 font-normal">
          <strong className="text-white font-semibold">iCLICKS Studios</strong> is a wedding film and photography collective. From intimate ceremonies to brand stories, we shoot with care and deliver on schedule.
        </p>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto mb-10">
          <button
            onClick={onBookClick}
            className="w-full sm:w-auto px-9 py-4 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold tracking-wide text-sm rounded-full transition-all shadow-[0_0_25px_rgba(0,203,254,0.35)] flex items-center justify-center gap-2.5 transform hover:-translate-y-0.5 cursor-pointer"
          >
            <span>Book Your Date</span>
            <ArrowRight size={16} />
          </button>

          <button
            onClick={onReelsClick}
            className="w-full sm:w-auto px-8 py-4 bg-neutral-900/90 hover:bg-neutral-800 text-white border border-neutral-700 font-heading font-semibold tracking-wide text-sm rounded-full transition-all flex items-center justify-center gap-2.5 group shadow-md cursor-pointer backdrop-blur-md"
          >
            <Play className="w-4 h-4 text-[#00cbfe] fill-[#00cbfe] group-hover:scale-110 transition-transform" />
            <span>Watch Our Films</span>
          </button>
        </div>

        {/* Category Selector Bar */}
        <div className="w-full max-w-3xl bg-[#121212]/90 backdrop-blur-md border border-neutral-800 p-2 sm:p-2.5 rounded-2xl sm:rounded-full shadow-lg mb-6">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {categories.map((cat) => (
              <button
                key={cat.label}
                onClick={() => {
                  setSelectedCategory(cat.label);
                  onBookClick();
                }}
                className={`px-4 py-2 rounded-xl sm:rounded-full text-xs font-heading font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat.label
                    ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_12px_rgba(0,203,254,0.35)]'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
              >
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Social Connect Strip */}
        <div className="flex items-center gap-3 bg-neutral-900/80 backdrop-blur-md px-5 py-2 rounded-full border border-neutral-800 text-xs">
          <span className="text-[11px] font-sans text-neutral-400 mr-1">
            Follow us
          </span>
          {socials?.instagram && (
            <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className="p-1.5 bg-neutral-800 hover:bg-[#00cbfe] hover:text-black rounded-full text-neutral-200 transition-colors" title="Instagram">
              <Instagram size={13} />
            </a>
          )}
          {socials?.youtube && (
            <a href={socials.youtube} target="_blank" rel="noopener noreferrer" className="p-1.5 bg-neutral-800 hover:bg-red-600 hover:text-white rounded-full text-neutral-200 transition-colors" title="YouTube">
              <Youtube size={13} />
            </a>
          )}
          {socials?.whatsapp && (
            <a href={socials.whatsapp.startsWith('http') ? socials.whatsapp : `https://wa.me/${socials.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="p-1.5 bg-neutral-800 hover:bg-emerald-500 hover:text-white rounded-full text-neutral-200 transition-colors" title="WhatsApp">
              <MessageCircle size={13} />
            </a>
          )}
        </div>

      </div>

      {/* Bottom Scroll Indicator */}
      <div className="relative z-20 max-w-7xl mx-auto w-full flex items-center justify-between text-xs font-sans text-neutral-400 px-2 pt-4">
        <div className="flex items-center gap-2 text-xs">
          <ShieldCheck size={14} className="text-[#00cbfe]" />
          <span>Weddings · Pre-Weddings · Commercial Productions</span>
        </div>
        <a 
          href="#why-us-section"
          className="flex items-center gap-1.5 text-[#00cbfe] font-heading font-semibold hover:underline"
        >
          <span>Explore</span>
          <span>↓</span>
        </a>
      </div>
    </section>
  );
};

