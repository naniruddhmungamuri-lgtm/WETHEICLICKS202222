import React, { useState } from 'react';
import { Calendar, Film, Lock, ShieldCheck, Menu, X, Instagram, Facebook, MessageCircle, Clock, Users } from 'lucide-react';
import { IClicksLogo } from './IClicksLogo';
import { SocialLinks } from '../types';

interface HeaderProps {
  activeTab: 'client' | 'team' | 'admin';
  setActiveTab: (tab: 'client' | 'team' | 'admin') => void;
  onNavigateSection?: (sectionId: string) => void;
  onOpenIPhoneModal?: () => void;
  onOpenTrackerModal?: () => void;
  socials?: SocialLinks;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onNavigateSection,
  onOpenIPhoneModal,
  onOpenTrackerModal,
  socials,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (sectionId: string) => {
    setActiveTab('client');
    setMobileMenuOpen(false);
    if (onNavigateSection) {
      onNavigateSection(sectionId);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="bg-black/72 backdrop-blur-2xl border-b border-white/14 text-white flex justify-between items-center w-full px-5 md:px-12 py-3 z-50 fixed top-0 left-0 shadow-[0_10px_36px_rgba(0,0,0,0.72),inset_0_-1px_0_rgba(255,255,255,0.06)]">
      {/* Brand Logo & Name */}
      <div className="flex items-center gap-3">
        <button
          className="lg:hidden p-2 hover:bg-white/10 rounded-xl transition-colors"
          onClick={(e) => {
            e.stopPropagation();
            setMobileMenuOpen(!mobileMenuOpen);
          }}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={22} className="text-[#00cbfe]" /> : <Menu size={22} className="text-[#00cbfe]" />}
        </button>

        <IClicksLogo size="md" theme="dark" customLogoUrl={socials?.customLogoUrl} onClick={() => handleNavClick('hero-section')} />
      </div>

      {/* Desktop Navigation Links */}
      <nav className="hidden lg:flex items-center gap-7 text-xs font-heading font-semibold tracking-wide text-neutral-200">
        <button onClick={() => handleNavClick('why-us-section')} className="hover:text-[#00cbfe] transition-colors whitespace-nowrap shrink-0">
          About
        </button>

        <button onClick={() => handleNavClick('team-section')} className="hover:text-[#00cbfe] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0">
          <Users className="w-3.5 h-3.5 text-[#00cbfe]" /> Our Crew
        </button>

        {onOpenIPhoneModal && (
          <button
            onClick={onOpenIPhoneModal}
            className="hover:text-[#00cbfe] transition-colors flex items-center gap-1 text-[#00cbfe] font-bold whitespace-nowrap shrink-0"
          >
            Shot on iPhone
          </button>
        )}

        <button onClick={() => handleNavClick('reels-section')} className="hover:text-[#00cbfe] transition-colors whitespace-nowrap shrink-0">
          Films & Reels
        </button>
        <button onClick={() => handleNavClick('packages-section')} className="hover:text-[#00cbfe] transition-colors whitespace-nowrap shrink-0">
          Packages
        </button>
        <button onClick={() => handleNavClick('reviews-section')} className="hover:text-[#00cbfe] transition-colors whitespace-nowrap shrink-0">
          Reviews
        </button>

        {onOpenTrackerModal && (
          <button
            onClick={onOpenTrackerModal}
            className="hover:text-emerald-300 transition-colors flex items-center gap-1.5 text-emerald-400 font-bold whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-400" /> Track Booking
          </button>
        )}

        <button onClick={() => handleNavClick('booking-section')} className="text-black font-bold hover:bg-sky-300 transition-all flex items-center gap-1.5 bg-[#00cbfe] px-4 py-2 rounded-full shadow-[0_0_20px_rgba(0,203,254,0.4)] cursor-pointer whitespace-nowrap shrink-0">
          Book Your Date
        </button>
      </nav>

      {/* Social Media Quick Connect & Role Switcher */}
      <div className="flex items-center gap-3">
        {/* Live Social Media Links in Header */}
        <div className="hidden xl:flex items-center gap-2 border-r border-white/15 pr-3">
          {socials?.instagram && (
            <a
              href={socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram"
              className="p-1.5 glass-pill hover:bg-[#00cbfe] hover:text-black rounded-lg text-neutral-200 transition-all"
            >
              <Instagram size={14} />
            </a>
          )}
          {socials?.whatsapp && (
            <a
              href={socials.whatsapp.startsWith('http') ? socials.whatsapp : `https://wa.me/${socials.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              title="WhatsApp"
              className="p-1.5 glass-pill hover:bg-emerald-600 hover:text-white rounded-lg text-neutral-200 transition-all"
            >
              <MessageCircle size={14} />
            </a>
          )}
        </div>

        {/* View Switcher Pill */}
        <div className="glass-pill p-1 rounded-full flex items-center gap-1">
          <button
            onClick={() => setActiveTab('client')}
            className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'client'
                ? 'bg-[#00cbfe] text-black font-extrabold shadow-[0_0_16px_rgba(0,203,254,0.45)]'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <span>Website</span>
          </button>

          <button
            onClick={() => setActiveTab('team')}
            className={`px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'team'
                ? 'bg-white/15 text-white font-bold border border-white/25 shadow-sm'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Lock className="w-3 h-3" />
            <span>Crew</span>
          </button>

          <button
            onClick={() => setActiveTab('admin')}
            className={`px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'admin'
                ? 'bg-gradient-to-r from-[#00cbfe] to-sky-500 text-black font-bold shadow-[0_0_16px_rgba(0,203,254,0.35)]'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            <span>Admin</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[68px] bg-black/90 backdrop-blur-2xl border-b border-white/15 p-6 flex flex-col gap-4 shadow-2xl animate-in slide-in-from-top-2 z-50">
          <button
            onClick={() => handleNavClick('why-us-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-200 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-white/10"
          >
            About iCLICKS
          </button>
          <button
            onClick={() => handleNavClick('team-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-200 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-white/10"
          >
            <Users className="w-4 h-4 text-[#00cbfe]" /> Our Crew
          </button>
          <button
            onClick={() => handleNavClick('reels-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-200 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-white/10"
          >
            <Film className="w-4 h-4 text-[#00cbfe]" /> Films & Reels
          </button>
          <button
            onClick={() => handleNavClick('packages-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-200 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-white/10"
          >
            <Calendar className="w-4 h-4 text-[#00cbfe]" /> Packages
          </button>
          <button
            onClick={() => handleNavClick('reviews-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-200 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-white/10"
          >
            Reviews
          </button>
          {onOpenTrackerModal && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenTrackerModal();
              }}
              className="flex items-center gap-3 text-left py-2 text-emerald-400 font-bold font-heading text-sm border-b border-white/10"
            >
              <Clock className="w-4 h-4 text-emerald-400" /> Track Booking
            </button>
          )}
          <button
            onClick={() => handleNavClick('booking-section')}
            className="flex items-center justify-center gap-2 text-center py-3 bg-[#00cbfe] rounded-xl text-black font-bold font-heading text-sm shadow-lg"
          >
            <Calendar className="w-4 h-4" /> Book Your Date
          </button>

          {/* Social Links inside Mobile Drawer */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-center gap-4">
            {socials?.instagram && (
              <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className="p-2.5 glass-pill rounded-xl text-neutral-200 hover:text-[#00cbfe]">
                <Instagram size={18} />
              </a>
            )}
            {socials?.facebook && (
              <a href={socials.facebook} target="_blank" rel="noopener noreferrer" className="p-2.5 glass-pill rounded-xl text-neutral-200 hover:text-[#00cbfe]">
                <Facebook size={18} />
              </a>
            )}
            {socials?.whatsapp && (
              <a href={socials.whatsapp.startsWith('http') ? socials.whatsapp : `https://wa.me/${socials.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="p-2.5 glass-pill rounded-xl text-neutral-200 hover:text-[#00cbfe]">
                <MessageCircle size={18} />
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
