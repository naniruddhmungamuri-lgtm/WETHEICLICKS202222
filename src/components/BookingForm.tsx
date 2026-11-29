import React, { useState } from 'react';
import { Calendar, MapPin, Phone, Mail, Clock, CheckCircle, Send, Sparkles, User, AlertCircle, Building, FileText, MessageCircle } from 'lucide-react';
import { Booking, CityOption, EventType, FormConfig, PreferredCallTime } from '../types';
import { WhatsAppTriggerResult } from '../lib/cloudFunctions';

interface BookingFormProps {
  formConfig: FormConfig;
  onSubmitBooking: (bookingData: Partial<Booking>) => Promise<{ success: boolean; booking?: Booking; whatsappAlert?: WhatsAppTriggerResult }>;
  preselectedPackageName?: string;
  requestedArtistName?: string;
  onOpenTrackerModal?: (bookingId?: string) => void;
}

export const BookingForm: React.FC<BookingFormProps> = ({
  formConfig,
  onSubmitBooking,
  preselectedPackageName,
  requestedArtistName,
  onOpenTrackerModal,
}) => {
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [eventType, setEventType] = useState<EventType>('Cinematic Wedding');
  const [city, setCity] = useState<CityOption>('Mumbai');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [preferredCallTime, setPreferredCallTime] = useState<PreferredCallTime>('Morning (10 AM - 12 PM)');
  const [customFieldsData, setCustomFieldsData] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [submittedBooking, setSubmittedBooking] = useState<Booking | null>(null);
  const [whatsappAlert, setWhatsappAlert] = useState<WhatsAppTriggerResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const cityOptions: CityOption[] = [
    'Mumbai',
    'Delhi NCR',
    'Jaipur',
    'Udaipur',
    'Hyderabad',
    'Bengaluru',
    'Kolkata',
    'Chennai',
    'Pune',
    'Ahmedabad',
    'Goa',
    'Other',
  ];

  const eventTypes: EventType[] = [
    'Cinematic Wedding',
    'Pre-Wedding Shoot',
    'Sangeet & Haldi',
    'Royal Reception',
    'Corporate Gala',
    'Commercial & Product',
    'Fashion & Portraiture',
    'Birthday & Milestone',
  ];

  const callTimes: PreferredCallTime[] = [
    'Morning (10 AM - 12 PM)',
    'Afternoon (2 PM - 5 PM)',
    'Evening (6 PM - 9 PM)',
  ];

  const primaryColor = formConfig.primaryColor || '#00cbfe';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName || !contactNumber || !email || !eventDate || !location) {
      setErrorMessage('Please fill in all mandatory fields.');
      return;
    }

    setLoading(true);

    try {
      const res = await onSubmitBooking({
        fullName,
        contactNumber,
        email,
        eventType,
        city,
        eventDate,
        location: `${preselectedPackageName ? `[Package: ${preselectedPackageName}] ` : ''}${requestedArtistName ? `[Requested Specialist: ${requestedArtistName}] ` : ''}${location}`,
        preferredCallTime,
        customFieldsData,
      });

      if (res.success && res.booking) {
        setSubmittedBooking(res.booking);
        setWhatsappAlert(res.whatsappAlert || null);
      } else {
        setErrorMessage('Failed to submit booking. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('An error occurred while submitting booking.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="booking-section" className="py-24 px-5 md:px-16 bg-[#050505] relative border-t border-neutral-900">
      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-[#00cbfe] mx-auto mb-4 shadow-sm">
            <Calendar className="w-8 h-8" />
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold text-white font-heading tracking-tight mb-2 text-balance">
            Book Your Dates
          </h2>
          <p className="text-neutral-300 text-base font-sans max-w-lg mx-auto leading-relaxed">
            Tell us a little about your celebration or shoot, and our team will reach out with availability and next steps.
          </p>

          {onOpenTrackerModal && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => onOpenTrackerModal()}
                className="text-xs font-heading font-semibold text-[#00cbfe] hover:text-sky-300 underline inline-flex items-center gap-1.5"
              >
                <Clock size={14} /> Already booked with us? Check your booking status →
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            {preselectedPackageName && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#00cbfe]/10 border border-[#00cbfe]/30 text-[#00cbfe] font-heading text-xs font-bold">
                <Sparkles size={14} /> Selected Package: {preselectedPackageName}
              </div>
            )}
            {requestedArtistName && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-900 text-white border border-neutral-800 font-heading text-xs font-bold shadow-sm">
                <User size={14} className="text-[#00cbfe]" /> Requested Crew: {requestedArtistName}
              </div>
            )}
          </div>
        </div>

        {/* Success Confirmation Card */}
        {submittedBooking ? (
          <div className="bg-[#121212] border-2 border-[#00cbfe] rounded-2xl p-8 md:p-12 shadow-[0_0_50px_rgba(0,203,254,0.2)] animate-fade-in text-center">
            <div className="w-20 h-20 rounded-full bg-[#00cbfe] text-black flex items-center justify-center mx-auto mb-6 shadow-lg">
              <CheckCircle size={40} />
            </div>

            <h3 className="text-3xl font-extrabold text-white font-heading mb-2">
              Thank You — Inquiry Received
            </h3>
            <p className="text-[#00cbfe] font-mono text-sm tracking-widest uppercase mb-6 font-bold">
              Reference: {submittedBooking.id}
            </p>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 text-left max-w-xl mx-auto space-y-3 mb-6 font-sans text-xs">
              <div className="flex justify-between border-b border-neutral-800 pb-2">
                <span className="text-neutral-400">Name</span>
                <span className="text-white font-semibold">{submittedBooking.fullName}</span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-2">
                <span className="text-neutral-400">Event Type</span>
                <span className="text-[#00cbfe] font-semibold">{submittedBooking.eventType}</span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-2">
                <span className="text-neutral-400">City &amp; Date</span>
                <span className="text-white font-semibold">
                  {submittedBooking.city} · {submittedBooking.eventDate}
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-2">
                <span className="text-neutral-400">Preferred Call Window</span>
                <span className="text-white font-semibold">{submittedBooking.preferredCallTime}</span>
              </div>
            </div>

            {/* Confirmation Notice */}
            <div className="max-w-xl mx-auto bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-4 text-emerald-300 text-xs font-sans flex items-start gap-3 text-left mb-4">
              <Mail className="shrink-0 text-emerald-400 mt-0.5" size={18} />
              <div>
                <span className="font-bold text-white block text-xs mb-0.5">
                  Your Inquiry Has Been Saved
                </span>
                <span>
                  Reference <strong>#{submittedBooking.id}</strong> is confirmed in our calendar and a notification has been sent for <strong>{submittedBooking.email}</strong>.
                </span>
              </div>
            </div>

            {/* Admin WhatsApp Notification Status Card */}
            {(whatsappAlert || submittedBooking.whatsappAlertUrl) && (
              <div className="max-w-xl mx-auto bg-neutral-900 border border-emerald-500/40 rounded-xl p-4 text-xs font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left mb-8">
                <div className="flex items-start gap-3">
                  <MessageCircle className="shrink-0 text-emerald-400 mt-0.5" size={18} />
                  <div>
                    <span className="font-bold text-white block text-xs mb-0.5">
                      {(whatsappAlert?.mode || submittedBooking.whatsappAlertStatus) === 'SENT'
                        ? 'Studio Notified on WhatsApp'
                        : 'Message Our Studio on WhatsApp'}
                    </span>
                    <span className="text-neutral-300 text-xs block">
                      {(whatsappAlert?.mode || submittedBooking.whatsappAlertStatus) === 'SENT'
                        ? 'Our studio team has received your booking summary on WhatsApp.'
                        : 'Tap here if you would also like to share your booking summary directly on WhatsApp.'}
                    </span>
                  </div>
                </div>
                {(whatsappAlert?.whatsappUrl || submittedBooking.whatsappAlertUrl) && (
                  <a
                    href={whatsappAlert?.whatsappUrl || submittedBooking.whatsappAlertUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <MessageCircle size={14} /> Message on WhatsApp
                  </a>
                )}
              </div>
            )}

            <p className="text-neutral-300 text-sm mb-8 font-sans">
              Our studio coordinator will reach out on{' '}
              <strong className="text-white">{submittedBooking.contactNumber}</strong> during your preferred time ({submittedBooking.preferredCallTime}).
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {onOpenTrackerModal && (
                <button
                  type="button"
                  onClick={() => onOpenTrackerModal(submittedBooking.id)}
                  className="px-6 py-3 bg-emerald-500 text-black font-bold font-heading text-xs rounded-full shadow-lg hover:bg-emerald-400 flex items-center gap-2"
                >
                  <Clock size={16} /> Check Booking Status
                </button>
              )}

              <button
                onClick={() => {
                  setSubmittedBooking(null);
                  setWhatsappAlert(null);
                  setFullName('');
                  setLocation('');
                }}
                className="px-6 py-3 bg-[#00cbfe] text-black font-bold font-heading text-xs rounded-full shadow-lg hover:brightness-110"
              >
                Submit Another Inquiry
              </button>
            </div>
          </div>
        ) : (
          /* Form Interface */
          <form
            onSubmit={handleSubmit}
            className="bg-[#121212] border border-neutral-800 rounded-3xl p-6 md:p-10 shadow-xl"
          >
            {errorMessage && (
              <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs font-sans flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe]" />
                  <input
                    type="text"
                    required
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-white placeholder-neutral-500 text-sm outline-none transition-colors font-sans"
                  />
                </div>
              </div>

              {/* Contact Number */}
              <div>
                <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe]" />
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-white placeholder-neutral-500 text-sm outline-none transition-colors font-sans"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe]" />
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-white placeholder-neutral-500 text-sm outline-none transition-colors font-sans"
                  />
                </div>
              </div>

              {/* Event Type */}
              <div>
                <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                  Type of Shoot *
                </label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe] pointer-events-none" />
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as EventType)}
                    className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-white text-sm outline-none transition-colors font-sans appearance-none cursor-pointer"
                  >
                    {eventTypes.map((type) => (
                      <option key={type} value={type} className="bg-neutral-900 text-white">
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* City */}
              <div>
                <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                  City *
                </label>
                <div className="relative">
                  <Building className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe] pointer-events-none" />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value as CityOption)}
                    className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-white text-sm outline-none transition-colors font-sans appearance-none cursor-pointer"
                  >
                    {cityOptions.map((c) => (
                      <option key={c} value={c} className="bg-neutral-900 text-white">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Event Date */}
              <div>
                <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                  Event Date *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe] pointer-events-none" />
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-white text-sm outline-none transition-colors font-sans"
                  />
                </div>
              </div>
            </div>

            {/* Venue & Address */}
            <div className="mb-8">
              <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                Venue &amp; Address *
              </label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe]" />
                <textarea
                  required
                  rows={3}
                  placeholder="Venue name, neighborhood, or any helpful notes about your event..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl pl-10 pr-4 py-3 text-white placeholder-neutral-500 text-sm outline-none transition-colors font-sans resize-none"
                />
              </div>
            </div>

            {/* Preferred Time to Call */}
            <div className="mb-8">
              <label className="block text-xs font-heading font-semibold text-neutral-200 mb-3">
                Preferred Time to Call *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {callTimes.map((time) => (
                  <button
                    type="button"
                    key={time}
                    onClick={() => setPreferredCallTime(time)}
                    className={`py-3 px-4 rounded-xl border text-xs font-heading font-medium transition-all flex items-center justify-center gap-2 ${
                      preferredCallTime === time
                        ? 'bg-[#00cbfe] border-[#00cbfe] text-black font-bold shadow-[0_0_12px_rgba(0,203,254,0.3)]'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700'
                    }`}
                  >
                    <Clock size={14} /> {time}
                  </button>
                ))}
              </div>
            </div>

            {/* Additional Custom Fields */}
            {formConfig.customFields &&
              formConfig.customFields.filter((cf) => cf.enabled).length > 0 && (
                <div className="mb-8 pt-6 border-t border-neutral-800 space-y-4">
                  <p className="text-xs font-heading text-[#00cbfe] font-semibold">
                    Additional Event Details
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {formConfig.customFields
                      .filter((cf) => cf.enabled)
                      .map((cf) => (
                        <div key={cf.id}>
                          <label className="block text-xs font-heading font-semibold text-neutral-200 mb-2">
                            {cf.label} {cf.required && '*'}
                          </label>
                          {cf.type === 'select' ? (
                            <select
                              value={customFieldsData[cf.key] || ''}
                              onChange={(e) =>
                                setCustomFieldsData({ ...customFieldsData, [cf.key]: e.target.value })
                              }
                              className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl px-4 py-3 text-white text-sm outline-none font-sans"
                            >
                              <option value="" className="bg-neutral-900 text-white">Select an option...</option>
                              {cf.options?.map((opt) => (
                                <option key={opt} value={opt} className="bg-neutral-900 text-white">
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={cf.type === 'number' ? 'number' : 'text'}
                              value={customFieldsData[cf.key] || ''}
                              onChange={(e) =>
                                setCustomFieldsData({ ...customFieldsData, [cf.key]: e.target.value })
                              }
                              placeholder={`Enter ${cf.label.toLowerCase()}...`}
                              className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00cbfe] rounded-xl px-4 py-3 text-white placeholder-neutral-500 text-sm outline-none font-sans"
                            />
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}

            {/* Submit CTA Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold tracking-wide text-sm rounded-full transition-all shadow-[0_0_20px_rgba(0,203,254,0.35)] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Sending Inquiry...</span>
              ) : (
                <>
                  <Send size={16} /> Send Inquiry
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
