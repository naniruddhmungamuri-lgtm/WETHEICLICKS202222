import React from 'react';
import { MapPin, Phone, Mail, Instagram, Facebook, MessageCircle, Heart } from 'lucide-react';
import { DEFAULT_LOGO_IMAGE, IClicksLogo } from './IClicksLogo';
import { SocialLinks } from '../types';

interface FooterProps {
  socials?: SocialLinks;
}

export const Footer: React.FC<FooterProps> = ({ socials }) => {
  const resolvedEmail =
    socials?.email &&
    !socials.email.toLowerCase().includes('@iclicks.studio') &&
    socials.email.toLowerCase() !== 'naniruddhmungamuri@gmail.com'
      ? socials.email
      : 'iclicks@wetheiclicks.com';

  const rawAddress = (socials?.address || '').trim();
  const isLegacyDefaultAddress = !rawAddress || /bandra\s*west|mumbai,\s*mh/i.test(rawAddress);
  const resolvedAddress = isLegacyDefaultAddress
    ? 'Vijayawada'
    : rawAddress
        .replace(/\bstudios?\b/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim() || 'Vijayawada';

  const resolvedBottomLogo =
    socials?.customLogoUrl && socials.customLogoUrl.trim() !== ''
      ? socials.customLogoUrl
      : DEFAULT_LOGO_IMAGE;

  return (
    <footer className="bg-black/65 backdrop-blur-2xl border-t border-white/14 text-white pt-16 pb-10 px-5 md:px-12 relative overflow-hidden z-10">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-12">
          {/* Col 1: Brand Info & Socials */}
          <div className="space-y-4">
            <IClicksLogo size="lg" theme="dark" customLogoUrl={socials?.customLogoUrl} />

            <p className="text-slate-400 text-xs font-sans leading-relaxed pt-2 max-w-sm">
              A film and photography collective crafting timeless wedding stories, intimate portraits, and brand visuals across India.
            </p>

            {/* Social Icons Bar (Instagram, Facebook, WhatsApp) */}
            <div className="flex flex-wrap gap-2 pt-2">
              {socials?.instagram && (
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 glass-pill rounded-xl text-slate-300 hover:text-[#00cbfe] hover:border-[#00cbfe]/50 transition-all"
                  title="Instagram"
                >
                  <Instagram size={16} />
                </a>
              )}
              {socials?.facebook && (
                <a
                  href={socials.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 glass-pill rounded-xl text-slate-300 hover:text-blue-400 hover:border-blue-400/50 transition-all"
                  title="Facebook"
                >
                  <Facebook size={16} />
                </a>
              )}
              {socials?.whatsapp && (
                <a
                  href={socials.whatsapp.startsWith('http') ? socials.whatsapp : `https://wa.me/${socials.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 glass-pill rounded-xl text-slate-300 hover:text-emerald-400 hover:border-emerald-400/50 transition-all"
                  title="WhatsApp Chat"
                >
                  <MessageCircle size={16} />
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Contact / Get in Touch */}
          <div>
            <h4 className="text-xs font-heading uppercase text-[#00cbfe] tracking-widest font-bold mb-4">
              Get in Touch
            </h4>
            <div className="space-y-3 text-xs font-sans text-slate-300">
              <p className="flex items-center gap-2">
                <Phone size={14} className="text-[#00cbfe] shrink-0" /> {socials?.phone || '+91 98765 43210'}
              </p>
              <p className="flex items-center gap-2">
                <Mail size={14} className="text-[#00cbfe] shrink-0" /> {resolvedEmail}
              </p>
              <p className="flex items-start gap-2 text-slate-200 pt-1">
                <MapPin size={14} className="text-[#00cbfe] shrink-0 mt-0.5" />
                <span>{resolvedAddress}</span>
              </p>
            </div>
          </div>

          {/* Col 3: Films & Soundtracks */}
          <div>
            <h4 className="text-xs font-heading uppercase text-[#00cbfe] tracking-widest font-bold mb-4">
              Films &amp; Soundtracks
            </h4>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed font-sans">
              Watch our latest wedding films, browse recent reels, or listen to the custom music created for our couples.
            </p>
            <a
              href="#reels-section"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#00cbfe] hover:bg-sky-300 text-black rounded-full text-xs font-heading font-bold transition-all shadow-[0_0_14px_rgba(0,203,254,0.35)]"
            >
              Watch Our Films →
            </a>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between text-[11px] font-sans text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} iCLICKS. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Capturing stories across India <Heart size={12} className="text-[#00cbfe] fill-[#00cbfe]" />
          </p>
        </div>

        {/* Big Brand Logo Watermark Shadow at the Very Bottom */}
        <div className="mt-10 pt-8 border-t border-white/10 flex flex-col items-center justify-center overflow-hidden pointer-events-none select-none">
          <img
            src={resolvedBottomLogo}
            alt="iCLICKS — CAPTURE CORRECT CREATE"
            referrerPolicy="no-referrer"
            className="w-full max-w-3xl md:max-w-4xl h-auto max-h-64 sm:max-h-80 object-contain mix-blend-screen opacity-[0.16] saturate-[0.25] contrast-125 drop-shadow-[0_20px_40px_rgba(0,0,0,0.95)] [mask-image:linear-gradient(to_bottom,black_45%,transparent_100%)] select-none pointer-events-none"
          />
        </div>
      </div>
    </footer>
  );
};
