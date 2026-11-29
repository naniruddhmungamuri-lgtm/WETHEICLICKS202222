import React from 'react';
import { MapPin, Phone, Mail, Instagram, Youtube, Facebook, MessageCircle, Twitter, Linkedin, Heart } from 'lucide-react';
import { IClicksLogo } from './IClicksLogo';
import { SocialLinks } from '../types';

interface FooterProps {
  socials?: SocialLinks;
}

export const Footer: React.FC<FooterProps> = ({ socials }) => {
  return (
    <footer className="bg-[#050505] border-t border-neutral-900 text-white pt-16 pb-12 px-5 md:px-12 relative overflow-hidden z-10">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Col 1: Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <IClicksLogo size="lg" theme="dark" customLogoUrl={socials?.customLogoUrl} />

            <p className="text-neutral-400 text-xs font-sans leading-relaxed pt-2">
              A film and photography studio crafting timeless wedding stories, intimate portraits, and brand visuals across India.
            </p>

            {/* Social Icons Bar */}
            <div className="flex flex-wrap gap-2 pt-2">
              {socials?.instagram && (
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-[#00cbfe] hover:border-[#00cbfe] transition-all"
                  title="Instagram"
                >
                  <Instagram size={16} />
                </a>
              )}
              {socials?.youtube && (
                <a
                  href={socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-red-400 hover:border-red-400 transition-all"
                  title="YouTube"
                >
                  <Youtube size={16} />
                </a>
              )}
              {socials?.facebook && (
                <a
                  href={socials.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-blue-400 hover:border-blue-400 transition-all"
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
                  className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-emerald-400 hover:border-emerald-400 transition-all"
                  title="WhatsApp Chat"
                >
                  <MessageCircle size={16} />
                </a>
              )}
              {socials?.twitter && (
                <a
                  href={socials.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-sky-400 hover:border-sky-400 transition-all"
                  title="Twitter / X"
                >
                  <Twitter size={16} />
                </a>
              )}
              {socials?.linkedin && (
                <a
                  href={socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-300 hover:text-blue-400 hover:border-blue-400 transition-all"
                  title="LinkedIn"
                >
                  <Linkedin size={16} />
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Studio Locations */}
          <div>
            <h4 className="text-xs font-heading uppercase text-[#00cbfe] tracking-widest font-bold mb-4 flex items-center gap-1.5">
              <MapPin size={14} /> Studio Locations
            </h4>
            <ul className="space-y-2 text-xs font-sans text-neutral-300">
              {(socials?.studioHubs && socials.studioHubs.length > 0
                ? socials.studioHubs
                : [
                    'Mumbai — Bandra West Studio',
                    'Delhi NCR — Cyber City Hub',
                    'Jaipur — C-Scheme Studio',
                    'Udaipur — Lake Palace Road',
                    'Hyderabad — Jubilee Hills Studio',
                    'Bengaluru — Indiranagar Loft',
                  ]
              ).map((hub, idx) => (
                <li key={idx} className="hover:text-[#00cbfe] transition-colors">• {hub}</li>
              ))}
            </ul>
          </div>

          {/* Col 3: Contact */}
          <div>
            <h4 className="text-xs font-heading uppercase text-[#00cbfe] tracking-widest font-bold mb-4">
              Get in Touch
            </h4>
            <div className="space-y-3 text-xs font-sans text-neutral-300">
              <p className="flex items-center gap-2">
                <Phone size={14} className="text-[#00cbfe]" /> {socials?.phone || '+91 98765 43210'}
              </p>
              <p className="flex items-center gap-2">
                <Mail size={14} className="text-[#00cbfe]" /> {socials?.email || 'contact@iclicks.studio'}
              </p>
              <p className="text-neutral-400 text-[11px] font-sans pt-2">
                {socials?.address || 'iCLICKS Studios, Bandra West, Mumbai, MH'}
              </p>
            </div>
          </div>

          {/* Col 4: Films & Music */}
          <div>
            <h4 className="text-xs font-heading uppercase text-[#00cbfe] tracking-widest font-bold mb-4">
              Films &amp; Soundtracks
            </h4>
            <p className="text-xs text-neutral-400 mb-4 leading-relaxed font-sans">
              Watch our latest wedding films, browse recent reels, or listen to the custom music created for our couples.
            </p>
            <a
              href="#reels-section"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#00cbfe] hover:bg-sky-400 text-black rounded-full text-xs font-heading font-bold transition-all shadow-[0_0_12px_rgba(0,203,254,0.3)]"
            >
              Watch Our Films →
            </a>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-neutral-900 flex flex-col md:flex-row items-center justify-between text-[11px] font-sans text-neutral-400 gap-4">
          <p>© {new Date().getFullYear()} iCLICKS Studios. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Capturing stories across India <Heart size={12} className="text-[#00cbfe] fill-[#00cbfe]" />
          </p>
        </div>
      </div>
    </footer>
  );
};
