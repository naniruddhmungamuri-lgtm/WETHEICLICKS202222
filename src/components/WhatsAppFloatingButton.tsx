import React, { useState } from 'react';
import { MessageCircle, X, Sparkles, Send } from 'lucide-react';
import { SocialLinks } from '../types';

interface WhatsAppFloatingButtonProps {
  socials?: SocialLinks;
}

export const WhatsAppFloatingButton: React.FC<WhatsAppFloatingButtonProps> = ({ socials }) => {
  const [isOpenTooltip, setIsOpenTooltip] = useState(true);

  // Extract contact details & phone number from socials
  const rawNumber = socials?.whatsapp || socials?.phone || '+919876543210';
  const cleanNumber = rawNumber.replace(/[^0-9]/g, '');
  const rawContactName = socials?.whatsappContactName || 'Creative Director';
  const contactName = rawContactName.replace(/\bstudio\b/gi, '').trim() || 'Creative Director';
  const rawGreeting =
    socials?.whatsappGreeting ||
    'Hello iCLICKS! I would like to inquire about your 4K cinema coverage, packages, and date availability.';
  const sanitizedGreeting = rawGreeting.replace(/\s*\bstudio\b/gi, '');

  const encodedMessage = encodeURIComponent(sanitizedGreeting);
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodedMessage}`;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 pointer-events-auto">
      {/* Floating Chat Tooltip Box */}
      {isOpenTooltip && (
        <div className="glass-surface-strong border-emerald-400/35 rounded-2xl p-4 max-w-xs animate-fade-in relative text-left font-sans">
          <button
            onClick={() => setIsOpenTooltip(false)}
            className="absolute top-2.5 right-2.5 text-slate-400 hover:text-white p-1 rounded-full transition-colors"
            title="Close hint"
          >
            <X size={14} />
          </button>

          <h4 className="text-xs font-bold text-white font-heading mb-1.5">
            Chat with {contactName}
          </h4>

          <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
            Have questions about wedding dates, packages, or availability? Message our team directly on WhatsApp.
          </p>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 bg-emerald-500 hover:bg-emerald-400 text-black font-heading font-bold text-[11px] rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-md"
          >
            <Send size={12} /> Message on WhatsApp
          </a>
        </div>
      )}

      {/* Main Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="group relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-emerald-600 to-emerald-400 text-white rounded-full shadow-[0_0_25px_rgba(16,185,129,0.5)] hover:shadow-[0_0_35px_rgba(16,185,129,0.8)] hover:scale-110 active:scale-95 transition-all duration-300 border border-emerald-300/40"
      >
        <span className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping opacity-75 pointer-events-none" />
        
        <MessageCircle className="w-7 h-7 text-white fill-white/10 group-hover:scale-110 transition-transform" />

        {/* Unread Indicator Badge */}
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-mono font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-black shadow">
          1
        </span>
      </a>
    </div>
  );
};
