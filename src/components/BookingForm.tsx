import React, { useRef, useState } from 'react';
import { Calendar, MapPin, Phone, Mail, Clock, CheckCircle, Send, Sparkles, User, AlertCircle, Building, FileText, MessageCircle } from 'lucide-react';
import { Booking, CityOption, EventType, FormConfig, PreferredCallTime } from '../types';
import { EmailTriggerResult, WhatsAppTriggerResult } from '../lib/cloudFunctions';

interface BookingFormProps {
  formConfig: FormConfig;
  onSubmitBooking: (bookingData: Partial<Booking>) => Promise<{
    success: boolean;
    booking?: Booking;
    whatsappAlert?: WhatsAppTriggerResult;
    emailResult?: EmailTriggerResult;
    pendingEmailPromise?: Promise<EmailTriggerResult | undefined>;
  }>;
  preselectedPackageName?: string;
  onOpenTrackerModal?: (bookingId?: string) => void;
}

export const BookingForm: React.FC<BookingFormProps> = ({
  formConfig,
  onSubmitBooking,
  preselectedPackageName,
  onOpenTrackerModal,
}) => {
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [eventType, setEventType] = useState<EventType>('');
  const [city, setCity] = useState<CityOption>('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [preferredCallTime, setPreferredCallTime] = useState<PreferredCallTime>('Morning (10 AM - 12 PM)');
  const [customFieldsData, setCustomFieldsData] = useState<Record<string, string>>({});

  const sectionRef = useRef<HTMLElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [submittedBooking, setSubmittedBooking] = useState<Booking | null>(null);
  const [whatsappAlert, setWhatsappAlert] = useState<WhatsAppTriggerResult | null>(null);
  const [emailResult, setEmailResult] = useState<EmailTriggerResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const callTimes: PreferredCallTime[] = [
    'Morning (10 AM - 12 PM)',
    'Afternoon (2 PM - 5 PM)',
    'Evening (6 PM - 9 PM)',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMessage('');

    if (
      !fullName.trim() ||
      !contactNumber.trim() ||
      !email.trim() ||
      !eventType.trim() ||
      !city.trim() ||
      !eventDate ||
      !location.trim()
    ) {
      setErrorMessage('Please fill in all mandatory fields.');
      return;
    }

    setLoading(true);

    try {
      const res = await onSubmitBooking({
        fullName: fullName.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim(),
        eventType: eventType.trim(),
        city: city.trim(),
        eventDate,
        location: `${preselectedPackageName ? `[Package: ${preselectedPackageName}] ` : ''}${location.trim()}`,
        preferredCallTime,
        customFieldsData,
      });

      if (res.success && res.booking) {
        setSubmittedBooking(res.booking);
        setWhatsappAlert(res.whatsappAlert || null);
        setEmailResult(res.emailResult || null);
        if (!res.emailResult && res.pendingEmailPromise) {
          res.pendingEmailPromise
            .then((bgEmail) => {
              if (bgEmail) setEmailResult(bgEmail);
            })
            .catch(() => {});
        }
        window.requestAnimationFrame(() => {
          sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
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
    <section ref={sectionRef} id="booking-section" className="py-24 px-5 md:px-16 bg-transparent relative border-t border-white/10">
      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-2xl glass-accent flex items-center justify-center text-[#00cbfe] mx-auto mb-4">
            <Calendar className="w-8 h-8" />
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold text-white font-heading tracking-tight mb-2 text-balance">
            Book Your Dates
          </h2>
          <p className="text-slate-300 text-base font-sans max-w-lg mx-auto leading-relaxed">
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

          {preselectedPackageName && (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-accent text-[#00cbfe] font-heading text-xs font-bold">
                <Sparkles size={14} /> Selected Package: {preselectedPackageName}
              </div>
            </div>
          )}
        </div>

        {/* Success Confirmation Card */}
        {submittedBooking ? (
          <div className="glass-accent rounded-3xl p-8 md:p-12 animate-fade-in text-center">
            <div className="w-20 h-20 rounded-full bg-[#00cbfe] text-black flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(0,203,254,0.4)]">
              <CheckCircle size={40} />
            </div>

            <h3 className="text-3xl font-extrabold text-white font-heading mb-2">
              Thank You — Inquiry Received
            </h3>
            <p className="text-[#00cbfe] font-mono text-sm tracking-widest uppercase mb-6 font-bold">
              Reference: {submittedBooking.id}
            </p>

            <div className="glass-subtle rounded-2xl p-6 text-left max-w-xl mx-auto space-y-3 mb-6 font-sans text-xs">
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-slate-400">Name</span>
                <span className="text-white font-semibold">{submittedBooking.fullName}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2">
                <span className="text-slate-400 shrink-0">Description of Shoot</span>
                <span className="text-[#00cbfe] font-semibold text-right">{submittedBooking.eventType}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-slate-400">City &amp; Date</span>
                <span className="text-white font-semibold">
                  {submittedBooking.city} · {submittedBooking.eventDate}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-slate-400">Preferred Call Window</span>
                <span className="text-white font-semibold">{submittedBooking.preferredCallTime}</span>
              </div>
            </div>

            {/* Email Dispatch Status Card */}
            <div
              className={`max-w-xl mx-auto rounded-2xl p-4 text-xs font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left mb-4 backdrop-blur-xl border ${
                emailResult?.delivered
                  ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                  : 'glass-subtle text-slate-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <Mail className={`shrink-0 mt-0.5 ${emailResult?.delivered ? 'text-emerald-400' : 'text-[#00cbfe]'}`} size={18} />
                <div>
                  <span className="font-bold text-white block text-xs mb-0.5">
                    {emailResult?.delivered
                      ? 'Booking Email Alert Dispatched'
                      : 'Inquiry Saved — Email Ready'}
                  </span>
                  <span className="leading-relaxed block">
                    {emailResult?.delivered ? (
                      <>
                        Reference <strong>#{submittedBooking.id}</strong> has been sent to our booking team
                        {emailResult.clientEmailStatus.status === 'SENT' && (
                          <> and a confirmation copy sent to <strong>{submittedBooking.email}</strong></>
                        )}
                        .
                      </>
                    ) : (
                      <>
                        Reference <strong>#{submittedBooking.id}</strong> is saved in our calendar.
                        {emailResult?.message ? ` ${emailResult.message}` : ' Tap Send Email if you would also like to send a direct copy from your mail app.'}
                      </>
                    )}
                  </span>
                </div>
              </div>
              {!emailResult?.delivered && emailResult?.mailtoUrl && (
                <a
                  href={emailResult.mailtoUrl}
                  className="px-4 py-2.5 bg-[#00cbfe] hover:bg-sky-300 text-black font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Mail size={14} /> Send Email
                </a>
              )}
            </div>

            {/* Admin WhatsApp Notification Status Card */}
            {(whatsappAlert || submittedBooking.whatsappAlertUrl) && (
              <div className="max-w-xl mx-auto glass-subtle border-emerald-400/30 rounded-2xl p-4 text-xs font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left mb-8">
                <div className="flex items-start gap-3">
                  <MessageCircle className="shrink-0 text-emerald-400 mt-0.5" size={18} />
                  <div>
                    <span className="font-bold text-white block text-xs mb-0.5">
                      {(whatsappAlert?.mode || submittedBooking.whatsappAlertStatus) === 'SENT'
                        ? 'Team Notified on WhatsApp'
                        : 'Message Our Team on WhatsApp'}
                    </span>
                    <span className="text-slate-300 text-xs block">
                      {(whatsappAlert?.mode || submittedBooking.whatsappAlertStatus) === 'SENT'
                        ? 'Our crew has received your booking summary on WhatsApp.'
                        : 'Tap here if you would also like to share your booking summary directly on WhatsApp.'}
                    </span>
                  </div>
                </div>
                {(whatsappAlert?.whatsappUrl || submittedBooking.whatsappAlertUrl) && (
                  <a
                    href={whatsappAlert?.whatsappUrl || submittedBooking.whatsappAlertUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <MessageCircle size={14} /> Message on WhatsApp
                  </a>
                )}
              </div>
            )}

            <p className="text-slate-300 text-sm mb-8 font-sans">
              Our booking coordinator will reach out on{' '}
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
                  setEmailResult(null);
                  setFullName('');
                  setContactNumber('');
                  setEmail('');
                  setEventType('');
                  setCity('');
                  setEventDate('');
                  setLocation('');
                  setPreferredCallTime('Morning (10 AM - 12 PM)');
                  setCustomFieldsData({});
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
            className="glass-surface rounded-3xl p-6 md:p-10"
          >
            {errorMessage && (
              <div className="mb-6 p-4 rounded-2xl bg-red-500/15 border border-red-400/40 backdrop-blur-md text-red-200 text-xs font-sans flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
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
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm font-sans"
                  />
                </div>
              </div>

              {/* Contact Number */}
              <div>
                <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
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
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm font-sans"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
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
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm font-sans"
                  />
                </div>
              </div>

              {/* Event Date */}
              <div>
                <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
                  Event Date *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe] pointer-events-none" />
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm font-sans"
                  />
                </div>
              </div>

              {/* City Name Text Input */}
              <div className="md:col-span-2">
                <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
                  City *
                </label>
                <div className="relative">
                  <Building className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe] pointer-events-none" />
                  <input
                    type="text"
                    required
                    placeholder="Enter your city name (e.g. Vijayawada, Mumbai, Hyderabad, Goa)"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm font-sans"
                  />
                </div>
              </div>

              {/* Description of Shoot */}
              <div className="md:col-span-2">
                <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
                  Description of Shoot *
                </label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-[#00cbfe] pointer-events-none" />
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe your shoot requirements, event schedule, vibe, or coverage details..."
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm font-sans resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Venue & Address */}
            <div className="mb-8">
              <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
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
                  className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm font-sans resize-none"
                />
              </div>
            </div>

            {/* Preferred Time to Call */}
            <div className="mb-8">
              <label className="block text-xs font-heading font-semibold text-slate-200 mb-3">
                Preferred Time to Call *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {callTimes.map((time) => (
                  <button
                    type="button"
                    key={time}
                    onClick={() => setPreferredCallTime(time)}
                    className={`py-3 px-4 rounded-xl text-xs font-heading font-medium transition-all flex items-center justify-center gap-2 ${
                      preferredCallTime === time
                        ? 'bg-[#00cbfe] border border-[#00cbfe] text-black font-bold shadow-[0_0_16px_rgba(0,203,254,0.35)]'
                        : 'glass-pill text-slate-300 hover:text-white'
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
                <div className="mb-8 pt-6 border-t border-white/10 space-y-4">
                  <p className="text-xs font-heading text-[#00cbfe] font-semibold">
                    Additional Event Details
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {formConfig.customFields
                      .filter((cf) => cf.enabled)
                      .map((cf) => (
                        <div key={cf.id}>
                          <label className="block text-xs font-heading font-semibold text-slate-200 mb-2">
                            {cf.label} {cf.required && '*'}
                          </label>
                          {cf.type === 'select' ? (
                            <select
                              value={customFieldsData[cf.key] || ''}
                              onChange={(e) =>
                                setCustomFieldsData({ ...customFieldsData, [cf.key]: e.target.value })
                              }
                              className="w-full glass-input rounded-xl px-4 py-3 text-sm font-sans"
                            >
                              <option value="" className="bg-[#0b111e] text-white">Select an option...</option>
                              {cf.options?.map((opt) => (
                                <option key={opt} value={opt} className="bg-[#0b111e] text-white">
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
                              className="w-full glass-input rounded-xl px-4 py-3 text-sm font-sans"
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
              className="w-full py-4 bg-[#00cbfe] hover:bg-sky-300 text-black font-heading font-bold tracking-wide text-sm rounded-full transition-all shadow-[0_0_24px_rgba(0,203,254,0.4)] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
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
