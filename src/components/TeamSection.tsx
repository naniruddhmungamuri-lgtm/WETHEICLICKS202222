import React, { useState } from 'react';
import { Camera, Film, Award, Sparkles, Instagram, CheckCircle2, User, Phone, Mail, Clock, Calendar, ArrowRight, X, ShieldCheck, Video, Sliders } from 'lucide-react';
import { TeamMember } from '../types';

interface TeamSectionProps {
  teamMembers: TeamMember[];
  onSelectArtistForBooking?: (artistName: string) => void;
}

export const TeamSection: React.FC<TeamSectionProps> = ({ teamMembers, onSelectArtistForBooking }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeModalMember, setActiveModalMember] = useState<TeamMember | null>(null);

  const categories = ['All', 'Cinematography', 'Photography', 'Color & Post', 'Drone Aerials', 'iPhone Cinema'];

  const filteredMembers = teamMembers.filter((member) => {
    if (selectedCategory === 'All') return true;
    const roleLower = member.role.toLowerCase();
    if (selectedCategory === 'Cinematography') return roleLower.includes('cinematographer') || roleLower.includes('cinema');
    if (selectedCategory === 'Photography') return roleLower.includes('photographer') || roleLower.includes('photo');
    if (selectedCategory === 'Color & Post') return roleLower.includes('colorist') || roleLower.includes('editor');
    if (selectedCategory === 'Drone Aerials') return roleLower.includes('drone') || roleLower.includes('aerial');
    if (selectedCategory === 'iPhone Cinema') return roleLower.includes('iphone') || roleLower.includes('reels');
    return true;
  });

  const handleRequestArtist = (member: TeamMember) => {
    setActiveModalMember(null);
    if (onSelectArtistForBooking) {
      onSelectArtistForBooking(member.name);
    } else {
      const el = document.getElementById('booking-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="team-section" className="py-24 px-5 md:px-16 bg-[#050505] relative overflow-hidden border-t border-neutral-900">
      {/* Background Decorative Pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#FFFFFF_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center mb-12">
          <p className="text-xs font-heading uppercase tracking-[0.22em] text-[#00cbfe] font-bold mb-3">
            Our Crew
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-white font-heading tracking-tight mb-4 text-balance">
            The People Behind the Lens
          </h2>
          <p className="text-neutral-300 text-base font-sans max-w-2xl mx-auto leading-relaxed">
            Cinematographers, candid photographers, colorists, and drone pilots who bring calm, experience, and an eye for honest moments to every celebration.
          </p>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-8">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2 rounded-full text-xs font-heading font-semibold tracking-wide transition-all duration-200 ${
                  selectedCategory === cat
                    ? 'bg-[#00cbfe] text-black shadow-[0_0_12px_rgba(0,203,254,0.35)] scale-105'
                    : 'bg-[#121212] text-neutral-300 hover:text-white border border-neutral-800 hover:border-[#00cbfe]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Bento Grid Team Layout */}
        {filteredMembers.length === 0 ? (
          <div className="text-center py-16 bg-[#121212]/90 rounded-3xl border border-neutral-800 p-8 max-w-xl mx-auto my-6 shadow-2xl">
            <div className="w-14 h-14 bg-[#00cbfe]/10 rounded-2xl flex items-center justify-center mx-auto mb-3 text-[#00cbfe] border border-[#00cbfe]/30">
              <Camera className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white font-heading">
              {teamMembers.length === 0 ? 'Crew Profiles Coming Soon' : 'No Specialists in This Category'}
            </h3>
            <p className="text-xs text-neutral-400 font-sans mt-2 mb-6 max-w-md mx-auto leading-relaxed">
              {teamMembers.length === 0
                ? 'Profiles for our photographers and filmmakers will appear here shortly.'
                : 'Select "All" above to view our full studio crew.'}
            </p>
            {teamMembers.length > 0 && (
              <button
                onClick={() => setSelectedCategory('All')}
                className="px-6 py-2.5 bg-[#00cbfe] hover:bg-sky-400 text-black text-xs font-heading font-bold tracking-wide rounded-full transition-all shadow-md"
              >
                View All Crew
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredMembers.map((member, idx) => {
            const isLead = idx === 0;

            return (
              <div
                key={member.id}
                className={`bg-[#121212] rounded-3xl border border-neutral-800 overflow-hidden shadow-lg hover:border-neutral-700 hover:shadow-2xl transition-all duration-300 group flex flex-col h-full ${
                  isLead ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                {/* Member Header Banner (No Photo) */}
                <div className="relative w-full overflow-hidden bg-gradient-to-br from-[#0d161a] via-[#121212] to-[#0a0a0a] border-b border-neutral-800/80 p-6 md:p-8 flex flex-col justify-between min-h-[180px]">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-heading uppercase font-extrabold shadow-md ${
                        member.status === 'On Shoot'
                          ? 'bg-amber-500/90 text-white'
                          : 'bg-emerald-600/90 text-white'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {member.status || 'Active'}
                    </span>

                    {(member.yearsExperience || member.completedShoots) && (
                      <div className="bg-black/80 px-3 py-1 rounded-full text-[11px] font-heading font-extrabold text-white border border-neutral-700">
                        {member.yearsExperience ? `${member.yearsExperience}+ Yrs Exp` : ''}
                        {member.yearsExperience && member.completedShoots ? ' • ' : ''}
                        {member.completedShoots ? `${member.completedShoots}+ Shoots` : ''}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 mt-6">
                    <div className="w-14 h-14 rounded-2xl bg-[#00cbfe]/15 border border-[#00cbfe]/40 flex items-center justify-center text-[#00cbfe] font-heading font-black text-xl shrink-0">
                      {member.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-2xl md:text-3xl font-extrabold text-white font-heading tracking-tight">
                        {member.name}
                      </h3>
                      <p className="text-[#00cbfe] font-heading font-bold text-xs uppercase tracking-wider mt-1">
                        {member.role}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-6 md:p-8 flex flex-col justify-between flex-1">
                  <div>
                    {/* Award Badge if available */}
                    {member.awardText && (
                      <div className="mb-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#00cbfe]/10 border border-[#00cbfe]/20 text-[#00cbfe] text-xs font-heading font-bold">
                        <Award size={14} className="shrink-0 text-[#00cbfe]" />
                        <span className="truncate">{member.awardText}</span>
                      </div>
                    )}

                    {/* Bio */}
                    <p className="text-neutral-300 text-xs md:text-sm font-sans leading-relaxed mb-4">
                      {member.bio ||
                        `${member.name} is a ${member.role} focused on natural, unscripted storytelling and warm, expressive framing.`}
                    </p>

                    {/* Specialties Pills */}
                    {member.specialties && member.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {member.specialties.map((spec, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-md bg-neutral-900 border border-neutral-800 text-neutral-200 text-[11px] font-sans font-semibold"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Camera Gear list snippet */}
                    {member.cameraGear && member.cameraGear.length > 0 && (
                      <div className="mb-5 text-[11px] text-neutral-400 font-sans flex items-center gap-1.5">
                        <Camera size={13} className="text-[#00cbfe] shrink-0" />
                        <span className="truncate">
                          <strong className="text-white">Gear:</strong> {member.cameraGear.join(', ')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-4 border-t border-neutral-800 grid grid-cols-2 gap-3 mt-auto">
                    <button
                      onClick={() => setActiveModalMember(member)}
                      className="w-full py-2.5 px-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-white font-heading font-extrabold text-xs uppercase rounded-xl transition-all flex items-center justify-center gap-1.5"
                    >
                      <User size={13} className="text-[#00cbfe]" /> View Profile
                    </button>

                    <button
                      onClick={() => handleRequestArtist(member)}
                      className="w-full py-2.5 px-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-extrabold text-xs uppercase rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Calendar size={13} /> Request
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        )}
      </div>

      {/* Member Detail Interactive Modal */}
      {activeModalMember && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-[#121212] border border-neutral-800 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl relative max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="relative w-full bg-gradient-to-br from-[#0d161a] via-[#121212] to-[#0a0a0a] border-b border-neutral-800 p-6 sm:p-8">
              <button
                onClick={() => setActiveModalMember(null)}
                className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-black text-white transition-all border border-white/20"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-4 text-white pr-10">
                <div className="w-16 h-16 rounded-2xl bg-[#00cbfe]/15 border-2 border-[#00cbfe] flex items-center justify-center text-[#00cbfe] font-heading font-black text-2xl shrink-0">
                  {activeModalMember.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <span className="px-3 py-1 rounded-full bg-[#00cbfe] text-black font-heading font-extrabold text-xs uppercase tracking-wider mb-2 inline-block shadow-md">
                    {activeModalMember.role}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold font-heading">{activeModalMember.name}</h3>
                  <p className="text-xs text-neutral-400 font-sans mt-0.5">{activeModalMember.role} · iCLICKS Studios</p>
                </div>
              </div>
            </div>

            {/* Modal Content Scrollable Area */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
              {/* Highlights Bar */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-sans text-neutral-300">
                {activeModalMember.yearsExperience && (
                  <span className="px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 font-medium text-white">
                    {activeModalMember.yearsExperience}+ Years Experience
                  </span>
                )}
                {activeModalMember.completedShoots && (
                  <span className="px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 font-medium text-white">
                    {activeModalMember.completedShoots}+ Events Covered
                  </span>
                )}
                {activeModalMember.awardText && (
                  <span className="px-3 py-1.5 rounded-xl bg-[#00cbfe]/10 border border-[#00cbfe]/30 font-medium text-[#00cbfe]">
                    {activeModalMember.awardText}
                  </span>
                )}
              </div>

              {/* Biography */}
              <div>
                <h4 className="text-xs font-heading uppercase tracking-wider font-bold text-[#00cbfe] mb-2">
                  About
                </h4>
                <p className="text-neutral-300 text-sm font-sans leading-relaxed">
                  {activeModalMember.bio ||
                    `${activeModalMember.name} brings a calm, attentive presence and years of experience to weddings and productions across India.`}
                </p>
              </div>

              {/* Specialties */}
              {activeModalMember.specialties && activeModalMember.specialties.length > 0 && (
                <div>
                  <h4 className="text-xs font-heading uppercase tracking-wider font-bold text-[#00cbfe] mb-2">
                    Specialties
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {activeModalMember.specialties.map((spec, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 rounded-xl bg-[#00cbfe] text-black text-xs font-heading font-bold shadow-sm"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Camera Gear Expertise */}
              {activeModalMember.cameraGear && activeModalMember.cameraGear.length > 0 && (
                <div>
                  <h4 className="text-xs font-heading uppercase tracking-wider font-bold text-[#00cbfe] mb-2">
                    Camera &amp; Gear
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-white font-sans">
                    {activeModalMember.cameraGear.map((gear, i) => (
                      <li key={i} className="flex items-center gap-2 bg-neutral-900 p-2.5 rounded-xl border border-neutral-800">
                        <Camera size={14} className="text-[#00cbfe] shrink-0" />
                        <span>{gear}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Social Link if available */}
              {activeModalMember.instagram && (
                <div className="pt-2">
                  <a
                    href={activeModalMember.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-heading font-bold text-[#00cbfe] hover:underline"
                  >
                    <Instagram size={16} /> View {activeModalMember.name}&apos;s work on Instagram →
                  </a>
                </div>
              )}
            </div>

            {/* Modal Footer CTA */}
            <div className="p-6 bg-neutral-900 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4 mt-auto">
              <div className="text-xs text-neutral-300">
                Interested in booking <strong className="text-white">{activeModalMember.name}</strong> for your event?
              </div>
              <button
                onClick={() => handleRequestArtist(activeModalMember)}
                className="w-full sm:w-auto px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold text-xs tracking-wide rounded-full transition-all shadow-lg flex items-center justify-center gap-2"
              >
                <Calendar size={15} /> Request {activeModalMember.name}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
