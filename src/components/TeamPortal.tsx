import React, { useState } from 'react';
import { Fingerprint, Lock, Calendar, Clock, MapPin, Camera, Phone, User, CheckCircle2, ShieldAlert, LogOut, Sparkles, Smartphone, Key } from 'lucide-react';
import { SlotAssignment, TeamMember } from '../types';
import { IClicksLogo } from './IClicksLogo';

interface TeamPortalProps {
  authenticatedMember: TeamMember | null;
  assignedSlots: SlotAssignment[];
  onLogoutTeam: () => void;
  onUpdateSlotStatus: (slotId: string, newStatus: SlotAssignment['status']) => void;
  onOpenAuthModal: () => void;
}

export const TeamPortal: React.FC<TeamPortalProps> = ({
  authenticatedMember,
  assignedSlots,
  onLogoutTeam,
  onUpdateSlotStatus,
  onOpenAuthModal,
}) => {
  if (!authenticatedMember) {
    return (
      <div className="py-24 px-5 md:px-12 min-h-[80vh] bg-transparent relative flex items-center justify-center">
        <div className="max-w-md w-full glass-surface-strong border-[#00cbfe]/30 rounded-3xl p-8 text-center">
          <div className="w-16 h-16 glass-accent rounded-2xl flex items-center justify-center mx-auto mb-6 text-[#00cbfe]">
            <Fingerprint size={36} />
          </div>

          <IClicksLogo size="lg" className="mb-4" />

          <h2 className="text-2xl font-bold text-white font-heading mb-2">Crew Portal</h2>
          <p className="text-slate-400 text-xs font-sans leading-relaxed mb-8">
            Sign in to view your assigned shoot dates, venue details, and camera setups.
          </p>

          <button
            onClick={onOpenAuthModal}
            className="w-full py-4 bg-[#00cbfe] hover:bg-sky-300 text-black font-heading font-bold tracking-wide text-xs rounded-xl transition-all shadow-[0_0_25px_rgba(0,203,254,0.3)] flex items-center justify-center gap-2"
          >
            <Lock size={16} /> Sign In with Team ID
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-24 px-5 md:px-12 min-h-[85vh] bg-transparent relative">
      <div className="max-w-5xl mx-auto">
        <div className="animate-fade-in">
          {/* Header Profile Banner */}
          <div className="glass-surface border-[#00cbfe]/30 rounded-3xl p-6 md:p-8 mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#00cbfe]/15 border-2 border-[#00cbfe] flex items-center justify-center text-[#00cbfe] font-heading font-extrabold text-xl shrink-0 overflow-hidden">
                {authenticatedMember.avatar ? (
                  <img
                    src={authenticatedMember.avatar}
                    alt={authenticatedMember.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  authenticatedMember.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-white font-['Sora']">{authenticatedMember.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#00cbfe]/20 text-[#00cbfe] font-mono text-[10px] font-bold uppercase">
                    {authenticatedMember.id}
                  </span>
                </div>
                <p className="text-slate-400 text-xs font-mono mt-0.5">{authenticatedMember.role}</p>
                <p className="text-slate-400 text-[11px] font-mono flex items-center gap-1 mt-1">
                  <Smartphone size={12} className="text-[#00cbfe]" /> Linked Mobile: {authenticatedMember.phone}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="glass-subtle px-4 py-2.5 rounded-xl font-mono text-xs text-slate-300">
                <span className="text-[#00cbfe] font-bold">Assigned Slots:</span> {assignedSlots.length} Total
              </div>
              <button
                onClick={onLogoutTeam}
                className="px-4 py-2.5 rounded-xl glass-pill hover:bg-red-500/20 text-slate-300 hover:text-red-300 transition-all text-xs font-mono uppercase flex items-center gap-2"
              >
                <LogOut size={14} /> Exit
              </button>
            </div>
          </div>

          {/* Assigned Slots List */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white font-heading flex items-center gap-2">
                <Calendar className="text-[#00cbfe]" /> Assigned Shoots &amp; Schedule
              </h3>
              <span className="text-xs font-sans text-slate-400">
                Up to date
              </span>
            </div>

            {assignedSlots.length === 0 ? (
              <div className="glass-surface rounded-2xl p-12 text-center text-slate-400 font-sans text-xs">
                No shoots are currently assigned to your ID ({authenticatedMember.id}).
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {assignedSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="glass-surface border-[#00cbfe]/25 hover:border-[#00cbfe]/60 rounded-2xl p-6 transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Info */}
                      <div className="flex justify-between items-start mb-4 pb-3 border-b border-white/10">
                        <div>
                          <span className="text-[10px] font-mono text-[#00cbfe] uppercase font-bold tracking-wider block">
                            {slot.eventType}
                          </span>
                          <h4 className="text-xl font-bold text-white font-['Sora'] mt-0.5">{slot.clientName}</h4>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase font-bold ${
                            slot.status === 'Completed'
                              ? 'bg-green-500/15 text-green-300 border border-green-400/35'
                              : slot.status === 'Shooting'
                              ? 'bg-[#00cbfe]/20 text-[#00cbfe] border border-[#00cbfe]/40 animate-pulse'
                              : 'glass-pill text-slate-300'
                          }`}
                        >
                          {slot.status}
                        </span>
                      </div>

                      {/* Slot Details */}
                      <div className="space-y-3 font-mono text-xs text-slate-300 mb-6">
                        <div className="flex items-center gap-2 text-[#00cbfe] font-bold">
                          <Clock size={14} />
                          <span>
                            {slot.eventDate} ({slot.slotTime})
                          </span>
                        </div>

                        <div className="flex items-start gap-2">
                          <MapPin size={14} className="text-slate-500 shrink-0 mt-0.5" />
                          <span>{slot.venueAddress}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Phone size={14} className="text-slate-500 shrink-0" />
                          <span>Client Contact: {slot.clientContact}</span>
                        </div>

                        <div className="flex items-start gap-2 pt-2 border-t border-white/10">
                          <Camera size={14} className="text-[#00cbfe] shrink-0 mt-0.5" />
                          <span>Equipment: {slot.equipment}</span>
                        </div>

                        {slot.notes && (
                          <div className="glass-subtle p-3 rounded-xl text-[11px] text-slate-300 font-sans">
                            <strong className="text-white">Admin Instructions:</strong> {slot.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status Action Buttons */}
                    <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase">Update Status:</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => onUpdateSlotStatus(slot.id, 'Shooting')}
                          className="px-2.5 py-1 glass-pill hover:bg-[#00cbfe] hover:text-black text-slate-200 text-[10px] font-mono uppercase rounded-lg transition-colors"
                        >
                          Shooting
                        </button>
                        <button
                          onClick={() => onUpdateSlotStatus(slot.id, 'Post-Production')}
                          className="px-2.5 py-1 glass-pill hover:bg-[#00cbfe] hover:text-black text-slate-200 text-[10px] font-mono uppercase rounded-lg transition-colors"
                        >
                          Editing
                        </button>
                        <button
                          onClick={() => onUpdateSlotStatus(slot.id, 'Completed')}
                          className="px-2.5 py-1 bg-green-500/15 hover:bg-green-500 text-green-300 hover:text-black text-[10px] font-mono uppercase rounded-lg border border-green-400/35 transition-colors flex items-center gap-1"
                        >
                          <CheckCircle2 size={10} /> Done
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
