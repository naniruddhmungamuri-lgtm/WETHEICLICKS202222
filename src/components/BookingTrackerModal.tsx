import React, { useState } from 'react';
import { Search, CheckCircle, Clock, MapPin, Calendar, User, Camera, ShieldCheck, X, Phone, MessageCircle, AlertCircle, FileText, ExternalLink } from 'lucide-react';
import { Booking, SlotAssignment, SocialLinks } from '../types';

interface BookingTrackerModalProps {
  bookings: Booking[];
  slots: SlotAssignment[];
  onClose: () => void;
  initialQuery?: string;
  socials?: SocialLinks;
}

export const BookingTrackerModal: React.FC<BookingTrackerModalProps> = ({
  bookings,
  slots,
  onClose,
  initialQuery = '',
  socials,
}) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(() => {
    if (initialQuery && bookings.length > 0) {
      const q = initialQuery.toLowerCase().trim();
      return (
        bookings.find((b) => b.id.toLowerCase() === q || b.id.toLowerCase().includes(q)) || null
      );
    }
    return null;
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSelectedBooking(null);
      return;
    }

    const q = searchQuery.toLowerCase().trim();
    const match = bookings.find((b) => b.id.toLowerCase() === q || b.id.toLowerCase().includes(q));

    setSelectedBooking(match || null);
  };

  // Find linked slot assignment if any
  const linkedSlot = selectedBooking
    ? slots.find((s) => s.bookingId === selectedBooking.id)
    : null;

  // Determine Current Progress Step (1 to 5)
  const getProgressStep = (bookingStatus: string, slotStatus?: string) => {
    if (slotStatus === 'Completed' || bookingStatus === 'Completed') return 5;
    if (slotStatus === 'Post-Production' || bookingStatus === 'In Progress') return 4;
    if (slotStatus === 'Shooting' || slotStatus === 'En Route' || bookingStatus === 'Confirmed') return 3;
    if (slotStatus === 'Assigned' || bookingStatus === 'Slot Assigned') return 2;
    return 1;
  };

  const currentStep = selectedBooking
    ? getProgressStep(selectedBooking.status, linkedSlot?.status)
    : 1;

  const steps = [
    {
      num: 1,
      title: 'Inquiry Received',
      desc: 'Details submitted and under review',
    },
    {
      num: 2,
      title: 'Crew Assigned',
      desc: 'Photographers and schedule confirmed',
    },
    {
      num: 3,
      title: 'Shoot Day',
      desc: 'Our crew is capturing your event',
    },
    {
      num: 4,
      title: 'Editing & Grading',
      desc: 'Film edit and color grading in progress',
    },
    {
      num: 5,
      title: 'Delivered',
      desc: 'Final gallery and films ready',
    },
  ];

  const rawWhatsapp = socials?.whatsapp || socials?.phone || '+919876543210';
  const cleanWhatsapp = rawWhatsapp.replace(/[^0-9]/g, '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#121212] border border-[#00cbfe]/30 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(0,203,254,0.2)] text-white relative p-6 md:p-8 font-sans">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-neutral-400 hover:text-white p-2 rounded-full hover:bg-neutral-800 transition-colors"
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="mb-6 border-b border-neutral-800 pb-5">
          <p className="text-xs font-heading text-[#00cbfe] font-bold uppercase tracking-wider mb-1">
            Booking Status
          </p>
          <h2 className="text-2xl md:text-3xl font-bold font-heading text-white">
            Track Your Shoot
          </h2>
          <p className="text-xs md:text-sm text-neutral-400 mt-1">
            Enter your booking reference to check your assigned crew, shoot timings, and editing progress.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mb-8">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" size={16} />
              <input
                type="text"
                placeholder="Enter your Booking ID (e.g. BK-1001)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-xs md:text-sm text-white font-sans outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-[#00cbfe] text-black font-heading font-bold text-xs rounded-xl hover:bg-sky-400 transition-colors shrink-0"
            >
              Check Status
            </button>
          </div>
        </form>

        {/* Found Booking Details */}
        {selectedBooking ? (
          <div className="space-y-6">
            {/* Booking Card Header */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold font-heading text-white">{selectedBooking.fullName}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#00cbfe]/20 text-[#00cbfe] font-mono text-[10px] font-bold border border-[#00cbfe]/30">
                    ID: {selectedBooking.id}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 font-mono mt-1">
                  {selectedBooking.eventType} • {selectedBooking.city} • Event Date: <strong className="text-white">{selectedBooking.eventDate}</strong>
                </p>
              </div>

              <div className="text-left md:text-right">
                <span className="text-[10px] text-neutral-500 font-mono uppercase block mb-1">Current Status:</span>
                <span className="px-3 py-1 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-500/30 font-mono font-bold text-xs inline-block">
                  ● {linkedSlot ? linkedSlot.status : selectedBooking.status}
                </span>
              </div>
            </div>

            {/* 5-Step Visual Timeline Progress Bar */}
            <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6">
              <h4 className="text-xs font-mono text-[#00cbfe] font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                <Clock size={14} /> Production Workflow Progress
              </h4>

              <div className="relative">
                {/* Connecting Line */}
                <div className="hidden sm:block absolute top-5 left-8 right-8 h-1 bg-neutral-800 z-0">
                  <div
                    className="h-full bg-gradient-to-r from-[#00cbfe] to-emerald-400 transition-all duration-500"
                    style={{ width: `${((currentStep - 1) / 4) * 100}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 relative z-10">
                  {steps.map((step) => {
                    const isPassed = currentStep >= step.num;
                    const isCurrent = currentStep === step.num;

                    return (
                      <div key={step.num} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-mono font-bold text-xs shrink-0 transition-all ${
                            isCurrent
                              ? 'bg-[#00cbfe] text-black shadow-[0_0_20px_rgba(0,203,254,0.6)] ring-4 ring-[#00cbfe]/30 scale-110'
                              : isPassed
                              ? 'bg-emerald-500 text-black'
                              : 'bg-neutral-800 text-neutral-500 border border-neutral-700'
                          }`}
                        >
                          {isPassed && !isCurrent ? <CheckCircle size={18} /> : step.num}
                        </div>

                        <div>
                          <p
                            className={`text-xs font-bold font-heading ${
                              isCurrent ? 'text-[#00cbfe]' : isPassed ? 'text-white' : 'text-neutral-500'
                            }`}
                          >
                            {step.title}
                          </p>
                          <p className="text-[10px] text-neutral-400 font-sans mt-0.5 leading-tight">
                            {step.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Allocated Crew & Gear Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 font-sans text-xs space-y-3">
                <h5 className="text-[#00cbfe] font-bold text-xs flex items-center gap-2 border-b border-neutral-800 pb-2">
                  <User size={14} /> Assigned Crew
                </h5>
                <div>
                  <span className="text-neutral-400 block text-[11px]">Lead Photographer / Director</span>
                  <span className="text-white font-semibold text-sm block mt-0.5">
                    {linkedSlot ? linkedSlot.teamMemberName : 'Pending assignment'}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[11px]">Scheduled Time</span>
                  <span className="text-amber-400 font-semibold block mt-0.5">
                    {linkedSlot ? linkedSlot.slotTime : selectedBooking.preferredCallTime}
                  </span>
                </div>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 font-sans text-xs space-y-3">
                <h5 className="text-[#00cbfe] font-bold text-xs flex items-center gap-2 border-b border-neutral-800 pb-2">
                  <Camera size={14} /> Camera &amp; Venue
                </h5>
                <div>
                  <span className="text-neutral-400 block text-[11px]">Camera Setup</span>
                  <span className="text-white font-semibold text-sm block mt-0.5">
                    {linkedSlot ? linkedSlot.equipment : 'Sony FX Cinema & iPhone Pro Kit'}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[11px]">Venue</span>
                  <span className="text-neutral-300 block truncate mt-0.5" title={selectedBooking.location}>
                    {selectedBooking.location}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action Footer */}
            <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans text-xs">
              <span className="text-neutral-300">Have a question about your schedule or deliverables?</span>
              <a
                href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                  `Hi iCLICKS Studio, I'm checking on my booking #${selectedBooking.id} (${selectedBooking.fullName}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-all flex items-center gap-2 shrink-0"
              >
                <MessageCircle size={14} /> Message Us on WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 px-4 font-sans bg-neutral-900/40 border border-neutral-800 rounded-2xl">
            <Search className="w-12 h-12 text-[#00cbfe]/60 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white">
              {searchQuery.trim() ? 'No Matching Booking Found' : 'Find Your Booking'}
            </h3>
            <p className="text-xs text-neutral-400 max-w-sm mx-auto mt-2 leading-relaxed">
              {searchQuery.trim() ? (
                <>We couldn&apos;t find a booking matching <strong className="text-[#00cbfe]">&ldquo;{searchQuery}&rdquo;</strong>. Please check your reference ID and try again.</>
              ) : (
                <>Enter your <strong className="text-[#00cbfe]">Booking ID</strong> (for example, <code className="text-[#00cbfe]">BK-1234</code>) above to view crew assignment and editing status.</>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
