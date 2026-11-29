import React, { useState } from 'react';
import { Calendar, Film, Lock, ShieldCheck, Menu, X, Instagram, Youtube, Facebook, MessageCircle, Phone, Clock, Users } from 'lucide-react';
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
    <header className="bg-[#050505]/95 backdrop-blur-xl border-b border-neutral-800/80 text-white flex justify-between items-center w-full px-5 md:px-12 py-3.5 z-50 fixed top-0 left-0 shadow-[0_4px_25px_rgba(0,0,0,0.8)]">
      {/* Brand Logo & Name */}
      <div className="flex items-center gap-3">
        <button
          className="lg:hidden p-2 hover:bg-neutral-800 rounded-xl transition-colors"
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
      <nav className="hidden lg:flex items-center gap-7 text-xs font-heading font-semibold tracking-wide text-neutral-300">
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
            className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 text-emerald-400 font-bold whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-400" /> Track Booking
          </button>
        )}

        <button onClick={() => handleNavClick('booking-section')} className="text-black font-bold hover:bg-sky-400 transition-all flex items-center gap-1.5 bg-[#00cbfe] px-4 py-2 rounded-full shadow-[0_0_15px_rgba(0,203,254,0.3)] cursor-pointer whitespace-nowrap shrink-0">
          Book Your Date
        </button>
      </nav>

      {/* Social Media Quick Connect & Role Switcher */}
      <div className="flex items-center gap-3">
        {/* Live Social Media Links in Header */}
        <div className="hidden xl:flex items-center gap-2 border-r border-neutral-800 pr-3">
          {socials?.instagram && (
            <a
              href={socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram"
              className="p-1.5 bg-neutral-900 hover:bg-[#00cbfe] hover:text-black rounded-lg text-neutral-300 transition-all border border-neutral-800"
            >
              <Instagram size={14} />
            </a>
          )}
          {socials?.youtube && (
            <a
              href={socials.youtube}
              target="_blank"
              rel="noopener noreferrer"
              title="YouTube"
              className="p-1.5 bg-neutral-900 hover:bg-red-600 hover:text-white rounded-lg text-neutral-300 transition-all border border-neutral-800"
            >
              <Youtube size={14} />
            </a>
          )}
          {socials?.whatsapp && (
            <a
              href={socials.whatsapp.startsWith('http') ? socials.whatsapp : `https://wa.me/${socials.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              title="WhatsApp"
              className="p-1.5 bg-neutral-900 hover:bg-emerald-600 hover:text-white rounded-lg text-neutral-300 transition-all border border-neutral-800"
            >
              <MessageCircle size={14} />
            </a>
          )}
        </div>

        {/* View Switcher Pill */}
        <div className="bg-neutral-900 border border-neutral-800 p-1 rounded-full flex items-center gap-1">
          <button
            onClick={() => setActiveTab('client')}
            className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'client'
                ? 'bg-[#00cbfe] text-black font-extrabold shadow-[0_0_12px_rgba(0,203,254,0.4)]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <span>Website</span>
          </button>

          <button
            onClick={() => setActiveTab('team')}
            className={`px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'team'
                ? 'bg-neutral-800 text-white font-bold border border-neutral-700 shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Lock className="w-3 h-3" />
            <span>Crew</span>
          </button>

          <button
            onClick={() => setActiveTab('admin')}
            className={`px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'admin'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_0_12px_rgba(59,130,246,0.3)]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            <span>Studio</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[65px] bg-neutral-950/98 backdrop-blur-2xl border-b border-neutral-800 p-6 flex flex-col gap-4 shadow-2xl animate-in slide-in-from-top-2 z-50">
          <button
            onClick={() => handleNavClick('why-us-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-300 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-neutral-800/50"
          >
            About iCLICKS
          </button>
          <button
            onClick={() => handleNavClick('team-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-300 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-neutral-800/50"
          >
            <Users className="w-4 h-4 text-[#00cbfe]" /> Our Crew
          </button>
          <button
            onClick={() => handleNavClick('reels-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-300 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-neutral-800/50"
          >
            <Film className="w-4 h-4 text-[#00cbfe]" /> Films & Reels
          </button>
          <button
            onClick={() => handleNavClick('packages-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-300 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-neutral-800/50"
          >
            <Calendar className="w-4 h-4 text-[#00cbfe]" /> Packages
          </button>
          <button
            onClick={() => handleNavClick('reviews-section')}
            className="flex items-center gap-3 text-left py-2 text-neutral-300 hover:text-[#00cbfe] font-heading font-semibold text-sm border-b border-neutral-800/50"
          >
            Reviews
          </button>
          {onOpenTrackerModal && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenTrackerModal();
              }}
              className="flex items-center gap-3 text-left py-2 text-emerald-400 font-bold font-heading text-sm border-b border-neutral-800/50"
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
          <div className="pt-4 border-t border-neutral-800 flex items-center justify-center gap-4">
            {socials?.instagram && (
              <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-[#00cbfe]">
                <Instagram size={18} />
              </a>
            )}
            {socials?.youtube && (
              <a href={socials.youtube} target="_blank" rel="noopener noreferrer" className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-[#00cbfe]">
                <Youtube size={18} />
              </a>
            )}
            {socials?.facebook && (
              <a href={socials.facebook} target="_blank" rel="noopener noreferrer" className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-[#00cbfe]">
                <Facebook size={18} />
              </a>
            )}
            {socials?.whatsapp && (
              <a href={socials.whatsapp.startsWith('http') ? socials.whatsapp : `https://wa.me/${socials.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-[#00cbfe]">
                <MessageCircle size={18} />
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
