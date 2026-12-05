import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { WhyChoose } from './components/WhyChoose';
import { ReelsSection } from './components/ReelsSection';
import { PackagesSection } from './components/PackagesSection';
import { ClientReviews } from './components/ClientReviews';
import { BookingForm } from './components/BookingForm';
import { TeamPortal } from './components/TeamPortal';
import { TeamSection } from './components/TeamSection';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';
import { WatermarkBackground } from './components/IClicksLogo';
import { AuthModal } from './components/AuthModal';
import { IPhoneShowcaseModal } from './components/IPhoneShowcaseModal';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { BookingTrackerModal } from './components/BookingTrackerModal';
import {
  initialBookings,
  initialClientReviews,
  initialFormConfig,
  initialPackages,
  initialReels,
  initialTeamMembers,
  initialSocials,
  initialSlots,
  initialWhyChoosePillars,
} from './data/initialData';
import { Booking, ClientReview, FormConfig, Package, Reel, SlotAssignment, TeamMember, SocialLinks, WhyChoosePillar } from './types';
import {
  COLLECTIONS,
  subscribeToCollection,
  subscribeToDocument,
  addFirestoreDoc,
  setFirestoreDoc,
  deleteFirestoreDoc,
  resolveFirebaseRedirectSignIn,
  firebaseSignOut,
} from './lib/firebase';
import {
  buildFallbackWhatsAppAlert,
  triggerBookingConfirmationEmails,
  triggerAdminWhatsAppAlert,
  WhatsAppTriggerResult,
  EmailTriggerResult,
  resolveOwnerEmail,
} from './lib/cloudFunctions';

export function App() {
  const [activeTab, setActiveTab] = useState<'client' | 'team' | 'admin'>('client');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showIPhoneModal, setShowIPhoneModal] = useState(false);
  const [showTrackerModal, setShowTrackerModal] = useState(false);
  const [trackerInitialQuery, setTrackerInitialQuery] = useState('');

  const handleOpenTrackerModal = (bookingId?: string) => {
    setTrackerInitialQuery(bookingId || '');
    setShowTrackerModal(true);
  };

  // Authentication Session States
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [authenticatedTeamMember, setAuthenticatedTeamMember] = useState<TeamMember | null>(null);

  // Application Realtime Data States
  const [formConfig, setFormConfig] = useState<FormConfig>(initialFormConfig);
  const [reels, setReels] = useState<Reel[]>([]);
  const [packages, setPackages] = useState<Package[]>(initialPackages);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [socials, setSocials] = useState<SocialLinks>(initialSocials);
  const [slots, setSlots] = useState<SlotAssignment[]>(initialSlots);
  const [whyChoosePillars, setWhyChoosePillars] = useState<WhyChoosePillar[]>(initialWhyChoosePillars);
  const [clientReviews, setClientReviews] = useState<ClientReview[]>(initialClientReviews);
  const [selectedPackageName, setSelectedPackageName] = useState<string | undefined>(undefined);

  // SUBSCRIBE TO FIRESTORE REAL-TIME COLLECTIONS
  useEffect(() => {
    // 1. Subscribe to Form Config Document
    const unsubscribeConfig = subscribeToDocument<FormConfig>('form_configs', 'main_config', (doc) => {
      if (doc) setFormConfig(doc);
    });

    // 2. Subscribe to Reels Collection
    const unsubscribeReels = subscribeToCollection<Reel>('reels', (items) => {
      const uniqueReels = Array.from(new Map(items.map((r) => [r.id, r])).values()).sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return String(b.id).localeCompare(String(a.id));
      });
      setReels(uniqueReels);
    });

    // 3. Subscribe to Packages Collection
    const unsubscribePackages = subscribeToCollection<Package>('packages', (items) => {
      setPackages(items || []);
    });

    // 4. Subscribe to Bookings Collection
    const unsubscribeBookings = subscribeToCollection<Booking>('bookings', (items) => {
      const sorted = [...items].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setBookings(sorted);
    });

    // 5. Subscribe to Team Members Collection
    const unsubscribeTeam = subscribeToCollection<TeamMember>('teamMembers', (items) => {
      setTeamMembers(items || []);
    });

    // 6. Subscribe to Social Media Links Document
    const unsubscribeSocials = subscribeToDocument<SocialLinks>('socials', 'main_socials', (doc) => {
      if (doc) setSocials(doc);
    });

    // 7. Subscribe to Slots Collection
    const unsubscribeSlots = subscribeToCollection<SlotAssignment>('slots', (items) => {
      setSlots(items);
    });

    // 8. Subscribe to Why Choose Pillars Collection
    const unsubscribeWhyChoose = subscribeToCollection<WhyChoosePillar>('why_choose', (items) => {
      if (items && items.length > 0) {
        setWhyChoosePillars(items);
      } else {
        setWhyChoosePillars(initialWhyChoosePillars);
      }
    });

    // 9. Subscribe to Client Reviews Collection
    const unsubscribeReviews = subscribeToCollection<ClientReview>(COLLECTIONS.CLIENT_REVIEWS, (items) => {
      const sorted = [...(items || [])].sort((a, b) => {
        if (Boolean(a.featured) !== Boolean(b.featured)) {
          return a.featured ? -1 : 1;
        }
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
      setClientReviews(sorted);
    });

    resolveFirebaseRedirectSignIn();

    return () => {
      unsubscribeConfig();
      unsubscribeReels();
      unsubscribePackages();
      unsubscribeBookings();
      unsubscribeTeam();
      unsubscribeSocials();
      unsubscribeSlots();
      unsubscribeWhyChoose();
      unsubscribeReviews();
    };
  }, []);

  // DYNAMIC WEBSITE FONT APPLIER EFFECT
  useEffect(() => {
    const selectedFont = formConfig.fontFamily || 'Plus Jakarta Sans';
    let bodyFont = `'${selectedFont}', sans-serif`;
    let headingFont = `'${selectedFont}', sans-serif`;

    if (['Playfair Display', 'Cinzel', 'Cormorant Garamond'].includes(selectedFont)) {
      bodyFont = `'${selectedFont}', serif`;
      headingFont = `'${selectedFont}', serif`;
    }

    document.documentElement.style.setProperty('--app-font-body', bodyFont);
    document.documentElement.style.setProperty('--app-font-heading', headingFont);
    document.body.style.fontFamily = bodyFont;
  }, [formConfig.fontFamily]);

  // DEEP-LINK SUPPORT FOR CLEAN SITEMAP ROUTES
  useEffect(() => {
    const routeToSection: Record<string, string> = {
      '/about': 'why-us-section',
      '/crew': 'team-section',
      '/films': 'reels-section',
      '/packages': 'packages-section',
      '/reviews': 'reviews-section',
      '/book': 'booking-section',
    };
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const targetId = routeToSection[path] || (window.location.hash ? window.location.hash.slice(1) : '');
    if (targetId) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, []);


  // MOVING BLACK GLASS SCROLL PARALLAX ENGINE (compositor CSS vars, zero React re-renders)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId: number | null = null;
    const updateGlassVars = () => {
      rafId = null;
      const y = window.scrollY || 0;
      const root = document.documentElement.style;

      const pane1X = Math.sin(y * 0.0018) * 75 - Math.min(y * 0.04, 80);
      const pane1Y = Math.cos(y * 0.0014) * 45 - (y * 0.11) % 140;
      const pane2X = Math.cos(y * 0.0016) * 85 + Math.min(y * 0.03, 60);
      const pane2Y = Math.sin(y * 0.0015) * 55 + ((y * 0.08) % 120);
      const pane3Y = Math.sin(y * 0.002) * 50 - ((y * 0.07) % 110);
      const streakX = -25 + ((y * 0.09) % 75);
      const slowWatermarkY = Math.sin(y * 0.0012) * 28;
      const watermarkScale = Math.sin(y * 0.001) * 0.035;
      const shinePos = 15 + ((y * 0.065) % 70);

      root.setProperty('--glass-pane-1-x', `${pane1X.toFixed(1)}px`);
      root.setProperty('--glass-pane-1-y', `${pane1Y.toFixed(1)}px`);
      root.setProperty('--glass-pane-2-x', `${pane2X.toFixed(1)}px`);
      root.setProperty('--glass-pane-2-y', `${pane2Y.toFixed(1)}px`);
      root.setProperty('--glass-pane-3-y', `${pane3Y.toFixed(1)}px`);
      root.setProperty('--glass-streak-x', `${streakX.toFixed(1)}%`);
      root.setProperty('--glass-scroll-slow', `${slowWatermarkY.toFixed(1)}px`);
      root.setProperty('--glass-scroll-scale', `${watermarkScale.toFixed(4)}`);
      root.setProperty('--glass-shine-pos', `${shinePos.toFixed(1)}%`);
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateGlassVars);
      }
    };

    updateGlassVars();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const [authModalPortal, setAuthModalPortal] = useState<'admin' | 'team'>('team');

  // Handle Tab Switch Restrictions
  const handleTabChange = (tab: 'client' | 'team' | 'admin') => {
    if (tab === 'admin' && !isAdminAuthenticated) {
      setAuthModalPortal('admin');
      setShowAuthModal(true);
      return;
    }
    if (tab === 'team' && !authenticatedTeamMember) {
      setAuthModalPortal('team');
      setShowAuthModal(true);
      return;
    }
    setActiveTab(tab);
  };

  // Customer Booking Submission (Saves to Firestore + Dispatches Admin WhatsApp & Email Alerts)
  const handleBookingSubmit = async (
    bookingData: Partial<Booking>
  ): Promise<{
    success: boolean;
    booking?: Booking;
    whatsappAlert?: WhatsAppTriggerResult;
    emailResult?: EmailTriggerResult;
    pendingEmailPromise?: Promise<EmailTriggerResult | undefined>;
  }> => {
    const bookingId = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking: Booking = {
      id: bookingId,
      fullName: bookingData.fullName || '',
      contactNumber: bookingData.contactNumber || '',
      email: bookingData.email || '',
      eventType: bookingData.eventType || 'Custom Shoot',
      city: bookingData.city || '',
      eventDate: bookingData.eventDate || '',
      location: bookingData.location || '',
      preferredCallTime: bookingData.preferredCallTime || 'Morning (10 AM - 12 PM)',
      customFieldsData: bookingData.customFieldsData || {},
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    const ownerEmail = resolveOwnerEmail(socials?.email);

    try {
      // 1. Store booking data in Firestore first
      await setFirestoreDoc('bookings', bookingId, newBooking);

      // 2. Dispatch Admin WhatsApp Alert & Confirmation Emails in parallel
      const fallbackWa = triggerAdminWhatsAppAlert(newBooking, socials?.whatsapp).catch(() => undefined);
      const emailPromise = triggerBookingConfirmationEmails(newBooking, ownerEmail).catch((e) => {
        console.error('Booking email trigger error:', e);
        return undefined;
      });

      const [whatsappAlert, emailResult] = await Promise.race([
        Promise.all([fallbackWa, emailPromise]),
        new Promise<[undefined, undefined]>((resolve) =>
          window.setTimeout(() => resolve([undefined, undefined]), 2500)
        ),
      ]);

      const resolvedWhatsApp = whatsappAlert || buildFallbackWhatsAppAlert(newBooking, socials?.whatsapp);
      const enrichedBooking: Booking = {
        ...newBooking,
        whatsappAlertStatus: resolvedWhatsApp.mode,
        whatsappAlertUrl: resolvedWhatsApp.whatsappUrl,
        whatsappAlertSentAt: resolvedWhatsApp.timestamp,
        whatsappAlertProvider: resolvedWhatsApp.provider,
      };

      setFirestoreDoc('bookings', bookingId, enrichedBooking).catch((err) =>
        console.warn('Non-blocking booking metadata enrichment failed:', err)
      );
      setBookings((prev) => [enrichedBooking, ...prev.filter((b) => b.id !== bookingId)]);

      return {
        success: true,
        booking: enrichedBooking,
        whatsappAlert: resolvedWhatsApp,
        emailResult,
        pendingEmailPromise: emailResult ? undefined : emailPromise,
      };
    } catch (err) {
      console.error('Error saving booking to Firestore:', err);
      // Fallback via Express API (also stores booking & triggers WhatsApp + Email alert)
      try {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...bookingData, id: bookingId, adminWhatsApp: socials?.whatsapp, adminEmail: ownerEmail }),
        });
        const data = await res.json();
        if (data.success && data.booking) {
          setBookings((prev) => [data.booking, ...prev.filter((b) => b.id !== data.booking.id)]);
          const emailResult = data.emailResult || await triggerBookingConfirmationEmails(data.booking, ownerEmail).catch(() => undefined);
          return { success: true, booking: data.booking, whatsappAlert: data.whatsappAlert, emailResult };
        }
      } catch (e) {
        console.error(e);
      }
    }
    return { success: false };
  };

  // Admin Update Form Layout (Saves to Firestore)
  const handleUpdateFormConfig = async (newConfig: FormConfig) => {
    try {
      await setFirestoreDoc('form_configs', 'main_config', newConfig);
      setFormConfig(newConfig);
      return true;
    } catch (err) {
      console.error('Error updating form config in Firestore:', err);
    }
    return false;
  };

  // Admin Add / Delete Reel
  const handleAddReel = async (reelData: Partial<Reel>) => {
    const reelId = reelData.id || `reel-${Date.now()}`;
    const newReel: Reel = {
      id: reelId,
      title: reelData.title || 'Cinematic Video Reel',
      category: reelData.category || 'Reels & Instagram',
      coverImage: reelData.coverImage || '',
      audioUrl: reelData.audioUrl ? reelData.audioUrl.trim() : '',
      videoUrl: reelData.videoUrl ? reelData.videoUrl.trim() : '',
      ...(reelData.driveFileId ? { driveFileId: reelData.driveFileId.trim() } : {}),
      ...(reelData.storagePath ? { storagePath: reelData.storagePath.trim() } : {}),
      ...(reelData.uploadedBy ? { uploadedBy: reelData.uploadedBy.trim() } : {}),
      ...(reelData.storageProvider ? { storageProvider: reelData.storageProvider } : {}),
      views: reelData.views || '0',
      duration: reelData.duration || '0:30',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      tags: reelData.tags && reelData.tags.length > 0 ? reelData.tags : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
      isPinned: reelData.isPinned || false,
    };

    try {
      await setFirestoreDoc('reels', reelId, newReel);
      setReels((prev) => [newReel, ...prev.filter((r) => r.id !== reelId)]);
      return true;
    } catch (err) {
      console.error('Error adding reel to Firestore:', err);
    }
    return false;
  };

  const handleDeleteReel = async (id: string) => {
    try {
      await deleteFirestoreDoc('reels', id);
      setReels((prev) => prev.filter((r) => r.id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting reel:', err);
    }
    return false;
  };

  const handleTogglePinReel = async (id: string) => {
    const target = reels.find((r) => r.id === id);
    if (!target) return false;
    const updatedReel: Reel = { ...target, isPinned: !target.isPinned };
    try {
      await setFirestoreDoc('reels', id, updatedReel);
      setReels((prev) => prev.map((r) => (r.id === id ? updatedReel : r)));
      return true;
    } catch (err) {
      console.error('Error toggling pin on reel:', err);
    }
    return false;
  };

  // Admin Add / Delete Package
  const handleAddPackage = async (pkgData: Partial<Package>) => {
    const pkgId = `pkg-${Date.now()}`;
    const newPkg: Package = {
      id: pkgId,
      name: pkgData.name || 'Custom Package',
      category: pkgData.category || 'WEDDING',
      basePrice: pkgData.basePrice || 125000,
      description: pkgData.description || 'Custom ICLICKS package',
      features: pkgData.features || [],
      status: 'Active',
      popular: pkgData.popular || false,
    };

    try {
      await setFirestoreDoc('packages', pkgId, newPkg);
      setPackages((prev) => [newPkg, ...prev.filter((p) => p.id !== pkgId)]);
      return true;
    } catch (err) {
      console.error('Error adding package:', err);
    }
    return false;
  };

  const handleDeletePackage = async (id: string) => {
    try {
      await deleteFirestoreDoc('packages', id);
      setPackages((prev) => prev.filter((p) => p.id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting package:', err);
    }
    return false;
  };

  // Admin Add / Delete / Update Team Member
  const handleAddTeamMember = async (memberData: Partial<TeamMember>) => {
    const teamId = memberData.id || `ICL-TEAM-${100 + teamMembers.length + 1}`;
    const newMember: TeamMember = {
      id: teamId,
      name: memberData.name || 'Team Cinematographer',
      role: memberData.role || 'Cinematographer',
      phone: memberData.phone || '+91 98765 00000',
      email: memberData.email || 'crew@wetheiclicks.com',
      accessKey: memberData.accessKey || 'iclicks@123',
      avatar: memberData.avatar || '',
      status: memberData.status || 'Active',
      bio: memberData.bio || `${memberData.name || 'Cinematographer'} is a skilled content creator capturing royal moments with precision.`,
      specialties: memberData.specialties || ['Cinematography', 'Direction'],
      yearsExperience: memberData.yearsExperience ?? 6,
      completedShoots: memberData.completedShoots ?? 120,
      cameraGear: memberData.cameraGear || ['iPhone 16 Pro Max 4K ProRes', 'Gimbal Stabilizer', 'Wireless Mic Set'],
      awardText: memberData.awardText || 'Master Content Creator',
    };

    try {
      await setFirestoreDoc('teamMembers', teamId, newMember);
      setTeamMembers((prev) => [newMember, ...prev.filter((m) => m.id !== teamId)]);
      return true;
    } catch (err) {
      console.error('Error adding team member:', err);
    }
    return false;
  };

  const handleUpdateTeamMember = async (updatedMember: TeamMember) => {
    try {
      await setFirestoreDoc('teamMembers', updatedMember.id, updatedMember);
      setTeamMembers((prev) => prev.map((m) => (m.id === updatedMember.id ? updatedMember : m)));
      return true;
    } catch (err) {
      console.error('Error updating team member:', err);
    }
    return false;
  };

  const handleDeleteTeamMember = async (id: string) => {
    try {
      await deleteFirestoreDoc('teamMembers', id);
      setTeamMembers((prev) => prev.filter((m) => m.id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting team member:', err);
    }
    return false;
  };

  // Admin Delete Booking Log
  const handleDeleteBooking = async (id: string) => {
    try {
      await deleteFirestoreDoc('bookings', id);
      setBookings((prev) => prev.filter((b) => b.id !== id));
      const linkedSlot = slots.find((s) => s.bookingId === id);
      if (linkedSlot) {
        await deleteFirestoreDoc('slots', linkedSlot.id);
        setSlots((prev) => prev.filter((s) => s.bookingId !== id));
      }
      return true;
    } catch (err) {
      console.error('Error deleting booking:', err);
    }
    return false;
  };

  // Admin Delete Assigned Slot
  const handleDeleteSlot = async (id: string) => {
    try {
      await deleteFirestoreDoc('slots', id);
      setSlots((prev) => prev.filter((s) => s.id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting assigned slot:', err);
    }
    return false;
  };

  // Update Team Member Password (used in SMS Password Reset)
  const handleUpdateTeamMemberPassword = async (teamId: string, newPass: string) => {
    const member = teamMembers.find((m) => m.id === teamId);
    if (!member) return false;

    const updated = { ...member, accessKey: newPass };
    try {
      await setFirestoreDoc('teamMembers', teamId, updated);
      setTeamMembers((prev) => prev.map((m) => (m.id === teamId ? updated : m)));
      return true;
    } catch (err) {
      console.error('Error updating team member password:', err);
    }
    return false;
  };

  // Update Social Links in Firestore
  const handleUpdateSocials = async (newSocials: SocialLinks) => {
    try {
      await setFirestoreDoc('socials', 'main_socials', newSocials);
      setSocials(newSocials);
      return true;
    } catch (err) {
      console.error('Error updating socials:', err);
    }
    return false;
  };

  // Assign Booking Slot to Team Member
  const handleAssignBooking = async (assignData: {
    bookingId: string;
    teamMemberId: string;
    slotTime: string;
    equipment: string;
    notes?: string;
  }) => {
    const booking = bookings.find((b) => b.id === assignData.bookingId);
    const teamMember = teamMembers.find((t) => t.id === assignData.teamMemberId);
    if (!booking || !teamMember) return false;

    const updatedBooking: Booking = {
      ...booking,
      assignedTeamMemberId: teamMember.id,
      assignedTeamMemberName: teamMember.name,
      assignedSlotTime: assignData.slotTime,
      status: 'Slot Assigned',
    };

    const slotId = `SLOT-${Math.floor(100 + Math.random() * 900)}`;
    const newSlot: SlotAssignment = {
      id: slotId,
      bookingId: booking.id,
      teamMemberId: teamMember.id,
      teamMemberName: teamMember.name,
      clientName: booking.fullName,
      clientContact: booking.contactNumber,
      eventType: booking.eventType,
      eventDate: booking.eventDate,
      slotTime: assignData.slotTime,
      venueAddress: booking.location,
      city: booking.city,
      equipment: assignData.equipment,
      status: 'Assigned',
      notes: assignData.notes || 'Assigned by Admin',
    };

    try {
      await setFirestoreDoc('bookings', booking.id, updatedBooking);
      await setFirestoreDoc('slots', slotId, newSlot);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? updatedBooking : b)));
      setSlots((prev) => [newSlot, ...prev]);
      return true;
    } catch (err) {
      console.error('Error assigning slot:', err);
    }
    return false;
  };

  // Team Slot Status Update
  const handleUpdateSlotStatus = async (slotId: string, newStatus: SlotAssignment['status']) => {
    const slot = slots.find((s) => s.id === slotId);
    if (!slot) return;

    const updatedSlot = { ...slot, status: newStatus };
    try {
      await setFirestoreDoc('slots', slotId, updatedSlot);
      setSlots((prev) => prev.map((s) => (s.id === slotId ? updatedSlot : s)));
    } catch (err) {
      console.error('Error updating slot status:', err);
    }
  };

  // Admin Add / Delete Why Choose Pillar
  const handleAddWhyChoosePillar = async (pillarData: Partial<WhyChoosePillar>) => {
    const pillarId = `pillar-${Date.now()}`;
    const newPillar: WhyChoosePillar = {
      id: pillarId,
      title: pillarData.title || '',
      tagline: pillarData.tagline || 'EXCELLENCE & ARTISTRY',
      description: pillarData.description || '',
      image: pillarData.image || '',
      badgeText: pillarData.badgeText || 'iCLICKS Quality',
      iconType: pillarData.iconType || 'film',
    };

    try {
      await setFirestoreDoc('why_choose', pillarId, newPillar);
      setWhyChoosePillars((prev) => [newPillar, ...prev]);
      return true;
    } catch (err) {
      console.error('Error adding why choose pillar:', err);
      setWhyChoosePillars((prev) => [newPillar, ...prev]);
      return true;
    }
  };

  const handleDeleteWhyChoosePillar = async (id: string) => {
    try {
      await deleteFirestoreDoc('why_choose', id);
      setWhyChoosePillars((prev) => prev.filter((p) => p.id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting why choose pillar:', err);
      setWhyChoosePillars((prev) => prev.filter((p) => p.id !== id));
      return true;
    }
  };

  // Admin Add / Update / Delete Client Review (client_reviews collection)
  const buildSanitizedReview = (reviewId: string, reviewData: Partial<ClientReview>, existingCreatedAt?: string): ClientReview => {
    const clampedRating = Math.max(1, Math.min(5, Math.round(Number(reviewData.rating) || 5)));
    const payload: ClientReview = {
      id: reviewId,
      clientName: (reviewData.clientName || '').trim().slice(0, 100),
      eventType: (reviewData.eventType || 'Cinematic Wedding').trim().slice(0, 80),
      city: (reviewData.city || 'Mumbai').trim().slice(0, 60),
      rating: clampedRating,
      quote: (reviewData.quote || '').trim().slice(0, 1200),
      isPublished: reviewData.isPublished ?? true,
      featured: Boolean(reviewData.featured),
      createdAt: (existingCreatedAt || reviewData.createdAt || new Date().toISOString()).slice(0, 60),
    };
    if (reviewData.eventDate?.trim()) {
      payload.eventDate = reviewData.eventDate.trim().slice(0, 40);
    }
    if (reviewData.packageOrService?.trim()) {
      payload.packageOrService = reviewData.packageOrService.trim().slice(0, 100);
    }
    return payload;
  };

  const handleAddReview = async (reviewData: Partial<ClientReview>) => {
    const reviewId = `rev-${Date.now()}`;
    const newReview = buildSanitizedReview(reviewId, reviewData);
    try {
      await setFirestoreDoc(COLLECTIONS.CLIENT_REVIEWS, reviewId, newReview);
      setClientReviews((prev) => [newReview, ...prev.filter((r) => r.id !== reviewId)]);
      return true;
    } catch (err) {
      console.error('Error adding client review:', err);
      return false;
    }
  };

  const handleUpdateReview = async (updatedReview: ClientReview) => {
    const existing = clientReviews.find((r) => r.id === updatedReview.id);
    const cleanReview = buildSanitizedReview(updatedReview.id, updatedReview, existing?.createdAt || updatedReview.createdAt);
    try {
      await setFirestoreDoc(COLLECTIONS.CLIENT_REVIEWS, cleanReview.id, cleanReview);
      setClientReviews((prev) => prev.map((r) => (r.id === cleanReview.id ? cleanReview : r)));
      return true;
    } catch (err) {
      console.error('Error updating client review:', err);
      return false;
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await deleteFirestoreDoc(COLLECTIONS.CLIENT_REVIEWS, id);
      setClientReviews((prev) => prev.filter((r) => r.id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting client review:', err);
      return false;
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectPackage = (pkg: Package) => {
    setSelectedPackageName(pkg.name);
    scrollToSection('booking-section');
  };

  // Filter slots for logged in team member
  const loggedInTeamSlots = authenticatedTeamMember
    ? slots.filter((s) => s.teamMemberId === authenticatedTeamMember.id)
    : [];

  return (
    <div className="min-h-screen bg-[#020306] text-[#f2f6fb] font-sans selection:bg-[#00cbfe] selection:text-black relative overflow-x-hidden">
      {/* MOVING BLACK OBSIDIAN GLASS ARCHITECTURAL BACKDROP */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#020306]">
        {/* Deep obsidian radial ambient base */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.045),transparent_58%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_75%,rgba(0,203,254,0.06),transparent_50%)]" />

        {/* Sliding Smoked Glass Sheet 1 (Upper-Left Diagonal Plane) */}
        <div
          className="moving-glass-pane absolute -top-24 -left-32 w-[78vw] max-w-[980px] h-[520px] rounded-[48px] will-change-transform"
          style={{
            transform:
              'translate3d(var(--glass-pane-1-x, 0px), var(--glass-pane-1-y, 0px), 0) rotate(-14deg)',
          }}
        />

        {/* Sliding Smoked Glass Sheet 2 (Right Counter-Gliding Prism) */}
        <div
          className="moving-glass-pane absolute top-[22%] -right-36 w-[72vw] max-w-[900px] h-[560px] rounded-[56px] will-change-transform"
          style={{
            transform:
              'translate3d(var(--glass-pane-2-x, 0px), var(--glass-pane-2-y, 0px), 0) rotate(16deg)',
          }}
        />

        {/* Sliding Specular Glass Refraction Ribbon */}
        <div
          className="moving-glass-ribbon absolute top-[48%] -left-[25%] w-[150%] h-40 will-change-transform"
          style={{
            transform:
              'translate3d(var(--glass-streak-x, -10%), var(--glass-pane-3-y, 0px), 0) rotate(-9deg)',
          }}
        />

        {/* Sliding Lower Obsidian Glass Bevel */}
        <div
          className="moving-glass-pane absolute -bottom-32 left-[12%] w-[76vw] max-w-[940px] h-[440px] rounded-[44px] will-change-transform"
          style={{
            transform:
              'translate3d(calc(var(--glass-pane-1-x, 0px) * -0.7), var(--glass-pane-3-y, 0px), 0) rotate(8deg)',
          }}
        />
      </div>

      {/* BACKGROUND WATERMARK OF ICLICKS LOGO ACROSS ALL PAGES */}
      <WatermarkBackground opacity={0.09} logoUrl={socials?.customLogoUrl} />

      {/* SHOT ON IPHONE INTERACTIVE SHOWCASE MODAL */}
      <IPhoneShowcaseModal
        isOpen={showIPhoneModal}
        onClose={() => setShowIPhoneModal(false)}
        onBookNow={() => {
          setShowIPhoneModal(false);
          scrollToSection('booking-section');
        }}
      />

      {/* LOGIN & AUTHENTICATION MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-2xl z-[100] flex items-center justify-center p-5 overflow-y-auto">
          <div className="w-full max-w-md relative">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute -top-10 right-0 text-neutral-300 hover:text-white font-mono text-xs uppercase px-3 py-1 rounded-full glass-pill"
            >
              Close [✕]
            </button>
            <AuthModal
              teamMembers={teamMembers}
              socials={socials}
              initialPortal={authModalPortal}
              onAdminLoginSuccess={() => {
                setIsAdminAuthenticated(true);
                setShowAuthModal(false);
                setActiveTab('admin');
              }}
              onTeamLoginSuccess={(member) => {
                setAuthenticatedTeamMember(member);
                setShowAuthModal(false);
                setActiveTab('team');
              }}
              onUpdateTeamMemberPassword={handleUpdateTeamMemberPassword}
            />
          </div>
        </div>
      )}

      {/* Top Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        onNavigateSection={scrollToSection}
        onOpenIPhoneModal={() => setShowIPhoneModal(true)}
        onOpenTrackerModal={() => handleOpenTrackerModal()}
        socials={socials}
      />

      {/* View Switcher Content */}
      <main className="w-full relative z-10">
        {activeTab === 'client' && (
          <div className="animate-fade-in">
            {/* Hero Section */}
            <Hero
              onBookClick={() => scrollToSection('booking-section')}
              onReelsClick={() => scrollToSection('reels-section')}
              onOpenIPhoneModal={() => setShowIPhoneModal(true)}
              socials={socials}
              customLogoUrl={socials?.customLogoUrl}
            />

            {/* Why Choose ICLICKS */}
            <WhyChoose pillars={whyChoosePillars} onOpenIPhoneModal={() => setShowIPhoneModal(true)} />

            {/* Meet the Team Section */}
            <TeamSection teamMembers={teamMembers} />

            {/* Reels & MP3 Audio Section */}
            <ReelsSection reels={reels} onBookClick={() => scrollToSection('booking-section')} />

            {/* Service Packages Section */}
            <PackagesSection packages={packages} onSelectPackage={handleSelectPackage} />

            {/* Client Testimonials Section */}
            <ClientReviews reviews={clientReviews} onBookClick={() => scrollToSection('booking-section')} />

            {/* Indian-Style Customer Booking Form */}
            <BookingForm
              formConfig={formConfig}
              onSubmitBooking={handleBookingSubmit}
              preselectedPackageName={selectedPackageName}
              onOpenTrackerModal={handleOpenTrackerModal}
            />

            {/* Footer */}
            <Footer socials={socials} />
          </div>
        )}

        {activeTab === 'team' && (
          <TeamPortal
            authenticatedMember={authenticatedTeamMember}
            assignedSlots={loggedInTeamSlots}
            onLogoutTeam={() => {
              setAuthenticatedTeamMember(null);
              setActiveTab('client');
            }}
            onUpdateSlotStatus={handleUpdateSlotStatus}
            onOpenAuthModal={() => setShowAuthModal(true)}
          />
        )}

        {activeTab === 'admin' && (
          <AdminDashboard
            formConfig={formConfig}
            onUpdateFormConfig={handleUpdateFormConfig}
            reels={reels}
            onAddReel={handleAddReel}
            onDeleteReel={handleDeleteReel}
            onTogglePinReel={handleTogglePinReel}
            packages={packages}
            onAddPackage={handleAddPackage}
            onDeletePackage={handleDeletePackage}
            bookings={bookings}
            onAssignBooking={handleAssignBooking}
            onDeleteBooking={handleDeleteBooking}
            slots={slots}
            onUpdateSlotStatus={handleUpdateSlotStatus}
            onDeleteSlot={handleDeleteSlot}
            teamMembers={teamMembers}
            onAddTeamMember={handleAddTeamMember}
            onUpdateTeamMember={handleUpdateTeamMember}
            onDeleteTeamMember={handleDeleteTeamMember}
            socials={socials}
            onUpdateSocials={handleUpdateSocials}
            whyChoosePillars={whyChoosePillars}
            onAddWhyChoosePillar={handleAddWhyChoosePillar}
            onDeleteWhyChoosePillar={handleDeleteWhyChoosePillar}
            clientReviews={clientReviews}
            onAddReview={handleAddReview}
            onUpdateReview={handleUpdateReview}
            onDeleteReview={handleDeleteReview}
            onLogoutAdmin={() => {
              firebaseSignOut().catch(() => {});
              setIsAdminAuthenticated(false);
              setActiveTab('client');
            }}
          />
        )}
      </main>

      {/* Booking Tracker Modal */}
      {showTrackerModal && (
        <BookingTrackerModal
          bookings={bookings}
          slots={slots}
          socials={socials}
          initialQuery={trackerInitialQuery}
          onClose={() => setShowTrackerModal(false)}
        />
      )}

      {/* Floating WhatsApp Action Button */}
      <WhatsAppFloatingButton socials={socials} />

    </div>
  );
}

export default App;
