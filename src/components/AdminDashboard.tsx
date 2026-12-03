import React, { useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Trash2,
  Edit3,
  Music,
  Upload,
  CheckCircle2,
  Sliders,
  Calendar,
  DollarSign,
  Send,
  UserCheck,
  Play,
  Pause,
  Users,
  Share2,
  Phone,
  Mail,
  MapPin,
  Instagram,
  Facebook,
  MessageCircle,
  Smartphone,
  Key,
  Image,
  Film,
  Clock,
  CalendarCheck,
  Search,
  Filter,
  Type,
  Palette,
  Pin,
  Star,
  Quote,
  Eye,
  EyeOff,
  Cloud,
  HardDrive,
  FolderOpen,
  LogOut,
  AlertTriangle,
  RefreshCw,
  X,
  FileSpreadsheet,
  ExternalLink
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { Booking, ClientReview, FormConfig, FormField, Package, Reel, SlotAssignment, TeamMember, SocialLinks, WhyChoosePillar } from '../types';
import { IClicksLogo } from './IClicksLogo';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  initDriveAuth,
  googleDriveSignIn,
  driveLogout,
  getDriveAccessToken,
  uploadMediaToGoogleDrive,
  listAppDriveVideos,
  deleteDriveFile,
  extractGoogleDriveFileId,
  getGoogleDriveProxyThumbUrl,
  getGoogleDriveThumbnailUrl,
  getGoogleDriveStreamUrl,
  getGoogleDriveShareUrl,
  ensureDriveFilePublic,
  DriveVideoItem,
} from '../lib/googleDrive';
import {
  syncAllDataToGoogleSheets,
  extractSpreadsheetId,
  SheetsSyncResult,
} from '../lib/googleSheets';
import {
  auth,
  firebaseGoogleSignIn,
  subscribeToFirebaseAuth,
  uploadReelMediaToFirebaseStorage,
  deleteReelFromFirebaseStorage,
} from '../lib/firebase';
import {
  getSupabaseStorageStatus,
  uploadReelMediaToSupabase,
  listSupabaseReelVideos,
  deleteReelFromSupabase,
  SupabaseStorageStatus,
  SupabaseVideoItem,
} from '../lib/supabaseStorage';

interface AdminDashboardProps {
  formConfig: FormConfig;
  onUpdateFormConfig: (newConfig: FormConfig) => Promise<boolean>;
  reels: Reel[];
  onAddReel: (reelData: Partial<Reel>) => Promise<boolean>;
  onDeleteReel: (id: string) => Promise<boolean>;
  onTogglePinReel?: (id: string) => Promise<boolean>;
  packages: Package[];
  onAddPackage: (pkgData: Partial<Package>) => Promise<boolean>;
  onDeletePackage: (id: string) => Promise<boolean>;
  bookings: Booking[];
  onAssignBooking: (data: { bookingId: string; teamMemberId: string; slotTime: string; equipment: string; notes?: string }) => Promise<boolean>;
  onDeleteBooking?: (id: string) => Promise<boolean>;
  slots?: SlotAssignment[];
  onUpdateSlotStatus?: (slotId: string, newStatus: SlotAssignment['status']) => void;
  onDeleteSlot?: (slotId: string) => Promise<boolean>;
  teamMembers: TeamMember[];
  onAddTeamMember: (member: Partial<TeamMember>) => Promise<boolean>;
  onUpdateTeamMember?: (member: TeamMember) => Promise<boolean>;
  onDeleteTeamMember: (id: string) => Promise<boolean>;
  socials: SocialLinks;
  onUpdateSocials: (socials: SocialLinks) => Promise<boolean>;
  whyChoosePillars?: WhyChoosePillar[];
  onAddWhyChoosePillar?: (pillar: Partial<WhyChoosePillar>) => Promise<boolean>;
  onDeleteWhyChoosePillar?: (id: string) => Promise<boolean>;
  clientReviews?: ClientReview[];
  onAddReview?: (review: Partial<ClientReview>) => Promise<boolean>;
  onUpdateReview?: (review: ClientReview) => Promise<boolean>;
  onDeleteReview?: (id: string) => Promise<boolean>;
  onLogoutAdmin: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  formConfig,
  onUpdateFormConfig,
  reels,
  onAddReel,
  onDeleteReel,
  onTogglePinReel,
  packages,
  onAddPackage,
  onDeletePackage,
  bookings,
  onAssignBooking,
  onDeleteBooking,
  slots = [],
  onUpdateSlotStatus,
  onDeleteSlot,
  teamMembers,
  onAddTeamMember,
  onUpdateTeamMember,
  onDeleteTeamMember,
  socials,
  onUpdateSocials,
  whyChoosePillars = [],
  onAddWhyChoosePillar,
  onDeleteWhyChoosePillar,
  clientReviews = [],
  onAddReview,
  onUpdateReview,
  onDeleteReview,
  onLogoutAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'team-mgmt' | 'form-studio' | 'reels' | 'packages' | 'why-us' | 'reviews' | 'bookings' | 'assigned-slots' | 'socials'>('overview');

  // ASSIGNED SLOTS SEARCH & FILTER STATE
  const [slotStatusFilter, setSlotStatusFilter] = useState<string>('ALL');
  const [slotSearchQuery, setSlotSearchQuery] = useState<string>('');

  // WHY CHOOSE US EDIT STATE
  const [pillarTitle, setPillarTitle] = useState('');
  const [pillarTagline, setPillarTagline] = useState('');
  const [pillarDescription, setPillarDescription] = useState('');
  const [pillarImage, setPillarImage] = useState('');
  const [pillarBadgeText, setPillarBadgeText] = useState('iCLICKS Verified Quality');
  const [pillarIconType, setPillarIconType] = useState<'film' | 'wand' | 'compass' | 'sparkles' | 'camera' | 'iphone' | 'award'>('film');
  const [addingPillar, setAddingPillar] = useState(false);
  const [pillarMsg, setPillarMsg] = useState('');

  const handleCreatePillar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pillarTitle || !pillarDescription) return;
    setAddingPillar(true);
    setPillarMsg('');

    if (onAddWhyChoosePillar) {
      const success = await onAddWhyChoosePillar({
        title: pillarTitle,
        tagline: pillarTagline || 'EXCELLENCE & ARTISTRY',
        description: pillarDescription,
        image: pillarImage || '',
        badgeText: pillarBadgeText,
        iconType: pillarIconType,
      });

      if (success) {
        setPillarTitle('');
        setPillarTagline('');
        setPillarDescription('');
        setPillarImage('');
        setPillarMsg('Why Choose ICLICKS feature pillar successfully added and synced live!');
      }
    }
    setAddingPillar(false);
  };

  // CLIENT REVIEWS MANAGEMENT STATE
  const [reviewClientName, setReviewClientName] = useState('');
  const [reviewEventType, setReviewEventType] = useState('Cinematic Wedding');
  const [reviewCity, setReviewCity] = useState('Mumbai');
  const [reviewEventDate, setReviewEventDate] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewQuote, setReviewQuote] = useState('');
  const [reviewService, setReviewService] = useState('');
  const [reviewPublished, setReviewPublished] = useState(true);
  const [reviewFeatured, setReviewFeatured] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErrorMsg, setReviewErrorMsg] = useState('');
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');
  const [reviewFilterStatus, setReviewFilterStatus] = useState<'ALL' | 'PUBLISHED' | 'HIDDEN'>('ALL');

  const resetReviewForm = () => {
    setReviewClientName('');
    setReviewEventType('Cinematic Wedding');
    setReviewCity('Mumbai');
    setReviewEventDate('');
    setReviewRating(5);
    setReviewQuote('');
    setReviewService('');
    setReviewPublished(true);
    setReviewFeatured(false);
    setEditingReviewId(null);
  };

  const handleStartEditReview = (review: ClientReview) => {
    setEditingReviewId(review.id);
    setReviewClientName(review.clientName);
    setReviewEventType(review.eventType);
    setReviewCity(review.city);
    setReviewEventDate(review.eventDate || '');
    setReviewRating(review.rating || 5);
    setReviewQuote(review.quote);
    setReviewService(review.packageOrService || '');
    setReviewPublished(review.isPublished !== false);
    setReviewFeatured(Boolean(review.featured));
    setReviewMsg('');
    setReviewErrorMsg('');
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg('');
    setReviewErrorMsg('');

    const trimmedName = reviewClientName.trim();
    const trimmedQuote = reviewQuote.trim();
    if (!trimmedName || trimmedQuote.length < 5) {
      setReviewErrorMsg('Please enter the client name and a testimonial quote of at least 5 characters.');
      return;
    }

    setSavingReview(true);
    let ok = false;

    if (editingReviewId && onUpdateReview) {
      const existing = clientReviews.find((r) => r.id === editingReviewId);
      if (existing) {
        ok = await onUpdateReview({
          ...existing,
          clientName: trimmedName,
          eventType: reviewEventType.trim() || 'Cinematic Wedding',
          city: reviewCity.trim() || 'Mumbai',
          eventDate: reviewEventDate.trim() || undefined,
          rating: reviewRating,
          quote: trimmedQuote,
          packageOrService: reviewService.trim() || undefined,
          isPublished: reviewPublished,
          featured: reviewFeatured,
        });
        if (ok) {
          setReviewMsg('Client review updated and synced to Firestore.');
          resetReviewForm();
        }
      }
    } else if (onAddReview) {
      ok = await onAddReview({
        clientName: trimmedName,
        eventType: reviewEventType.trim() || 'Cinematic Wedding',
        city: reviewCity.trim() || 'Mumbai',
        eventDate: reviewEventDate.trim() || undefined,
        rating: reviewRating,
        quote: trimmedQuote,
        packageOrService: reviewService.trim() || undefined,
        isPublished: reviewPublished,
        featured: reviewFeatured,
      });
      if (ok) {
        setReviewMsg('Client review published to Firestore.');
        resetReviewForm();
      }
    }

    if (!ok) {
      setReviewErrorMsg('Unable to save review to Firestore. Check permissions or input length.');
    }
    setSavingReview(false);
  };

  // FORM STUDIO STATE
  const [localFormConfig, setLocalFormConfig] = useState<FormConfig>({ ...formConfig });
  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [newCustomKey, setNewCustomKey] = useState('');
  const [newCustomType, setNewCustomType] = useState<'text' | 'number' | 'select'>('text');
  const [publishingConfig, setPublishingConfig] = useState(false);
  const [formConfigSuccessMsg, setFormConfigSuccessMsg] = useState('');

  // REEL UPLOAD STATE (SUPABASE STORAGE + FIREBASE + GOOGLE DRIVE + EXTERNAL LINKS)
  const [reelTitle, setReelTitle] = useState('');
  const [reelCategory, setReelCategory] = useState('Cinematic Wedding');
  const [reelAudioUrl, setReelAudioUrl] = useState('');
  const [reelVideoUrl, setReelVideoUrl] = useState('');
  const [reelDriveFileId, setReelDriveFileId] = useState('');
  const [reelStoragePath, setReelStoragePath] = useState('');
  const [reelStorageProvider, setReelStorageProvider] = useState<'supabase' | 'firebase' | 'google-drive' | 'server' | 'external' | undefined>(undefined);
  const [reelDuration, setReelDuration] = useState('0:30');
  const [reelTags, setReelTags] = useState('Wedding Film, Cinema, Shot on iPhone');
  const [reelIsPinned, setReelIsPinned] = useState(false);
  const [uploadingReel, setUploadingReel] = useState(false);
  const [uploadingVideoFile, setUploadingVideoFile] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [uploadTargetLabel, setUploadTargetLabel] = useState('Supabase Storage');
  const [uploadingAudioFile, setUploadingAudioFile] = useState(false);
  const [audioFileName, setAudioFileName] = useState('');
  const [videoFileName, setVideoFileName] = useState('');
  const [reelSuccessMsg, setReelSuccessMsg] = useState('');
  const [reelErrorMsg, setReelErrorMsg] = useState('');
  const [autoPublishAfterUpload, setAutoPublishAfterUpload] = useState(true);
  const [syncingDriveReels, setSyncingDriveReels] = useState(false);

  // SUPABASE STORAGE STATE & PICKER
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStorageStatus | null>(null);
  const [checkingSupabase, setCheckingSupabase] = useState(false);
  const [showSupabasePicker, setShowSupabasePicker] = useState(false);
  const [supabaseVideos, setSupabaseVideos] = useState<SupabaseVideoItem[]>([]);
  const [loadingSupabaseVideos, setLoadingSupabaseVideos] = useState(false);
  const [syncingSupabaseReels, setSyncingSupabaseReels] = useState(false);

  // FIREBASE & GOOGLE DRIVE AUTH + PICKER STATE
  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [driveUser, setDriveUser] = useState<User | null>(() => auth.currentUser);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(() => getDriveAccessToken());
  const [needsDriveAuth, setNeedsDriveAuth] = useState<boolean>(() => !getDriveAccessToken());
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [showDrivePicker, setShowDrivePicker] = useState(false);
  const [driveVideos, setDriveVideos] = useState<DriveVideoItem[]>([]);
  const [loadingDriveVideos, setLoadingDriveVideos] = useState(false);

  const publishedSupabaseSet = React.useMemo(() => {
    const refs = new Set<string>();
    reels.forEach((r) => {
      if (r.storagePath) refs.add(r.storagePath.trim());
      if (r.videoUrl) refs.add(r.videoUrl.trim());
    });
    return refs;
  }, [reels]);

  const unpublishedSupabaseVideos = React.useMemo(
    () =>
      supabaseVideos.filter(
        (v) => !publishedSupabaseSet.has(v.path) && !publishedSupabaseSet.has(v.publicUrl)
      ),
    [supabaseVideos, publishedSupabaseSet]
  );

  const publishedDriveIds = React.useMemo(() => {
    const ids = new Set<string>();
    reels.forEach((r) => {
      if (r.driveFileId) ids.add(r.driveFileId.trim());
      const parsed = extractGoogleDriveFileId(r.videoUrl);
      if (parsed) ids.add(parsed);
    });
    return ids;
  }, [reels]);

  const unpublishedDriveVideos = React.useMemo(
    () => driveVideos.filter((v) => !publishedDriveIds.has(v.id)),
    [driveVideos, publishedDriveIds]
  );

  // MANDATORY CONFIRMATION DIALOG FOR DELETING REELS / CLOUD STORAGE FILES
  const [reelPendingDelete, setReelPendingDelete] = useState<Reel | null>(null);
  const [deletingReelAction, setDeletingReelAction] = useState(false);

  const refreshSupabaseStatus = React.useCallback(async () => {
    setCheckingSupabase(true);
    try {
      const status = await getSupabaseStorageStatus();
      setSupabaseStatus(status);
      if (status.configured && status.ready) {
        try {
          const files = await listSupabaseReelVideos();
          setSupabaseVideos(files);
        } catch {
          // Non-blocking background list fetch
        }
      }
    } finally {
      setCheckingSupabase(false);
    }
  }, []);

  const fetchDriveVideosSilently = React.useCallback(async (token: string) => {
    try {
      const files = await listAppDriveVideos(token);
      setDriveVideos(files);
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_AUTH_EXPIRED') {
        setDriveAccessToken(null);
        setNeedsDriveAuth(true);
      }
    }
  }, []);

  React.useEffect(() => {
    const unsubFirebase = subscribeToFirebaseAuth((user) => {
      setFirebaseUser(user);
      if (user) {
        setDriveUser(user);
      }
    });
    const unsubscribe = initDriveAuth(
      (user, token) => {
        setFirebaseUser(user);
        setDriveUser(user);
        setDriveAccessToken(token);
        setNeedsDriveAuth(false);
        fetchDriveVideosSilently(token);
      },
      () => {
        setDriveAccessToken(null);
        setNeedsDriveAuth(true);
      }
    );
    return () => {
      unsubFirebase();
      unsubscribe();
    };
  }, [fetchDriveVideosSilently]);

  React.useEffect(() => {
    if (activeTab === 'reels') {
      if (!supabaseStatus && !checkingSupabase) {
        refreshSupabaseStatus();
      }
      const token = driveAccessToken || getDriveAccessToken();
      if (token && driveVideos.length === 0 && !loadingDriveVideos) {
        fetchDriveVideosSilently(token);
      }
    }
  }, [
    activeTab,
    supabaseStatus,
    checkingSupabase,
    refreshSupabaseStatus,
    driveAccessToken,
    driveVideos.length,
    loadingDriveVideos,
    fetchDriveVideosSilently,
  ]);

  const handleConnectGoogleDrive = async () => {
    setIsConnectingDrive(true);
    setReelErrorMsg('');
    try {
      const result = await firebaseGoogleSignIn({ requestWorkspaceScopes: true });
      setFirebaseUser(result.user);
      setDriveUser(result.user);
      if (result.accessToken) {
        setDriveAccessToken(result.accessToken);
        setNeedsDriveAuth(false);
        fetchDriveVideosSilently(result.accessToken);
      } else {
        const fallbackDrive = await googleDriveSignIn();
        setFirebaseUser(fallbackDrive.user);
        setDriveUser(fallbackDrive.user);
        setDriveAccessToken(fallbackDrive.accessToken);
        setNeedsDriveAuth(false);
        fetchDriveVideosSilently(fallbackDrive.accessToken);
      }
      setReelSuccessMsg(
        `Signed in via Firebase Google Auth (${result.user.email || result.user.displayName || 'Studio Account'}).`
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : '';
      if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setReelErrorMsg(
          `Google Sign-In is blocked on "${host}" because it is not listed in Firebase Authorized Domains. Add "${host}" under Firebase Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setReelErrorMsg(
          'Browser blocked the Google Sign-In popup. Allow popups for this site and retry.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setReelErrorMsg('Google Sign-In was closed before finishing. Click Sign in with Google to retry.');
      } else {
        setReelErrorMsg(msg || 'Unable to complete Google Sign-In. Please try again.');
      }
    } finally {
      setIsConnectingDrive(false);
    }
  };

  const handleDisconnectGoogleDrive = async () => {
    await driveLogout();
    setFirebaseUser(null);
    setDriveUser(null);
    setDriveAccessToken(null);
    setNeedsDriveAuth(true);
    setShowDrivePicker(false);
    setDriveVideos([]);
  };

  const handleLoadDriveVideos = async () => {
    const token = driveAccessToken || getDriveAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      setReelErrorMsg('Please sign in with Google first to browse your Google Drive reel videos.');
      return;
    }
    setLoadingDriveVideos(true);
    setReelErrorMsg('');
    try {
      const files = await listAppDriveVideos(token);
      setDriveVideos(files);
      setShowDrivePicker(true);
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_AUTH_EXPIRED') {
        setDriveAccessToken(null);
        setNeedsDriveAuth(true);
        setReelErrorMsg('Your Google Drive session expired. Please sign in with Google again.');
      } else {
        setReelErrorMsg(err instanceof Error ? err.message : 'Failed to load videos from Google Drive.');
      }
    } finally {
      setLoadingDriveVideos(false);
    }
  };

  const formatTitleFromFilename = (filename: string): string =>
    filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Cinematic Video Reel';

  const probeVideoDuration = (file: File): Promise<string> =>
    new Promise((resolve) => {
      try {
        const tempObjUrl = URL.createObjectURL(file);
        const probe = document.createElement('video');
        probe.preload = 'metadata';
        const timer = window.setTimeout(() => {
          URL.revokeObjectURL(tempObjUrl);
          resolve('0:30');
        }, 1500);
        probe.onloadedmetadata = () => {
          window.clearTimeout(timer);
          let formatted = '0:30';
          if (Number.isFinite(probe.duration) && probe.duration > 0) {
            const mins = Math.floor(probe.duration / 60);
            const secs = Math.floor(probe.duration % 60);
            formatted = `${mins}:${secs.toString().padStart(2, '0')}`;
          }
          URL.revokeObjectURL(tempObjUrl);
          resolve(formatted);
        };
        probe.onerror = () => {
          window.clearTimeout(timer);
          URL.revokeObjectURL(tempObjUrl);
          resolve('0:30');
        };
        probe.src = tempObjUrl;
      } catch {
        resolve('0:30');
      }
    });

  const handleSelectDriveVideo = async (item: DriveVideoItem) => {
    setReelVideoUrl(item.shareUrl);
    setReelDriveFileId(item.id);
    setReelStorageProvider('google-drive');
    setVideoFileName(item.name);
    if (!reelTitle.trim()) {
      setReelTitle(formatTitleFromFilename(item.name));
    }
    setShowDrivePicker(false);
    setReelErrorMsg('');
    const token = driveAccessToken || getDriveAccessToken();
    if (token) {
      try {
        await ensureDriveFilePublic(item.id, token);
      } catch {
        // Non-blocking; if expired, upload/publish flow handles re-auth
      }
    }
  };

  const handlePublishSingleDriveVideo = async (item: DriveVideoItem) => {
    if (syncingDriveReels) return;
    setSyncingDriveReels(true);
    setReelErrorMsg('');
    setReelSuccessMsg('');
    const token = driveAccessToken || getDriveAccessToken();
    if (token) {
      try {
        await ensureDriveFilePublic(item.id, token);
      } catch {
        // Non-blocking
      }
    }
    const ok = await onAddReel({
      title: formatTitleFromFilename(item.name),
      category: reelCategory.trim() || 'Cinematic Wedding',
      coverImage: '',
      audioUrl: '',
      videoUrl: item.shareUrl,
      driveFileId: item.id,
      storageProvider: 'google-drive',
      tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['Wedding Film', 'Cinema', 'Shot on iPhone'],
      isPinned: false,
      views: '0',
      duration: '0:30',
    });
    if (ok) {
      setReelSuccessMsg(`Published "${formatTitleFromFilename(item.name)}" live to your website!`);
    } else {
      setReelErrorMsg('Failed to save Drive video to Firestore. Please try again.');
    }
    setSyncingDriveReels(false);
  };

  const handleSyncAllDriveReels = async () => {
    if (unpublishedDriveVideos.length === 0 || syncingDriveReels) return;
    setSyncingDriveReels(true);
    setReelErrorMsg('');
    setReelSuccessMsg('');
    const token = driveAccessToken || getDriveAccessToken();
    let publishedCount = 0;

    for (const item of unpublishedDriveVideos) {
      if (token) {
        try {
          await ensureDriveFilePublic(item.id, token);
        } catch {
          // Non-blocking
        }
      }
      const ok = await onAddReel({
        title: formatTitleFromFilename(item.name),
        category: reelCategory.trim() || 'Cinematic Wedding',
        coverImage: '',
        audioUrl: '',
        videoUrl: item.shareUrl,
        driveFileId: item.id,
        storageProvider: 'google-drive',
        tags: ['Wedding Film', 'Cinema', 'Shot on iPhone'],
        isPinned: false,
        views: '0',
        duration: '0:30',
      });
      if (ok) publishedCount++;
    }

    if (publishedCount > 0) {
      setReelSuccessMsg(
        `Published ${publishedCount} Google Drive video${publishedCount > 1 ? 's' : ''} live to your website!`
      );
    } else {
      setReelErrorMsg('Unable to publish Google Drive videos to Firestore. Please try again.');
    }
    setSyncingDriveReels(false);
  };

  // SUPABASE STORAGE LIBRARY PICKER & SYNC HANDLERS
  const handleLoadSupabaseVideos = async () => {
    setLoadingSupabaseVideos(true);
    setReelErrorMsg('');
    try {
      const files = await listSupabaseReelVideos();
      setSupabaseVideos(files);
      setShowSupabasePicker(true);
    } catch (err) {
      setReelErrorMsg(err instanceof Error ? err.message : 'Unable to load Supabase Storage videos.');
    } finally {
      setLoadingSupabaseVideos(false);
    }
  };

  const handleSelectSupabaseVideo = (item: SupabaseVideoItem) => {
    setReelVideoUrl(item.publicUrl);
    setReelDriveFileId('');
    setReelStoragePath(item.path);
    setReelStorageProvider('supabase');
    setVideoFileName(item.name);
    if (!reelTitle.trim()) {
      setReelTitle(formatTitleFromFilename(item.name));
    }
    setShowSupabasePicker(false);
    setReelErrorMsg('');
  };

  const handlePublishSingleSupabaseVideo = async (item: SupabaseVideoItem) => {
    if (syncingSupabaseReels) return;
    setSyncingSupabaseReels(true);
    setReelErrorMsg('');
    setReelSuccessMsg('');
    const ok = await onAddReel({
      title: formatTitleFromFilename(item.name),
      category: reelCategory.trim() || 'Cinematic Wedding',
      coverImage: '',
      audioUrl: '',
      videoUrl: item.publicUrl,
      storagePath: item.path,
      storageProvider: 'supabase',
      uploadedBy: firebaseUser?.email || auth.currentUser?.email || '',
      tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['Wedding Film', 'Cinema', 'Shot on iPhone'],
      isPinned: false,
      views: '0',
      duration: '0:30',
    });
    if (ok) {
      setReelSuccessMsg(`Published "${formatTitleFromFilename(item.name)}" from Supabase live to your website!`);
    } else {
      setReelErrorMsg('Failed to save Supabase video to Firestore. Please try again.');
    }
    setSyncingSupabaseReels(false);
  };

  const handleSyncAllSupabaseReels = async () => {
    if (unpublishedSupabaseVideos.length === 0 || syncingSupabaseReels) return;
    setSyncingSupabaseReels(true);
    setReelErrorMsg('');
    setReelSuccessMsg('');
    let publishedCount = 0;

    for (const item of unpublishedSupabaseVideos) {
      const ok = await onAddReel({
        title: formatTitleFromFilename(item.name),
        category: reelCategory.trim() || 'Cinematic Wedding',
        coverImage: '',
        audioUrl: '',
        videoUrl: item.publicUrl,
        storagePath: item.path,
        storageProvider: 'supabase',
        uploadedBy: firebaseUser?.email || auth.currentUser?.email || '',
        tags: ['Wedding Film', 'Cinema', 'Shot on iPhone'],
        isPinned: false,
        views: '0',
        duration: '0:30',
      });
      if (ok) publishedCount++;
    }

    if (publishedCount > 0) {
      setReelSuccessMsg(
        `Published ${publishedCount} Supabase Storage video${publishedCount > 1 ? 's' : ''} live to your website!`
      );
    } else {
      setReelErrorMsg('Unable to publish Supabase videos to Firestore. Please try again.');
    }
    setSyncingSupabaseReels(false);
  };

  const uploadMediaFileToServer = async (file: File): Promise<string> => {
    const res = await fetch('/api/uploads/reel-media', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      if (res.status === 404) {
        throw new Error(
          'This host serves static files only. Configure Supabase Storage secrets or connect Google Drive.'
        );
      }
      throw new Error(`Upload failed with status ${res.status}`);
    }
    const data = await res.json();
    if (!res.ok || !data?.success || !data?.url) {
      throw new Error(data?.error || 'Upload failed');
    }
    return data.url as string;
  };

  // Audio File Upload Handler (Supabase Storage -> Google Drive -> Firebase Storage -> Server fallback)
  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReelErrorMsg('');
    setAudioFileName(file.name);
    setUploadingAudioFile(true);
    try {
      if (supabaseStatus?.configured) {
        try {
          const sbAudio = await uploadReelMediaToSupabase(file, { folder: 'reel-audio' });
          setReelAudioUrl(sbAudio.publicUrl);
          return;
        } catch {
          // Fall through to Google Drive / Firebase / Server
        }
      }

      const token = driveAccessToken || getDriveAccessToken();
      if (token) {
        const uploaded = await uploadMediaToGoogleDrive(file, token, {
          folderName: 'iCLICKS Reels',
        });
        setReelAudioUrl(uploaded.shareUrl);
      } else {
        try {
          const fbAudio = await uploadReelMediaToFirebaseStorage(file, { folder: 'reel-audio' });
          setReelAudioUrl(fbAudio.downloadUrl);
        } catch {
          const uploadedUrl = await uploadMediaFileToServer(file);
          setReelAudioUrl(uploadedUrl);
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_AUTH_EXPIRED') {
        setDriveAccessToken(null);
        setNeedsDriveAuth(true);
        setReelErrorMsg('Google Drive session expired. Please sign in with Google again.');
      } else {
        setReelErrorMsg(err instanceof Error ? err.message : 'Unable to upload audio file.');
      }
      setAudioFileName('');
      setReelAudioUrl('');
    } finally {
      setUploadingAudioFile(false);
      e.target.value = '';
    }
  };

  // Direct Host Fallback Video Upload Handler (works without cloud storage on Express/Node hosts)
  const handleDirectServerVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReelErrorMsg('');
    setReelSuccessMsg('');

    if (file.size > 145 * 1024 * 1024) {
      setReelErrorMsg('Direct host upload supports files up to 145 MB. Use Supabase Storage or Google Drive for larger files.');
      return;
    }

    setVideoFileName(file.name);
    setUploadTargetLabel('Host Server');
    setUploadingVideoFile(true);
    setVideoUploadProgress(25);

    try {
      const detectedDuration = await probeVideoDuration(file);
      setReelDuration(detectedDuration);

      const uploadedUrl = await uploadMediaFileToServer(file);
      setVideoUploadProgress(100);
      const derivedTitle = reelTitle.trim() || formatTitleFromFilename(file.name);

      if (autoPublishAfterUpload) {
        const published = await onAddReel({
          title: derivedTitle,
          category: reelCategory.trim() || 'Cinematic Showcase',
          coverImage: '',
          audioUrl: reelAudioUrl.trim(),
          videoUrl: uploadedUrl,
          storageProvider: 'server',
          uploadedBy: firebaseUser?.email || auth.currentUser?.email || '',
          tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
          isPinned: reelIsPinned,
          views: '0',
          duration: detectedDuration,
        });

        if (published) {
          setReelSuccessMsg(`Video Reel "${derivedTitle}" uploaded & published live to website!`);
          setReelTitle('');
          setReelAudioUrl('');
          setReelVideoUrl('');
          setReelDriveFileId('');
          setReelStoragePath('');
          setReelStorageProvider(undefined);
          setReelDuration('0:30');
          setAudioFileName('');
          setVideoFileName('');
          setReelIsPinned(false);
          return;
        }
      }

      setReelVideoUrl(uploadedUrl);
      setReelDriveFileId('');
      setReelStoragePath('');
      setReelStorageProvider('server');
      if (!reelTitle.trim()) {
        setReelTitle(derivedTitle);
      }
      setReelSuccessMsg('Video uploaded to server. Click "PUBLISH VIDEO REEL" below to post it live.');
    } catch (err) {
      setVideoFileName('');
      setReelVideoUrl('');
      setReelDriveFileId('');
      setReelStoragePath('');
      setReelStorageProvider(undefined);
      setReelErrorMsg(err instanceof Error ? err.message : 'Unable to upload video to server.');
    } finally {
      setUploadingVideoFile(false);
      setVideoUploadProgress(0);
    }
  };

  // Primary Supabase Storage Video Upload Handler (falls back gracefully to Firebase -> Google Drive -> Host Server if Supabase secrets aren't set yet)
  const handlePrimaryReelVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReelErrorMsg('');
    setReelSuccessMsg('');

    setVideoFileName(file.name);
    setUploadTargetLabel('Supabase Storage');
    setUploadingVideoFile(true);
    setVideoUploadProgress(2);

    const detectedDuration = await probeVideoDuration(file);
    setReelDuration(detectedDuration);
    const derivedTitle = reelTitle.trim() || formatTitleFromFilename(file.name);

    const resetReelComposer = () => {
      setReelTitle('');
      setReelAudioUrl('');
      setReelVideoUrl('');
      setReelDriveFileId('');
      setReelStoragePath('');
      setReelStorageProvider(undefined);
      setReelDuration('0:30');
      setAudioFileName('');
      setVideoFileName('');
      setReelIsPinned(false);
    };

    try {
      // 1. Primary: Supabase Storage
      try {
        const sbUploaded = await uploadReelMediaToSupabase(file, {
          folder: 'reels',
          onProgress: (pct) => setVideoUploadProgress(pct),
        });

        setSupabaseVideos((prev) => [
          {
            name: file.name,
            path: sbUploaded.storagePath,
            size: sbUploaded.sizeBytes,
            createdAt: new Date().toISOString(),
            mimeType: sbUploaded.contentType,
            publicUrl: sbUploaded.publicUrl,
          },
          ...prev,
        ]);

        if (autoPublishAfterUpload) {
          const published = await onAddReel({
            title: derivedTitle,
            category: reelCategory.trim() || 'Cinematic Showcase',
            coverImage: '',
            audioUrl: reelAudioUrl.trim(),
            videoUrl: sbUploaded.publicUrl,
            storagePath: sbUploaded.storagePath,
            uploadedBy: firebaseUser?.email || auth.currentUser?.email || '',
            storageProvider: 'supabase',
            tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
            isPinned: reelIsPinned,
            views: '0',
            duration: detectedDuration,
          });

          if (published) {
            setReelSuccessMsg(`Video Reel "${derivedTitle}" uploaded to Supabase Storage & published live to website!`);
            resetReelComposer();
            return;
          }
        }

        setReelVideoUrl(sbUploaded.publicUrl);
        setReelDriveFileId('');
        setReelStoragePath(sbUploaded.storagePath);
        setReelStorageProvider('supabase');
        if (!reelTitle.trim()) {
          setReelTitle(derivedTitle);
        }
        setReelSuccessMsg(
          autoPublishAfterUpload
            ? 'Uploaded to Supabase Storage, but Firestore save failed. Click "PUBLISH VIDEO REEL" below to retry.'
            : 'Uploaded to Supabase Storage. Click "PUBLISH VIDEO REEL" below to post it live.'
        );
        return;
      } catch (sbErr) {
        const sbMsg = sbErr instanceof Error ? sbErr.message : '';
        if (!sbMsg.includes('SUPABASE_NOT_CONFIGURED')) {
          throw sbErr;
        }
      }

      // 2. Fallback if Supabase secrets are not set yet: try Firebase Storage
      try {
        setUploadTargetLabel('Firebase Storage');
        setVideoUploadProgress(4);
        const fbUploaded = await uploadReelMediaToFirebaseStorage(file, {
          folder: 'reels',
          onProgress: (pct) => setVideoUploadProgress(pct),
        });

        if (autoPublishAfterUpload) {
          const published = await onAddReel({
            title: derivedTitle,
            category: reelCategory.trim() || 'Cinematic Showcase',
            coverImage: '',
            audioUrl: reelAudioUrl.trim(),
            videoUrl: fbUploaded.downloadUrl,
            storagePath: fbUploaded.storagePath,
            uploadedBy: fbUploaded.uploadedBy || firebaseUser?.email || auth.currentUser?.email || '',
            storageProvider: 'firebase',
            tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
            isPinned: reelIsPinned,
            views: '0',
            duration: detectedDuration,
          });
          if (published) {
            setReelSuccessMsg(`Video Reel "${derivedTitle}" uploaded to Firebase Storage & published live to website!`);
            resetReelComposer();
            return;
          }
        }

        setReelVideoUrl(fbUploaded.downloadUrl);
        setReelDriveFileId('');
        setReelStoragePath(fbUploaded.storagePath);
        setReelStorageProvider('firebase');
        if (!reelTitle.trim()) setReelTitle(derivedTitle);
        setReelSuccessMsg('Uploaded to Firebase Storage. Click "PUBLISH VIDEO REEL" below to post live.');
        return;
      } catch (fbErr) {
        const fbMsg = fbErr instanceof Error ? fbErr.message : '';
        if (!fbMsg.includes('FIREBASE_STORAGE_UNAVAILABLE')) {
          throw fbErr;
        }
      }

      // 3. Fallback: Google Drive if signed in
      const token = driveAccessToken || getDriveAccessToken();
      if (token) {
        try {
          setUploadTargetLabel('Google Drive');
          setVideoUploadProgress(5);
          const driveUploaded = await uploadMediaToGoogleDrive(file, token, {
            folderName: 'iCLICKS Reels',
            onProgress: (pct) => setVideoUploadProgress(pct),
          });

          setDriveVideos((prev) =>
            prev.some((v) => v.id === driveUploaded.fileId)
              ? prev
              : [
                  {
                    id: driveUploaded.fileId,
                    name: driveUploaded.name,
                    mimeType: driveUploaded.mimeType,
                    size: driveUploaded.sizeBytes ? String(driveUploaded.sizeBytes) : undefined,
                    createdTime: new Date().toISOString(),
                    shareUrl: driveUploaded.shareUrl,
                    embedUrl: driveUploaded.embedUrl,
                    streamUrl: driveUploaded.streamUrl,
                    thumbnailUrl: driveUploaded.thumbnailUrl,
                  },
                  ...prev,
                ]
          );

          if (autoPublishAfterUpload) {
            const published = await onAddReel({
              title: derivedTitle,
              category: reelCategory.trim() || 'Cinematic Showcase',
              coverImage: '',
              audioUrl: reelAudioUrl.trim(),
              videoUrl: driveUploaded.shareUrl,
              driveFileId: driveUploaded.fileId,
              uploadedBy: firebaseUser?.email || auth.currentUser?.email || '',
              storageProvider: 'google-drive',
              tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
              isPinned: reelIsPinned,
              views: '0',
              duration: detectedDuration,
            });
            if (published) {
              setReelSuccessMsg(
                `Video Reel "${derivedTitle}" uploaded via Google Drive & published live! (Add SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in Secrets to store directly in Supabase.)`
              );
              resetReelComposer();
              return;
            }
          }

          setReelVideoUrl(driveUploaded.shareUrl);
          setReelDriveFileId(driveUploaded.fileId);
          setReelStoragePath('');
          setReelStorageProvider('google-drive');
          if (!reelTitle.trim()) setReelTitle(derivedTitle);
          setReelSuccessMsg('Uploaded via Google Drive. Click "PUBLISH VIDEO REEL" below to post live.');
          return;
        } catch (driveErr) {
          if (driveErr instanceof Error && driveErr.message === 'DRIVE_AUTH_EXPIRED') {
            setDriveAccessToken(null);
            setNeedsDriveAuth(true);
          }
        }
      }

      // 4. Final fallback: Direct Host Server
      try {
        setUploadTargetLabel('Host Server');
        setVideoUploadProgress(40);
        const serverUrl = await uploadMediaFileToServer(file);
        setVideoUploadProgress(100);
        if (autoPublishAfterUpload) {
          const published = await onAddReel({
            title: derivedTitle,
            category: reelCategory.trim() || 'Cinematic Showcase',
            coverImage: '',
            audioUrl: reelAudioUrl.trim(),
            videoUrl: serverUrl,
            uploadedBy: firebaseUser?.email || auth.currentUser?.email || '',
            storageProvider: 'server',
            tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
            isPinned: reelIsPinned,
            views: '0',
            duration: detectedDuration,
          });
          if (published) {
            setReelSuccessMsg(
              `Video Reel "${derivedTitle}" uploaded & published live! (Add SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in Secrets for permanent Supabase CDN storage.)`
            );
            resetReelComposer();
            return;
          }
        }
        setReelVideoUrl(serverUrl);
        setReelDriveFileId('');
        setReelStoragePath('');
        setReelStorageProvider('server');
        if (!reelTitle.trim()) setReelTitle(derivedTitle);
        setReelSuccessMsg('Uploaded to host server. Click "PUBLISH VIDEO REEL" below to post live.');
      } catch {
        setVideoFileName('');
        setReelErrorMsg(
          'Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in AI Studio Secrets for Supabase Storage, or click "Sign in with Google" to upload via Google Drive.'
        );
      }
    } catch (err) {
      setVideoFileName('');
      setReelVideoUrl('');
      setReelDriveFileId('');
      setReelStoragePath('');
      setReelStorageProvider(undefined);
      setReelErrorMsg(err instanceof Error ? err.message : 'Unable to upload video reel.');
    } finally {
      setUploadingVideoFile(false);
      setVideoUploadProgress(0);
    }
  };

  // Direct Video File Upload Handler -> Google Drive (auto-publishes to Firestore by default)
  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReelErrorMsg('');
    setReelSuccessMsg('');

    const token = driveAccessToken || getDriveAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      setReelErrorMsg('Please sign in with Google first to upload to Google Drive, or use Supabase Storage Upload.');
      return;
    }

    setVideoFileName(file.name);
    setUploadTargetLabel('Google Drive');
    setUploadingVideoFile(true);
    setVideoUploadProgress(1);

    const detectedDuration = await probeVideoDuration(file);
    setReelDuration(detectedDuration);

    try {
      const uploaded = await uploadMediaToGoogleDrive(file, token, {
        folderName: 'iCLICKS Reels',
        onProgress: (pct) => setVideoUploadProgress(pct),
      });

      const derivedTitle = reelTitle.trim() || formatTitleFromFilename(file.name);
      setDriveVideos((prev) => {
        if (prev.some((v) => v.id === uploaded.fileId)) return prev;
        return [
          {
            id: uploaded.fileId,
            name: uploaded.name,
            mimeType: uploaded.mimeType,
            size: uploaded.sizeBytes ? String(uploaded.sizeBytes) : undefined,
            createdTime: new Date().toISOString(),
            shareUrl: uploaded.shareUrl,
            embedUrl: uploaded.embedUrl,
            streamUrl: uploaded.streamUrl,
            thumbnailUrl: uploaded.thumbnailUrl,
          },
          ...prev,
        ];
      });

      if (autoPublishAfterUpload) {
        const published = await onAddReel({
          title: derivedTitle,
          category: reelCategory.trim() || 'Cinematic Showcase',
          coverImage: '',
          audioUrl: reelAudioUrl.trim(),
          videoUrl: uploaded.shareUrl,
          driveFileId: uploaded.fileId,
          uploadedBy: firebaseUser?.email || auth.currentUser?.email || '',
          storageProvider: 'google-drive',
          tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
          isPinned: reelIsPinned,
          views: '0',
          duration: detectedDuration,
        });

        if (published) {
          setReelSuccessMsg(`Video Reel "${derivedTitle}" uploaded to Google Drive & published live to website!`);
          setReelTitle('');
          setReelAudioUrl('');
          setReelVideoUrl('');
          setReelDriveFileId('');
          setReelStoragePath('');
          setReelStorageProvider(undefined);
          setReelDuration('0:30');
          setAudioFileName('');
          setVideoFileName('');
          setReelIsPinned(false);
          if (!uploaded.isPublicShared) {
            setReelErrorMsg(
              'Published to website, but public viewer permission could not be enabled automatically. Set file sharing to "Anyone with the link" in Google Drive so visitors can play it.'
            );
          }
          return;
        }
      }

      setReelVideoUrl(uploaded.shareUrl);
      setReelDriveFileId(uploaded.fileId);
      setReelStoragePath('');
      setReelStorageProvider('google-drive');
      if (!reelTitle.trim()) {
        setReelTitle(derivedTitle);
      }
      if (!uploaded.isPublicShared) {
        setReelErrorMsg(
          'Video uploaded to Google Drive, but public viewer permission could not be enabled automatically. Set file sharing to "Anyone with the link" in Drive so visitors can play it.'
        );
      } else if (autoPublishAfterUpload) {
        setReelErrorMsg('Video uploaded to Google Drive, but saving to Firestore failed. Click "PUBLISH VIDEO REEL" below to retry.');
      }
    } catch (err) {
      setVideoFileName('');
      setReelVideoUrl('');
      setReelDriveFileId('');
      setReelStoragePath('');
      setReelStorageProvider(undefined);
      if (err instanceof Error && err.message === 'DRIVE_AUTH_EXPIRED') {
        setDriveAccessToken(null);
        setNeedsDriveAuth(true);
        setReelErrorMsg('Google Drive session expired. Please sign in with Google again and retry.');
      } else {
        setReelErrorMsg(err instanceof Error ? err.message : 'Unable to upload video to Google Drive.');
      }
    } finally {
      setUploadingVideoFile(false);
      setVideoUploadProgress(0);
    }
  };

  const handleConfirmDeleteReel = async (deleteRemoteFileToo: boolean) => {
    if (!reelPendingDelete) return;
    setDeletingReelAction(true);
    setReelErrorMsg('');
    const driveId = reelPendingDelete.driveFileId || extractGoogleDriveFileId(reelPendingDelete.videoUrl);
    const remoteStoragePath = reelPendingDelete.storagePath;
    const isSupabaseReel =
      reelPendingDelete.storageProvider === 'supabase' ||
      Boolean(reelPendingDelete.videoUrl?.includes('.supabase.co/storage/'));

    try {
      if (deleteRemoteFileToo && remoteStoragePath) {
        if (isSupabaseReel) {
          await deleteReelFromSupabase(remoteStoragePath);
          setSupabaseVideos((prev) => prev.filter((v) => v.path !== remoteStoragePath));
        } else {
          await deleteReelFromFirebaseStorage(remoteStoragePath);
        }
      }

      if (deleteRemoteFileToo && driveId) {
        const token = driveAccessToken || getDriveAccessToken();
        if (!token) {
          setNeedsDriveAuth(true);
          setReelErrorMsg('Please sign in with Google before deleting a file from Google Drive.');
          setDeletingReelAction(false);
          return;
        }
        await deleteDriveFile(driveId, token);
      }

      const ok = await onDeleteReel(reelPendingDelete.id);
      if (ok) {
        setReelSuccessMsg(
          deleteRemoteFileToo && (driveId || remoteStoragePath)
            ? `Reel "${reelPendingDelete.title}" removed from website and ${
                driveId ? 'Google Drive' : isSupabaseReel ? 'Supabase Storage' : 'Firebase Storage'
              }.`
            : `Reel "${reelPendingDelete.title}" removed from website.`
        );
        setReelPendingDelete(null);
      } else {
        setReelErrorMsg('Failed to remove reel from Firestore.');
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_AUTH_EXPIRED') {
        setDriveAccessToken(null);
        setNeedsDriveAuth(true);
        setReelErrorMsg('Google Drive session expired. Sign in with Google again to delete the Drive file.');
      } else {
        setReelErrorMsg(err instanceof Error ? err.message : 'Could not delete remote media file.');
      }
    } finally {
      setDeletingReelAction(false);
    }
  };

  // PACKAGE STATE
  const [pkgName, setPkgName] = useState('');
  const [pkgCategory, setPkgCategory] = useState<'WEDDING' | 'OUTDOOR' | 'COMMERCIAL' | 'EVENT' | 'ROYAL'>('WEDDING');
  const [pkgPrice, setPkgPrice] = useState('125000');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgFeatures, setPkgFeatures] = useState('2 Photographers + 2 Cinematographers\n4K Drone Aerial Coverage\nEdited Showreel + MP3 Soundtrack');
  const [creatingPkg, setCreatingPkg] = useState(false);

  // BOOKING ASSIGNMENT STATE
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [bookingSearch, setBookingSearch] = useState('');
  const [slotSearch, setSlotSearch] = useState('');
  const [assignTeamMemberId, setAssignTeamMemberId] = useState(teamMembers[0]?.id || 'ICL-TEAM-101');
  const [assignSlotTime, setAssignSlotTime] = useState('09:00 AM - 11:30 AM');
  const [assignEquipment, setAssignEquipment] = useState('iPhone 16 Pro Max 4K ProRes Rig + Gimbal Stabilizer');
  const [assignNotes, setAssignNotes] = useState('Royal entrance coverage required.');
  const [assigningSlot, setAssigningSlot] = useState(false);

  // TEAM MEMBER CREATION & EDITING STATE
  const [newTeamId, setNewTeamId] = useState(`ICL-TEAM-${100 + teamMembers.length + 1}`);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamRole, setNewTeamRole] = useState('Lead Cinematographer');
  const [newTeamAvatar, setNewTeamAvatar] = useState('');
  const [newTeamPhone, setNewTeamPhone] = useState('+91 98765 ');
  const [newTeamEmail, setNewTeamEmail] = useState('');
  const [newTeamPass, setNewTeamPass] = useState('iclicks@123');
  const [newTeamBio, setNewTeamBio] = useState('');
  const [newTeamSpecialties, setNewTeamSpecialties] = useState('Cinematography, Royal Weddings');
  const [newTeamExp, setNewTeamExp] = useState('6');
  const [newTeamShoots, setNewTeamShoots] = useState('140');
  const [newTeamAward, setNewTeamAward] = useState('Gold Wedding Filmmaker');
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [teamSuccessMsg, setTeamSuccessMsg] = useState('');

  // EDIT TEAM MEMBER MODAL STATE
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [editMemberAvatar, setEditMemberAvatar] = useState('');
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberRole, setEditMemberRole] = useState('');
  const [editMemberPhone, setEditMemberPhone] = useState('');
  const [editMemberBio, setEditMemberBio] = useState('');
  const [editMemberAward, setEditMemberAward] = useState('');
  const [savingMemberEdit, setSavingMemberEdit] = useState(false);
  const [uploadingNewAvatar, setUploadingNewAvatar] = useState(false);
  const [uploadingEditAvatar, setUploadingEditAvatar] = useState(false);
  const [avatarErrorMsg, setAvatarErrorMsg] = useState('');

  const compressImageFile = (file: File, maxDim = 480, quality = 0.78): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new window.Image();
        img.onload = () => {
          const encodeAt = (dim: number, q: number): string => {
            let width = img.width;
            let height = img.height;
            if (width > dim || height > dim) {
              if (width > height) {
                height = Math.round((height * dim) / width);
                width = dim;
              } else {
                width = Math.round((width * dim) / height);
                height = dim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, width);
            canvas.height = Math.max(1, height);
            const ctx = canvas.getContext('2d');
            if (!ctx) return (event.target?.result as string) || '';
            ctx.fillStyle = '#070b12';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL('image/jpeg', q);
          };

          let result = encodeAt(maxDim, quality);
          if (result.length > 180000) result = encodeAt(360, 0.65);
          if (result.length > 180000) result = encodeAt(280, 0.52);
          resolve(result);
        };
        img.onerror = () => reject(new Error('Selected file could not be loaded as an image.'));
        img.src = event.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Unable to read image file.'));
      reader.readAsDataURL(file);
    });
  };

  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAvatarErrorMsg('');
    if (!file.type.startsWith('image/')) {
      setAvatarErrorMsg('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setAvatarErrorMsg('Photo file size must be under 10MB.');
      return;
    }

    if (isEdit) setUploadingEditAvatar(true);
    else setUploadingNewAvatar(true);

    try {
      const photoUrl = await compressImageFile(file, 480, 0.78);
      if (!photoUrl) {
        throw new Error('Could not process selected photo.');
      }
      if (isEdit) {
        setEditMemberAvatar(photoUrl);
      } else {
        setNewTeamAvatar(photoUrl);
      }
    } catch (err) {
      setAvatarErrorMsg(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      if (isEdit) setUploadingEditAvatar(false);
      else setUploadingNewAvatar(false);
    }
  };

  // SOCIAL LINKS & CONTACT ADDRESS STATE
  const normalizeAddress = (addr?: string) => {
    const trimmed = (addr || '').trim();
    return !trimmed || /bandra\s*west|mumbai,\s*mh/i.test(trimmed) ? 'Vijayawada' : trimmed;
  };
  const [localSocials, setLocalSocials] = useState<SocialLinks>({
    ...socials,
    address: normalizeAddress(socials?.address),
  });
  const [savingSocials, setSavingSocials] = useState(false);
  const [socialsSuccessMsg, setSocialsSuccessMsg] = useState('');

  // GOOGLE SHEETS BOOKING SYNC STATE
  const [sheetInputId, setSheetInputId] = useState(socials?.googleSheetId || '');
  const [showSheetsConfirmModal, setShowSheetsConfirmModal] = useState(false);
  const [syncingSheets, setSyncingSheets] = useState(false);
  const [sheetsSyncMsg, setSheetsSyncMsg] = useState('');
  const [sheetsErrorMsg, setSheetsErrorMsg] = useState('');
  const [lastSheetsSyncResult, setLastSheetsSyncResult] = useState<SheetsSyncResult | null>(null);

  React.useEffect(() => {
    setLocalSocials({
      ...socials,
      address: normalizeAddress(socials?.address),
    });
    if (socials?.googleSheetId) {
      setSheetInputId(socials.googleSheetId);
    }
  }, [socials]);

  const handleOpenSheetsSyncConfirm = () => {
    setSheetsErrorMsg('');
    setSheetsSyncMsg('');
    const token = driveAccessToken || getDriveAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      setSheetsErrorMsg('Please sign in with Google first to save your booking data to Google Sheets.');
      return;
    }
    setShowSheetsConfirmModal(true);
  };

  const handleConfirmSyncToGoogleSheets = async () => {
    const token = driveAccessToken || getDriveAccessToken();
    if (!token) {
      setShowSheetsConfirmModal(false);
      setNeedsDriveAuth(true);
      setSheetsErrorMsg('Google session expired. Please sign in with Google again.');
      return;
    }

    setSyncingSheets(true);
    setSheetsErrorMsg('');
    setSheetsSyncMsg('');

    try {
      const targetId = extractSpreadsheetId(sheetInputId) || socials?.googleSheetId;
      const result = await syncAllDataToGoogleSheets({
        accessToken: token,
        spreadsheetId: targetId,
        bookings,
        slots,
        packages,
        teamMembers,
        clientReviews,
      });

      setLastSheetsSyncResult(result);
      setSheetInputId(result.spreadsheetId);

      const updatedSocials: SocialLinks = {
        ...localSocials,
        googleSheetId: result.spreadsheetId,
        googleSheetUrl: result.spreadsheetUrl,
        googleSheetLastSyncedAt: result.syncedAt,
      };
      setLocalSocials(updatedSocials);
      await onUpdateSocials(updatedSocials);

      setSheetsSyncMsg(
        `Saved ${result.counts.bookings} bookings, ${result.counts.slots} slots, ${result.counts.packages} packages, and ${result.counts.teamMembers + result.counts.clientReviews} crew & review records to Google Sheets.`
      );
      setShowSheetsConfirmModal(false);
    } catch (err) {
      if (err instanceof Error && err.message === 'SHEETS_AUTH_EXPIRED') {
        setDriveAccessToken(null);
        setNeedsDriveAuth(true);
        setShowSheetsConfirmModal(false);
        setSheetsErrorMsg('Google Workspace session expired. Please sign in with Google again.');
      } else {
        setSheetsErrorMsg(
          err instanceof Error ? err.message : 'Unable to save booking data to Google Sheets.'
        );
      }
    } finally {
      setSyncingSheets(false);
    }
  };

  const [whatsappServerStatus, setWhatsappServerStatus] = useState<{
    automatedEnabled: boolean;
    provider: string;
  } | null>(null);

  const [emailServerStatus, setEmailServerStatus] = useState<{
    automatedEnabled: boolean;
    provider: string;
    recipientEmail: string;
  } | null>(null);

  React.useEffect(() => {
    fetch('/api/whatsapp/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setWhatsappServerStatus(data);
      })
      .catch(() => {});

    fetch('/api/email/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setEmailServerStatus(data);
      })
      .catch(() => {});
  }, []);

  // AUDIO PLAYER PREVIEW IN ADMIN
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  // FONT SWITCHER PRESETS
  const FONT_OPTIONS = [
    {
      id: 'Plus Jakarta Sans',
      name: 'Plus Jakarta Sans',
      category: 'MODERN CLEAN',
      desc: 'Ultra-crisp geometric sans-serif for sleek modern film portfolios.',
      cssFont: "'Plus Jakarta Sans', sans-serif",
    },
    {
      id: 'Playfair Display',
      name: 'Playfair Display',
      category: 'LUXURY EDITORIAL',
      desc: 'High-fashion, classical serif for regal wedding films.',
      cssFont: "'Playfair Display', serif",
    },
    {
      id: 'Cinzel',
      name: 'Cinzel',
      category: 'ROYAL CINEMATIC',
      desc: 'Majestic Roman inscriptions ideal for royal wedding coverage.',
      cssFont: "'Cinzel', serif",
    },
    {
      id: 'Syne',
      name: 'Syne',
      category: 'AVANT-GARDE FASHION',
      desc: 'Bold trendsetting typography for high-end fashion shoot reels.',
      cssFont: "'Syne', sans-serif",
    },
    {
      id: 'Montserrat',
      name: 'Montserrat',
      category: 'BOLD EDITORIAL',
      desc: 'Punchy geometric lettering with high visual impact.',
      cssFont: "'Montserrat', sans-serif",
    },
    {
      id: 'Poppins',
      name: 'Poppins',
      category: 'SLEEK MINIMALIST',
      desc: 'Contemporary geometric aesthetic with smooth rounded edges.',
      cssFont: "'Poppins', sans-serif",
    },
    {
      id: 'Space Grotesk',
      name: 'Space Grotesk',
      category: 'TECH FUTURISTIC',
      desc: 'Precision tech typography for next-gen 4K cinema gear.',
      cssFont: "'Space Grotesk', sans-serif",
    },
    {
      id: 'Outfit',
      name: 'Outfit',
      category: 'HIGH CONTRAST PRO',
      desc: 'Vibrant geometric proportions with premium high-contrast style.',
      cssFont: "'Outfit', sans-serif",
    },
    {
      id: 'Cormorant Garamond',
      name: 'Cormorant Garamond',
      category: 'HERITAGE ROMANCE',
      desc: 'Graceful heritage serif bringing romantic luxury to heritage venues.',
      cssFont: "'Cormorant Garamond', serif",
    },
  ];

  const handleQuickChangeFont = async (fontName: string) => {
    const updatedConfig: FormConfig = {
      ...localFormConfig,
      fontFamily: fontName,
    };
    setLocalFormConfig(updatedConfig);
    setPublishingConfig(true);
    setFormConfigSuccessMsg('');
    const success = await onUpdateFormConfig(updatedConfig);
    if (success) {
      setFormConfigSuccessMsg(`✨ Website font successfully changed live to "${fontName}" across all pages!`);
    }
    setPublishingConfig(false);
  };

  // Save Form Studio
  const handlePublishFormConfig = async () => {
    setPublishingConfig(true);
    setFormConfigSuccessMsg('');
    const success = await onUpdateFormConfig(localFormConfig);
    if (success) {
      setFormConfigSuccessMsg('Form layout published to Firebase! Customer booking form updated auto-synced.');
    }
    setPublishingConfig(false);
  };

  const handleToggleField = (fieldId: string) => {
    setLocalFormConfig((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => (f.id === fieldId ? { ...f, enabled: !f.enabled } : f)),
    }));
  };

  const handleAddCustomField = () => {
    if (!newCustomLabel) return;
    const keyName = newCustomKey || newCustomLabel.toLowerCase().replace(/\s+/g, '_');
    const newField: FormField = {
      id: `cf-${Date.now()}`,
      label: newCustomLabel,
      key: keyName,
      type: newCustomType,
      required: false,
      enabled: true,
    };

    setLocalFormConfig((prev) => ({
      ...prev,
      customFields: [...(prev.customFields || []), newField],
    }));

    setNewCustomLabel('');
    setNewCustomKey('');
  };

  // Create Team Member
  const handleCreateTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName || !newTeamPhone) return;

    setCreatingTeam(true);
    setTeamSuccessMsg('');

    const success = await onAddTeamMember({
      id: newTeamId.trim(),
      name: newTeamName,
      role: newTeamRole,
      phone: newTeamPhone,
      email: newTeamEmail || `${newTeamName.toLowerCase().replace(/\s+/g, '')}@wetheiclicks.com`,
      accessKey: newTeamPass,
      avatar: newTeamAvatar || '',
      status: 'Active',
      bio: newTeamBio || `${newTeamName} is a seasoned ${newTeamRole} capturing royal moments with cinematic mastery.`,
      specialties: newTeamSpecialties ? newTeamSpecialties.split(',').map((s) => s.trim()) : ['Cinematography', 'Direction'],
      yearsExperience: Number(newTeamExp) || 6,
      completedShoots: Number(newTeamShoots) || 120,
      awardText: newTeamAward || 'Visionary Team Master',
    });

    if (success) {
      setTeamSuccessMsg(`✨ Team Member "${newTeamName}" created and synced live to Our Crew section!`);
      setNewTeamName('');
      setNewTeamAvatar('');
      setNewTeamPhone('+91 98765 ');
      setNewTeamEmail('');
      setNewTeamBio('');
      setNewTeamId(`ICL-TEAM-${100 + teamMembers.length + 2}`);
    }
    setCreatingTeam(false);
  };

  // Start Edit Existing Member
  const handleStartEditMember = (member: TeamMember) => {
    setAvatarErrorMsg('');
    setEditingMember(member);
    setEditMemberAvatar(member.avatar || '');
    setEditMemberName(member.name);
    setEditMemberRole(member.role);
    setEditMemberPhone(member.phone);
    setEditMemberBio(member.bio || '');
    setEditMemberAward(member.awardText || '');
  };

  // Save Edited Team Member
  const handleSaveMemberEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    setSavingMemberEdit(true);
    const updated: TeamMember = {
      ...editingMember,
      avatar: editMemberAvatar.trim(),
      name: editMemberName,
      role: editMemberRole,
      phone: editMemberPhone,
      bio: editMemberBio,
      awardText: editMemberAward,
    };

    if (onUpdateTeamMember) {
      await onUpdateTeamMember(updated);
    } else {
      await onAddTeamMember(updated);
    }

    setSavingMemberEdit(false);
    setEditingMember(null);
  };

  // Upload Video Reel
  const handleCreateReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reelTitle.trim() || uploadingReel || uploadingVideoFile || uploadingAudioFile) return;

    setReelSuccessMsg('');
    setReelErrorMsg('');

    const finalVideoUrl = reelVideoUrl.trim();
    const finalAudioUrl = reelAudioUrl.trim();

    if (!finalVideoUrl && !finalAudioUrl) {
      setReelErrorMsg('Please upload a video to Google Drive or paste a valid video URL before publishing.');
      return;
    }

    if (finalVideoUrl.startsWith('blob:') || finalAudioUrl.startsWith('blob:')) {
      setReelErrorMsg('Media file is still processing or failed to upload. Please re-select the file.');
      return;
    }

    const detectedDriveId = reelDriveFileId.trim() || extractGoogleDriveFileId(finalVideoUrl) || '';
    const isSupabaseStorageUrl = finalVideoUrl.includes('.supabase.co/storage/');
    const isFirebaseStorageUrl = finalVideoUrl.includes('firebasestorage.googleapis.com');
    const resolvedProvider: Reel['storageProvider'] =
      reelStorageProvider ||
      (isSupabaseStorageUrl
        ? 'supabase'
        : isFirebaseStorageUrl
        ? 'firebase'
        : detectedDriveId
        ? 'google-drive'
        : finalVideoUrl.startsWith('/uploads/')
        ? 'server'
        : 'external');

    setUploadingReel(true);

    const success = await onAddReel({
      title: reelTitle.trim(),
      category: reelCategory.trim() || 'Cinematic Showcase',
      coverImage: '',
      audioUrl: finalAudioUrl,
      videoUrl: finalVideoUrl,
      ...(detectedDriveId ? { driveFileId: detectedDriveId } : {}),
      ...(reelStoragePath ? { storagePath: reelStoragePath } : {}),
      ...(firebaseUser?.email || auth.currentUser?.email
        ? { uploadedBy: firebaseUser?.email || auth.currentUser?.email || '' }
        : {}),
      storageProvider: resolvedProvider,
      tags: reelTags ? reelTags.split(',').map((t) => t.trim()).filter(Boolean) : ['ICLICKS', 'ShotOniPhone', '4KCinema'],
      isPinned: reelIsPinned,
      views: '0',
      duration: reelDuration || '0:30',
    });

    if (success) {
      setReelSuccessMsg(`Video Reel "${reelTitle.trim()}" published and synced live.`);
      setReelTitle('');
      setReelAudioUrl('');
      setReelVideoUrl('');
      setReelDriveFileId('');
      setReelStoragePath('');
      setReelStorageProvider(undefined);
      setReelDuration('0:30');
      setAudioFileName('');
      setVideoFileName('');
      setReelIsPinned(false);
    } else {
      setReelErrorMsg('Failed to save reel to Firestore. Please try again.');
    }
    setUploadingReel(false);
  };

  // Create Package
  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgName || !pkgPrice) return;

    setCreatingPkg(true);
    const success = await onAddPackage({
      name: pkgName,
      category: pkgCategory,
      basePrice: Number(pkgPrice),
      description: pkgDesc || 'Custom ICLICKS production package',
      features: pkgFeatures.split('\n').filter(Boolean),
      status: 'Active',
    });

    if (success) {
      setPkgName('');
      setPkgPrice('125000');
      setPkgDesc('');
    }
    setCreatingPkg(false);
  };

  // Assign Slot
  const handleAssignSlotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingId) return;

    setAssigningSlot(true);
    const success = await onAssignBooking({
      bookingId: selectedBookingId,
      teamMemberId: assignTeamMemberId,
      slotTime: assignSlotTime,
      equipment: assignEquipment,
      notes: assignNotes,
    });

    if (success) {
      setSelectedBookingId(null);
    }
    setAssigningSlot(false);
  };

  // Logo File Upload Handler
  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) {
        alert('Image file size should be under 4MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalSocials((prev) => ({
          ...prev,
          customLogoUrl: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Save Socials & Contact Details
  const handleSaveSocials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSocials(true);
    setSocialsSuccessMsg('');

    const payload: SocialLinks = {
      ...localSocials,
      address: (localSocials.address || '').trim() || 'Vijayawada',
      youtube: '',
      twitter: '',
      linkedin: '',
      studioHubs: [],
    };
    const success = await onUpdateSocials(payload);
    if (success) {
      setSocialsSuccessMsg('Website Logo, Socials & Contact Details saved to Firebase and synced live!');
    }
    setSavingSocials(false);
  };

  const playAudioTrack = (url: string) => {
    if (previewAudioUrl === url && isPlayingAudio) {
      audioRef.current?.pause();
      setIsPlayingAudio(false);
    } else {
      setPreviewAudioUrl(url);
      setIsPlayingAudio(true);
      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play().catch((e) => console.log('Audio play error:', e));
      }
    }
  };

  return (
    <div className="py-24 px-5 md:px-12 bg-transparent min-h-screen text-white relative z-10">
      <audio ref={audioRef} onEnded={() => setIsPlayingAudio(false)} />

      <div className="max-w-7xl mx-auto">
        {/* Command Center Top Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="px-3 py-1 rounded-xl glass-surface flex items-center justify-center overflow-hidden shrink-0">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-11-28_at_4.14.50_PM_6b28f81b.jpeg"
                alt="iCLICKS — CAPTURE CORRECT CREATE"
                className="h-20 w-auto object-contain -my-3.5 select-none"
              />
            </div>
            <div>
              <span className="text-xs font-sans text-[#00cbfe] font-semibold">
                Creative Management
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold font-heading">
                Admin Command Center
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onLogoutAdmin}
              className="px-4 py-2 glass-pill hover:bg-red-500/20 text-slate-300 hover:text-red-300 rounded-xl font-mono text-xs uppercase transition-all"
            >
              Sign Out (Admin)
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex flex-wrap items-center gap-2 glass-surface p-2 rounded-2xl font-mono text-xs mb-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'overview' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('team-mgmt')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'team-mgmt' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users size={14} /> Team Members ({teamMembers.length})
          </button>
          <button
            onClick={() => setActiveTab('socials')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'socials' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Share2 size={14} /> Socials &amp; Contact
          </button>
          <button
            onClick={() => setActiveTab('form-studio')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'form-studio' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Form Builder
          </button>
          <button
            onClick={() => setActiveTab('reels')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'reels' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Reels &amp; MP3s ({reels.length})
          </button>
          <button
            onClick={() => setActiveTab('packages')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'packages' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Packages ({packages.length})
          </button>
          <button
            onClick={() => setActiveTab('why-us')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'why-us' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck size={14} /> Why Choose Us ({whyChoosePillars.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'reviews' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Star size={14} /> Reviews ({clientReviews.length})
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'bookings' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Bookings ({bookings.length})
          </button>
          <button
            onClick={() => setActiveTab('assigned-slots')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'assigned-slots' ? 'bg-[#00cbfe] text-black font-bold shadow-[0_0_15px_rgba(0,203,254,0.3)]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock size={14} /> Assigned Slots ({slots.length})
          </button>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              <div className="glass-surface border-[#00cbfe]/20 rounded-2xl p-6">
                <span className="text-[10px] font-mono text-[#00cbfe] uppercase tracking-widest block mb-1">
                  Active Bookings
                </span>
                <h3 className="text-3xl font-bold font-['Sora'] text-white">{bookings.length}</h3>
                <p className="text-xs font-mono text-[#00cbfe] mt-2">Auto-synced with Firestore</p>
              </div>

              <div className="glass-surface border-[#00cbfe]/20 rounded-2xl p-6">
                <span className="text-[10px] font-mono text-[#00cbfe] uppercase tracking-widest block mb-1">
                  Assigned Slots
                </span>
                <h3 className="text-3xl font-bold font-['Sora'] text-emerald-400">{slots.length}</h3>
                <p className="text-xs font-mono text-emerald-400 mt-2">Dispatched to Team Crews</p>
              </div>

              <div className="glass-surface border-[#00cbfe]/20 rounded-2xl p-6">
                <span className="text-[10px] font-mono text-[#00cbfe] uppercase tracking-widest block mb-1">
                  Team Members
                </span>
                <h3 className="text-3xl font-bold font-['Sora'] text-white">{teamMembers.length}</h3>
                <p className="text-xs font-mono text-slate-400 mt-2">With SMS OTP Password Reset</p>
              </div>

              <div className="glass-surface border-[#00cbfe]/20 rounded-2xl p-6">
                <span className="text-[10px] font-mono text-[#00cbfe] uppercase tracking-widest block mb-1">
                  Reels &amp; Audio Tracks
                </span>
                <h3 className="text-3xl font-bold font-['Sora'] text-white">{reels.length}</h3>
                <p className="text-xs font-mono text-slate-400 mt-2">Custom MP3 Audio Teasers</p>
              </div>

              <div className="glass-surface border-[#00cbfe]/20 rounded-2xl p-6">
                <span className="text-[10px] font-mono text-[#00cbfe] uppercase tracking-widest block mb-1">
                  Client Reviews
                </span>
                <h3 className="text-3xl font-bold font-['Sora'] text-white tabular-nums">{clientReviews.length}</h3>
                <p className="text-xs font-mono text-slate-400 mt-2">
                  {clientReviews.filter((r) => r.isPublished !== false).length} Live Testimonials
                </p>
              </div>
            </div>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-surface rounded-2xl p-6 hover:border-[#00cbfe]/45 transition-all">
                <Users className="text-[#00cbfe] mb-3" size={28} />
                <h4 className="text-lg font-bold font-['Sora'] text-white mb-2">Create Team Member IDs</h4>
                <p className="text-xs text-slate-400 mb-4 font-sans">
                  Create team user accounts with linked mobile phone numbers for password resets via SMS OTP.
                </p>
                <button
                  onClick={() => setActiveTab('team-mgmt')}
                  className="px-4 py-2 glass-pill hover:bg-[#00cbfe] hover:text-black text-xs font-mono uppercase rounded-xl transition-all"
                >
                  Manage Team Members →
                </button>
              </div>

              <div className="glass-surface rounded-2xl p-6 hover:border-[#00cbfe]/45 transition-all">
                <Share2 className="text-[#00cbfe] mb-3" size={28} />
                <h4 className="text-lg font-bold font-['Sora'] text-white mb-2">Social Profiles &amp; Contact</h4>
                <p className="text-xs text-slate-400 mb-4 font-sans">
                  Update Instagram, YouTube, Facebook, WhatsApp links &amp; email notification settings live.
                </p>
                <button
                  onClick={() => setActiveTab('socials')}
                  className="px-4 py-2 glass-pill hover:bg-[#00cbfe] hover:text-black text-xs font-mono uppercase rounded-xl transition-all"
                >
                  Configure Socials →
                </button>
              </div>

              <div className="glass-surface rounded-2xl p-6 hover:border-[#00cbfe]/45 transition-all">
                <UserCheck className="text-[#00cbfe] mb-3" size={28} />
                <h4 className="text-lg font-bold font-['Sora'] text-white mb-2">Dispatch Client Slots</h4>
                <p className="text-xs text-slate-400 mb-4 font-sans">
                  Assign incoming bookings directly to team member slot timing schedules with equipment notes.
                </p>
                <button
                  onClick={() => setActiveTab('bookings')}
                  className="px-4 py-2 glass-pill hover:bg-[#00cbfe] hover:text-black text-xs font-mono uppercase rounded-xl transition-all"
                >
                  Manage Bookings →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TEAM MEMBERS MANAGEMENT TAB */}
        {activeTab === 'team-mgmt' && (
          <div className="space-y-8 animate-fade-in">
            {/* Create Team Member Form */}
            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <h3 className="text-xl font-bold font-['Sora'] text-white mb-6 flex items-center gap-2">
                <Users className="text-[#00cbfe]" /> Create New Team Member Account
              </h3>

              {teamSuccessMsg && (
                <div className="mb-6 p-4 bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 text-emerald-200 text-xs font-mono rounded-xl flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" /> {teamSuccessMsg}
                </div>
              )}

              {avatarErrorMsg && (
                <div className="mb-6 p-4 bg-red-500/15 backdrop-blur-md border border-red-400/40 text-red-200 text-xs font-mono rounded-xl flex items-center justify-between">
                  <span>{avatarErrorMsg}</span>
                  <button type="button" onClick={() => setAvatarErrorMsg('')} className="text-red-300 hover:text-white font-bold ml-2">✕</button>
                </div>
              )}

              <form onSubmit={handleCreateTeamMember} className="space-y-6">
                {/* Photo Upload & Preview Section */}
                <div className="glass-subtle border-[#00cbfe]/30 p-5 rounded-2xl flex flex-col md:flex-row items-center gap-6">
                  <div className="relative group shrink-0">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-2 border-[#00cbfe] glass-surface flex items-center justify-center text-[#00cbfe] font-heading font-black text-2xl overflow-hidden">
                      {newTeamAvatar ? (
                        <img
                          src={newTeamAvatar}
                          alt={newTeamName || 'Team member preview'}
                          className="w-full h-full object-cover"
                        />
                      ) : newTeamName ? (
                        newTeamName.slice(0, 2).toUpperCase()
                      ) : (
                        <Users size={28} />
                      )}
                    </div>
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#00cbfe] text-black text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shrink-0 shadow-md">
                      PREVIEW
                    </div>
                  </div>

                  <div className="flex-1 space-y-3 w-full">
                    <label className="block text-xs font-mono font-extrabold text-[#00cbfe] uppercase tracking-wider">
                      UPLOAD PROFILE PHOTO FROM FILES
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00cbfe] hover:bg-sky-300 text-black font-['Sora'] font-bold text-xs transition-all shadow-md">
                        <Upload size={14} />
                        <span>
                          {uploadingNewAvatar
                            ? 'Processing Photo...'
                            : newTeamAvatar
                            ? 'Change Photo from Files'
                            : 'Choose Photo from Files'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingNewAvatar}
                          onChange={(e) => handleAvatarFileUpload(e, false)}
                          className="hidden"
                        />
                      </label>
                      {newTeamAvatar && (
                        <button
                          type="button"
                          onClick={() => setNewTeamAvatar('')}
                          className="px-3 py-2 rounded-xl glass-pill hover:bg-red-500/20 text-slate-300 hover:text-red-300 text-xs font-mono transition-all"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Or paste an optional photo URL"
                      value={newTeamAvatar.startsWith('data:') ? '' : newTeamAvatar}
                      onChange={(e) => setNewTeamAvatar(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2 text-xs text-white outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 font-mono text-xs">
                  <div>
                    <label className="block text-[#00cbfe] mb-1 font-bold">TEAM USER ID *</label>
                    <input
                      type="text"
                      required
                      value={newTeamId}
                      onChange={(e) => setNewTeamId(e.target.value)}
                      placeholder="e.g. ICL-TEAM-101"
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">FULL NAME *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Arjun Verma"
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">ROLE / DESIGNATION</label>
                    <input
                      type="text"
                      placeholder="e.g. Lead Director of Photography"
                      value={newTeamRole}
                      onChange={(e) => setNewTeamRole(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[#00cbfe] mb-1 font-bold">MOBILE PHONE (SMS LOGIN) *</label>
                    <input
                      type="text"
                      required
                      placeholder="+91 98765 43210"
                      value={newTeamPhone}
                      onChange={(e) => setNewTeamPhone(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">PASSWORD / ACCESS KEY *</label>
                    <input
                      type="text"
                      required
                      value={newTeamPass}
                      onChange={(e) => setNewTeamPass(e.target.value)}
                      placeholder="iclicks@123"
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">EMAIL ADDRESS</label>
                    <input
                      type="email"
                      placeholder="arjun@wetheiclicks.com"
                      value={newTeamEmail}
                      onChange={(e) => setNewTeamEmail(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">YEARS OF EXPERIENCE</label>
                    <input
                      type="number"
                      placeholder="e.g. 6"
                      value={newTeamExp}
                      onChange={(e) => setNewTeamExp(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">COMPLETED SHOOTS</label>
                    <input
                      type="number"
                      placeholder="e.g. 140"
                      value={newTeamShoots}
                      onChange={(e) => setNewTeamShoots(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">AWARD / BADGE TEXT</label>
                    <input
                      type="text"
                      placeholder="e.g. Senior Cinematic Master"
                      value={newTeamAward}
                      onChange={(e) => setNewTeamAward(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>
                </div>

                <div className="font-mono text-xs">
                  <label className="block text-slate-300 mb-1">VISIONARY BIO & BACKGROUND DESCRIPTION</label>
                  <textarea
                    rows={2}
                    placeholder="Brief description for the Visionary Team section..."
                    value={newTeamBio}
                    onChange={(e) => setNewTeamBio(e.target.value)}
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingTeam}
                  className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-['Sora'] font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center gap-2"
                >
                  <Plus size={14} /> {creatingTeam ? 'CREATING...' : 'CREATE TEAM MEMBER WITH PHOTO'}
                </button>
              </form>
            </div>

            {/* Team Members List Table */}
            <div className="glass-surface rounded-2xl p-6 overflow-x-auto">
              <h4 className="text-sm font-mono text-[#00cbfe] uppercase font-bold mb-4 flex items-center gap-2">
                <Users size={16} /> Active Team Members & Visionary Profiles in Firebase Database:
              </h4>

              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="pb-3 uppercase">PHOTO</th>
                    <th className="pb-3 uppercase">USER ID</th>
                    <th className="pb-3 uppercase">MEMBER NAME</th>
                    <th className="pb-3 uppercase">ROLE</th>
                    <th className="pb-3 uppercase">MOBILE (SMS)</th>
                    <th className="pb-3 uppercase">KEY</th>
                    <th className="pb-3 uppercase text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {teamMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-white/[0.04]">
                      <td className="py-3">
                        <div className="w-10 h-10 rounded-xl border border-[#00cbfe]/50 glass-subtle flex items-center justify-center text-[#00cbfe] font-heading font-bold text-xs overflow-hidden">
                          {m.avatar ? (
                            <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                          ) : (
                            m.name.slice(0, 2).toUpperCase()
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 font-bold text-[#00cbfe]">{m.id}</td>
                      <td className="py-3.5 font-bold text-white">{m.name}</td>
                      <td className="py-3.5 text-slate-300">{m.role}</td>
                      <td className="py-3.5 text-slate-300">{m.phone}</td>
                      <td className="py-3.5 text-slate-400">•••• ({m.accessKey})</td>
                      <td className="py-3.5 text-right flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleStartEditMember(m)}
                          className="px-2.5 py-1.5 glass-accent hover:bg-[#00cbfe] text-[#00cbfe] hover:text-black font-bold rounded-lg transition-all flex items-center gap-1"
                          title="Edit Photo & Profile"
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          onClick={() => onDeleteTeamMember(m.id)}
                          className="p-1.5 glass-pill hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-lg transition-all"
                          title="Delete Member"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* EDIT TEAM MEMBER MODAL */}
            {editingMember && (
              <div className="fixed inset-0 z-50 bg-[#03060c]/75 backdrop-blur-2xl flex items-center justify-center p-4">
                <div className="glass-surface-strong border-2 border-[#00cbfe]/60 rounded-3xl p-6 sm:p-8 max-w-xl w-full text-white relative space-y-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <h3 className="text-lg font-bold font-['Sora'] text-[#00cbfe] flex items-center gap-2">
                      <Edit3 size={18} /> Edit Profile & Upload Photo: {editingMember.name}
                    </h3>
                    <button
                      onClick={() => setEditingMember(null)}
                      className="text-slate-400 hover:text-white text-lg font-bold px-2"
                    >
                      ✕
                    </button>
                  </div>

                  <form onSubmit={handleSaveMemberEdit} className="space-y-4 font-mono text-xs">
                    {/* Profile photo preview & upload */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 glass-subtle p-4 rounded-2xl">
                      <div className="w-16 h-16 rounded-xl border border-[#00cbfe] glass-surface flex items-center justify-center text-[#00cbfe] font-heading font-bold text-lg overflow-hidden shrink-0">
                        {editMemberAvatar ? (
                          <img src={editMemberAvatar} alt={editMemberName} className="w-full h-full object-cover" />
                        ) : (
                          editMemberName.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="flex-1 space-y-2">
                        <span className="block text-[#00cbfe] font-bold">{editMemberName || editingMember.name}</span>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00cbfe] hover:bg-sky-300 text-black font-bold text-[11px] transition-all">
                            <Upload size={12} />
                            <span>{uploadingEditAvatar ? 'Processing...' : 'Upload Photo from Files'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingEditAvatar}
                              onChange={(e) => handleAvatarFileUpload(e, true)}
                              className="hidden"
                            />
                          </label>
                          {editMemberAvatar && (
                            <button
                              type="button"
                              onClick={() => setEditMemberAvatar('')}
                              className="px-2.5 py-1.5 rounded-lg glass-pill hover:bg-red-500/20 text-slate-300 hover:text-red-300 text-[11px]"
                            >
                              Remove Photo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">OR PASTE PHOTO URL</label>
                      <input
                        type="text"
                        placeholder="https://..."
                        value={editMemberAvatar.startsWith('data:') ? '' : editMemberAvatar}
                        onChange={(e) => setEditMemberAvatar(e.target.value)}
                        className="w-full glass-input rounded-xl px-3 py-2 text-white outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 mb-1">FULL NAME</label>
                        <input
                          type="text"
                          value={editMemberName}
                          onChange={(e) => setEditMemberName(e.target.value)}
                          className="w-full glass-input rounded-xl px-3 py-2 text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">ROLE / DESIGNATION</label>
                        <input
                          type="text"
                          value={editMemberRole}
                          onChange={(e) => setEditMemberRole(e.target.value)}
                          className="w-full glass-input rounded-xl px-3 py-2 text-white outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">MOBILE PHONE</label>
                      <input
                        type="text"
                        value={editMemberPhone}
                        onChange={(e) => setEditMemberPhone(e.target.value)}
                        className="w-full glass-input rounded-xl px-3 py-2 text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">VISIONARY BIO</label>
                      <textarea
                        rows={2}
                        value={editMemberBio}
                        onChange={(e) => setEditMemberBio(e.target.value)}
                        className="w-full glass-input rounded-xl px-3 py-2 text-white outline-none"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setEditingMember(null)}
                        className="px-4 py-2 glass-pill text-white font-bold rounded-xl"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingMemberEdit}
                        className="px-5 py-2 bg-[#00cbfe] hover:bg-sky-400 text-black font-bold rounded-xl"
                      >
                        {savingMemberEdit ? 'Saving...' : 'Save Profile & Photo Updates'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SOCIALS & CONTACT SETTINGS TAB */}
        {activeTab === 'socials' && (
          <div className="space-y-8 animate-fade-in">
            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <h3 className="text-xl font-bold font-['Sora'] text-white mb-2 flex items-center gap-2">
                <Share2 className="text-[#00cbfe]" /> Website Branding, Top Logo & Social Media Profiles
              </h3>
              <p className="text-xs text-slate-400 font-sans mb-6">
                Change the top website logo and configure official social media links. Updating syncs automatically live to Header and Footer across the website!
              </p>

              {socialsSuccessMsg && (
                <div className="mb-6 p-4 bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 text-emerald-200 text-xs font-mono rounded-xl flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" /> {socialsSuccessMsg}
                </div>
              )}

              <form onSubmit={handleSaveSocials} className="space-y-6 font-mono text-xs">
                {/* WEBSITE TOP LOGO CUSTOMIZATION BOX */}
                <div className="glass-surface-strong border-2 border-[#00cbfe]/35 rounded-2xl p-6 shadow-[0_0_30px_rgba(0,203,254,0.12)]">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-white/10">
                    <div>
                      <span className="text-[10px] text-[#00cbfe] font-bold uppercase tracking-widest block mb-1">
                        🎨 BRANDING & HEADER CONTROL
                      </span>
                      <h4 className="text-lg font-bold font-['Sora'] text-white flex items-center gap-2">
                        <Image className="text-[#00cbfe]" size={20} /> Change Top Website Logo
                      </h4>
                      <p className="text-xs text-slate-400 font-sans mt-0.5">
                        Upload a custom image file or paste an image URL to replace the website top header logo.
                      </p>
                    </div>

                    {/* LIVE PREVIEW BOX */}
                    <div className="glass-subtle p-3 rounded-xl flex flex-col items-center justify-center shrink-0 min-w-[200px]">
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest block mb-1">Live Header Preview</span>
                      <IClicksLogo size="md" customLogoUrl={localSocials.customLogoUrl} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[#00cbfe] font-bold mb-1.5 flex items-center gap-1.5">
                        <Upload size={14} /> UPLOAD LOGO IMAGE FILE
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoFileUpload}
                        className="w-full text-xs text-slate-300 glass-input rounded-xl p-2 outline-none cursor-pointer file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#00cbfe] file:text-black hover:file:bg-sky-400"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">Supports PNG, SVG, JPG, WEBP (Max 4MB)</span>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1.5">
                        OR ENTER LOGO IMAGE URL
                      </label>
                      <input
                        type="url"
                        value={localSocials.customLogoUrl || ''}
                        onChange={(e) => setLocalSocials({ ...localSocials, customLogoUrl: e.target.value })}
                        placeholder="https://example.com/my-brand-logo.png"
                        className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">Paste hosted image URL directly</span>
                    </div>
                  </div>

                  {localSocials.customLogoUrl && (
                    <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setLocalSocials({ ...localSocials, customLogoUrl: '' })}
                        className="text-xs text-red-400 hover:text-red-300 font-bold underline transition-colors"
                      >
                        Reset to Default Vector Metallic Logo
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                      <Instagram size={14} className="text-[#00cbfe]" /> INSTAGRAM PROFILE URL
                    </label>
                    <input
                      type="url"
                      value={localSocials.instagram}
                      onChange={(e) => setLocalSocials({ ...localSocials, instagram: e.target.value })}
                      placeholder="https://instagram.com/wetheiclicks"
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                      <Facebook size={14} className="text-blue-500" /> FACEBOOK PAGE URL
                    </label>
                    <input
                      type="url"
                      value={localSocials.facebook}
                      onChange={(e) => setLocalSocials({ ...localSocials, facebook: e.target.value })}
                      placeholder="https://facebook.com/wetheiclicks"
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                {/* AUTOMATED BOOKING EMAIL ALERTS STATUS CARD */}
                <div className="glass-surface-strong border border-[#00cbfe]/35 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] text-[#00cbfe] font-bold uppercase tracking-widest flex items-center gap-1.5">
                        <Mail size={13} /> BOOKING EMAIL ALERTS
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          emailServerStatus?.automatedEnabled
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                            : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        }`}
                      >
                        {emailServerStatus?.automatedEnabled ? 'AUTOMATED ACTIVE' : 'DIRECT MAILTO READY'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-sans leading-relaxed">
                      Every customer booking dispatches an alert to the official email below and sends a confirmation receipt when SMTP/Resend is configured.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-[#00cbfe]">
                      Recipient:{' '}
                      <strong>
                        {emailServerStatus?.recipientEmail || 'naniruddhmungamuri@gmail.com'}
                      </strong>
                    </span>
                    <span className="glass-pill px-2.5 py-1 rounded-lg text-slate-300">
                      {emailServerStatus?.provider || 'Email Dispatch Ready'}
                    </span>
                  </div>
                </div>

                {/* WHATSAPP BOT & HANDLER DISPATCH CONTROL CARD */}
                <div className="glass-surface-strong border-2 border-emerald-400/35 rounded-2xl p-6 shadow-[0_0_30px_rgba(16,185,129,0.12)] col-span-1 md:col-span-2">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-white/10">
                    <div>
                      <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest block mb-1">
                        💬 WHATSAPP BOT & PERSON ROUTING
                      </span>
                      <h4 className="text-lg font-bold font-['Sora'] text-white flex items-center gap-2">
                        <MessageCircle className="text-emerald-400" size={20} /> Manage WhatsApp Bot / Person Redirection
                      </h4>
                      <p className="text-xs text-slate-400 font-sans mt-0.5">
                        Configure which specific WhatsApp bot, AI assistant, or team director customer inquiries redirect to when clicking the floating chat button.
                      </p>
                    </div>

                    {/* PRESET ROUTING QUICK BUTTONS */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setLocalSocials({
                            ...localSocials,
                            whatsappContactName: 'ICLICKS AI Auto-Assistant Bot',
                            whatsappContactType: 'Bot / AI Assistant',
                            whatsappGreeting: 'Hello AI Assistant! I want to check package rates and shoot availability for my event.',
                          })
                        }
                        className="px-2.5 py-1.5 bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 rounded-lg text-[10px] font-mono font-bold hover:bg-emerald-500 hover:text-black transition-all flex items-center gap-1"
                      >
                        🤖 Preset: AI Auto-Bot
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setLocalSocials({
                            ...localSocials,
                            whatsappContactName: 'Creative Director',
                            whatsappContactType: 'Creative Director',
                            whatsappGreeting: 'Hello Creative Director! I would like to schedule a personal cinematic consultation.',
                          })
                        }
                        className="px-2.5 py-1.5 glass-accent text-[#00cbfe] rounded-lg text-[10px] font-mono font-bold hover:bg-[#00cbfe] hover:text-black transition-all flex items-center gap-1"
                      >
                        👤 Preset: Creative Director
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setLocalSocials({
                            ...localSocials,
                            whatsappContactName: 'ICLICKS Bookings & Dispatch Desk',
                            whatsappContactType: 'Customer Support',
                            whatsappGreeting: 'Hello Support Desk! I have a question regarding my booking reservation.',
                          })
                        }
                        className="px-2.5 py-1.5 glass-pill text-amber-300 border-amber-400/35 rounded-lg text-[10px] font-mono font-bold hover:bg-amber-400 hover:text-black transition-all flex items-center gap-1"
                      >
                        📞 Preset: Support Desk
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <label className="block text-emerald-400 font-bold mb-1.5 flex items-center gap-1.5">
                        <MessageCircle size={14} /> WHATSAPP PHONE NUMBER / LINK *
                      </label>
                      <input
                        type="text"
                        required
                        value={localSocials.whatsapp}
                        onChange={(e) => setLocalSocials({ ...localSocials, whatsapp: e.target.value })}
                        placeholder="+919876543210"
                        className="w-full glass-input focus:border-emerald-400 rounded-xl px-4 py-2.5 text-white outline-none"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">Includes country code (e.g. +91)</span>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1.5">
                        ASSIGNED CONTACT / BOT NAME *
                      </label>
                      <input
                        type="text"
                        required
                        value={localSocials.whatsappContactName || ''}
                        onChange={(e) => setLocalSocials({ ...localSocials, whatsappContactName: e.target.value })}
                        placeholder="e.g. Creative Director or AI Bot"
                        className="w-full glass-input focus:border-emerald-400 rounded-xl px-4 py-2.5 text-white outline-none"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">Displayed on chat floating badge</span>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1.5">
                        RECIPIENT TYPE / ROLE
                      </label>
                      <select
                        value={localSocials.whatsappContactType || 'Creative Director'}
                        onChange={(e) => setLocalSocials({ ...localSocials, whatsappContactType: e.target.value as any })}
                        className="w-full glass-input focus:border-emerald-400 rounded-xl px-4 py-2.5 text-white outline-none"
                      >
                        <option value="Bot / AI Assistant">🤖 Bot / AI Assistant</option>
                        <option value="Creative Director">👤 Creative Director</option>
                        <option value="Lead Cinematographer">🎬 Lead Cinematographer</option>
                        <option value="Customer Support">📞 Customer Support</option>
                      </select>
                      <span className="text-[10px] text-slate-400 mt-1 block">Role shown to customer before redirect</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1.5">
                      DEFAULT PRE-FILLED CUSTOMER GREETING TEMPLATE
                    </label>
                    <textarea
                      rows={2}
                      value={localSocials.whatsappGreeting || ''}
                      onChange={(e) => setLocalSocials({ ...localSocials, whatsappGreeting: e.target.value })}
                      placeholder="Hello iCLICKS! I would like to inquire about your 4K cinema coverage..."
                      className="w-full glass-input focus:border-emerald-400 rounded-xl p-3 text-white outline-none font-sans"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Auto-populates in WhatsApp message box when client clicks the chat button.
                    </span>
                  </div>

                  <div className="mt-4 pt-4 border-t border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-emerald-300">
                      New Booking Alerts Recipient: <strong>{localSocials.whatsapp || 'Not set'}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg glass-subtle border-emerald-400/30 text-emerald-300">
                      Mode: {whatsappServerStatus?.provider || 'WhatsApp Direct (1-Click Link)'}
                    </span>
                  </div>
                </div>

                  <div>
                    <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                      <Phone size={14} className="text-[#00cbfe]" /> CONTACT NUMBER
                    </label>
                    <input
                      type="text"
                      value={localSocials.phone}
                      onChange={(e) => setLocalSocials({ ...localSocials, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                      <Mail size={14} className="text-[#00cbfe]" /> PUBLIC CONTACT EMAIL (GET IN TOUCH FOOTER)
                    </label>
                    <input
                      type="email"
                      value={localSocials.email}
                      onChange={(e) => setLocalSocials({ ...localSocials, email: e.target.value })}
                      placeholder="iclicks@wetheiclicks.com"
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                    <MapPin size={14} className="text-[#00cbfe]" /> GET IN TOUCH ADDRESS (FOOTER)
                  </label>
                  <input
                    type="text"
                    value={localSocials.address}
                    onChange={(e) => setLocalSocials({ ...localSocials, address: e.target.value })}
                    placeholder="Vijayawada"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Displayed under &quot;Get in Touch&quot; on the website footer (defaults to Vijayawada).
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={savingSocials}
                  className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-['Sora'] font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center gap-2"
                >
                  <Send size={14} /> {savingSocials ? 'SAVING...' : 'SAVE SOCIAL MEDIA & CONTACT DETAILS'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* FORM BUILDER TAB */}
        {activeTab === 'form-studio' && (
          <div className="space-y-8 animate-fade-in">
            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-white/10">
                <div>
                  <h3 className="text-2xl font-bold font-['Sora'] text-white flex items-center gap-2">
                    <Sliders className="text-[#00cbfe]" /> Form Builder — Dynamic Layout Control
                  </h3>
                  <p className="text-xs text-slate-400 font-sans mt-1">
                    Toggle field visibility or append custom questions. Changes publish instantly to the customer website!
                  </p>
                </div>

                <button
                  onClick={handlePublishFormConfig}
                  disabled={publishingConfig}
                  className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-['Sora'] font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center gap-2"
                >
                  <Send size={14} /> {publishingConfig ? 'PUBLISHING...' : 'PUBLISH CHANGES'}
                </button>
              </div>

              {formConfigSuccessMsg && (
                <div className="mb-6 p-4 bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 text-emerald-200 text-xs font-mono rounded-xl flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" /> {formConfigSuccessMsg}
                </div>
              )}

              {/* ONE-CLICK WEBSITE FONT SWITCHER */}
              <div className="glass-surface-strong border-2 border-[#00cbfe]/35 rounded-2xl p-6 mb-8 shadow-[0_0_30px_rgba(0,203,254,0.12)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-white/10">
                  <div>
                    <span className="text-[10px] text-[#00cbfe] font-mono font-bold uppercase tracking-widest block mb-1">
                      ⚡ 1-CLICK GLOBAL TYPOGRAPHY SWITCHER
                    </span>
                    <h4 className="text-xl font-bold font-['Sora'] text-white flex items-center gap-2">
                      <Type className="text-[#00cbfe]" size={22} /> Change Website Font in One Click
                    </h4>
                    <p className="text-xs text-slate-400 font-sans mt-0.5">
                      Select a font style below. The entire website typography will transform instantly live across all pages!
                    </p>
                  </div>

                  <div className="glass-subtle p-3 rounded-xl flex items-center gap-3 shrink-0">
                    <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest block">Active Website Font:</span>
                    <span className="text-sm font-bold text-[#00cbfe] font-mono px-3 py-1 glass-accent rounded-lg">
                      {localFormConfig.fontFamily || 'Plus Jakarta Sans'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {FONT_OPTIONS.map((font) => {
                    const isSelected = (localFormConfig.fontFamily || 'Plus Jakarta Sans') === font.name;
                    return (
                      <div
                        key={font.id}
                        onClick={() => handleQuickChangeFont(font.name)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between group ${
                          isSelected
                            ? 'glass-accent border-[#00cbfe] shadow-[0_0_20px_rgba(0,203,254,0.28)]'
                            : 'glass-subtle hover:border-[#00cbfe]/50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                                isSelected ? 'bg-[#00cbfe] text-black' : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {font.category}
                            </span>
                            {isSelected && <CheckCircle2 size={16} className="text-[#00cbfe]" />}
                          </div>

                          <h5
                            className="text-lg font-bold text-white mb-1 transition-all group-hover:text-[#00cbfe]"
                            style={{ fontFamily: font.cssFont }}
                          >
                            {font.name}
                          </h5>
                          <p className="text-[11px] text-slate-400 font-sans leading-relaxed mb-3">
                            {font.desc}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                          <span
                            className="text-xs font-bold text-slate-300"
                            style={{ fontFamily: font.cssFont }}
                          >
                            Aa Bb Cc 123
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuickChangeFont(font.name);
                            }}
                            className={`px-3 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-all ${
                              isSelected
                                ? 'bg-[#00cbfe] text-black'
                                : 'bg-white/10 text-white hover:bg-[#00cbfe] hover:text-black'
                            }`}
                          >
                            {isSelected ? 'ACTIVE FONT' : '1-CLICK APPLY'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Primary Fields Toggle List */}
              <div className="mb-8">
                <h4 className="text-sm font-mono text-[#00cbfe] uppercase tracking-wider font-bold mb-4">
                  Standard Booking Fields (Click to Enable / Disable):
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {localFormConfig.fields.map((field) => (
                    <div
                      key={field.id}
                      className="p-4 glass-subtle rounded-xl flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-bold text-white font-['Sora']">{field.label}</p>
                        <p className="text-[10px] font-mono text-slate-400 uppercase">Key: {field.key}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleField(field.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase font-bold transition-all ${
                          field.enabled
                            ? 'glass-accent text-[#00cbfe]'
                            : 'glass-pill text-slate-400'
                        }`}
                      >
                        {field.enabled ? 'ENABLED' : 'DISABLED'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Custom Fields Box */}
              <div className="glass-subtle rounded-xl p-6">
                <h4 className="text-sm font-mono text-[#00cbfe] uppercase tracking-wider font-bold mb-4 flex items-center gap-2">
                  <Plus size={16} /> Add Custom Specification Field to Customer Form:
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <input
                    type="text"
                    placeholder="Field Label (e.g. Guest Count)"
                    value={newCustomLabel}
                    onChange={(e) => setNewCustomLabel(e.target.value)}
                    className="glass-input rounded-xl px-4 py-2.5 text-xs text-white outline-none"
                  />

                  <input
                    type="text"
                    placeholder="Key Name (e.g. guestCount)"
                    value={newCustomKey}
                    onChange={(e) => setNewCustomKey(e.target.value)}
                    className="glass-input rounded-xl px-4 py-2.5 text-xs text-white outline-none"
                  />

                  <select
                    value={newCustomType}
                    onChange={(e) => setNewCustomType(e.target.value as 'text' | 'number' | 'select')}
                    className="glass-input rounded-xl px-4 py-2.5 text-xs text-white outline-none"
                  >
                    <option value="text">Text Input</option>
                    <option value="number">Numeric Input</option>
                    <option value="select">Dropdown Select</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAddCustomField}
                  className="px-4 py-2 glass-accent hover:bg-[#00cbfe] hover:text-black text-[#00cbfe] text-xs font-mono uppercase font-bold rounded-xl transition-all"
                >
                  + Add Custom Field
                </button>

                {localFormConfig.customFields && localFormConfig.customFields.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-white/10 space-y-2">
                    <p className="text-[10px] font-mono text-slate-400 uppercase">Appended Custom Fields:</p>
                    {localFormConfig.customFields.map((cf) => (
                      <div key={cf.id} className="flex justify-between items-center text-xs font-mono text-slate-300 glass-surface p-2.5 rounded-lg">
                        <span>
                          <strong>{cf.label}</strong> ({cf.type})
                        </span>
                        <span className="text-[#00cbfe]">Active on Customer Form</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* REELS & VIDEO SHOWCASE TAB */}
        {activeTab === 'reels' && (
          <div className="space-y-8 animate-fade-in">
            {/* MANDATORY CONFIRMATION MODAL FOR DELETING REELS / GOOGLE DRIVE FILES */}
            {reelPendingDelete && (
              <div
                className="fixed inset-0 z-50 bg-[#03060c]/75 backdrop-blur-2xl flex items-center justify-center p-4"
                onClick={() => !deletingReelAction && setReelPendingDelete(null)}
              >
                <div
                  className="glass-surface-strong border border-red-400/40 rounded-2xl max-w-md w-full p-6 space-y-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-400/35 text-red-400">
                        <AlertTriangle size={20} />
                      </div>
                      <div>
                        <h4 className="font-heading font-bold text-white text-base">Confirm Reel Deletion</h4>
                        <p className="text-xs text-slate-400 mt-0.5">This action updates your live showcase.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={deletingReelAction}
                      onClick={() => setReelPendingDelete(null)}
                      className="text-slate-400 hover:text-white p-1"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="glass-subtle rounded-xl p-3.5 text-xs space-y-1">
                    <p className="text-white font-semibold">{reelPendingDelete.title}</p>
                    <p className="text-slate-400">{reelPendingDelete.category}</p>
                    {reelPendingDelete.storagePath && (
                      <p className="text-[#00cbfe] text-[11px] pt-1 break-all">
                        {reelPendingDelete.storageProvider === 'supabase' ||
                        reelPendingDelete.videoUrl?.includes('.supabase.co/storage/')
                          ? 'Supabase Storage path: '
                          : 'Firebase Storage path: '}
                        {reelPendingDelete.storagePath}
                      </p>
                    )}
                    {(reelPendingDelete.driveFileId || extractGoogleDriveFileId(reelPendingDelete.videoUrl)) && (
                      <p className="text-[#00cbfe] text-[11px] pt-1">
                        Linked Google Drive file ID:{' '}
                        {reelPendingDelete.driveFileId || extractGoogleDriveFileId(reelPendingDelete.videoUrl)}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {reelPendingDelete.storagePath || reelPendingDelete.driveFileId || extractGoogleDriveFileId(reelPendingDelete.videoUrl)
                      ? `Choose whether to remove this reel only from your website or permanently delete the video file from ${
                          reelPendingDelete.storagePath
                            ? reelPendingDelete.storageProvider === 'supabase' ||
                              reelPendingDelete.videoUrl?.includes('.supabase.co/storage/')
                              ? 'Supabase Storage'
                              : 'Firebase Storage'
                            : 'Google Drive'
                        } as well.`
                      : 'Are you sure you want to remove this reel from your website showcase?'}
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={deletingReelAction}
                      onClick={() => setReelPendingDelete(null)}
                      className="px-4 py-2.5 rounded-xl glass-pill text-slate-200 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deletingReelAction}
                      onClick={() => handleConfirmDeleteReel(false)}
                      className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-xs font-semibold flex-1"
                    >
                      {deletingReelAction ? 'Deleting...' : 'Remove from Website Only'}
                    </button>
                    {(reelPendingDelete.storagePath ||
                      reelPendingDelete.driveFileId ||
                      extractGoogleDriveFileId(reelPendingDelete.videoUrl)) && (
                      <button
                        type="button"
                        disabled={deletingReelAction}
                        onClick={() => handleConfirmDeleteReel(true)}
                        className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex-1"
                      >
                        {deletingReelAction
                          ? 'Deleting...'
                          : reelPendingDelete.storagePath
                          ? reelPendingDelete.storageProvider === 'supabase' ||
                            reelPendingDelete.videoUrl?.includes('.supabase.co/storage/')
                            ? 'Delete from Website & Supabase'
                            : 'Delete from Website & Firebase'
                          : 'Delete from Website & Drive'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-xl font-bold font-['Sora'] text-white flex items-center gap-2">
                    <Film className="text-[#00cbfe]" /> Post New Video Reel
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-1">
                    Upload MP4, MOV, or WebM videos directly to Supabase Storage (1 GB free, no credit card) and auto-publish to Firestore.
                  </p>
                </div>
              </div>

              {/* SUPABASE REELS STORAGE CONNECTION BAR */}
              <div className="mb-4 p-4 rounded-2xl glass-subtle border-emerald-400/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`p-2.5 rounded-xl border ${
                      supabaseStatus?.configured && supabaseStatus?.ready
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
                        : 'bg-[#00cbfe]/15 border-[#00cbfe]/40 text-[#00cbfe]'
                    }`}
                  >
                    <Cloud size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white font-['Sora']">
                        Supabase Storage for Reels
                      </span>
                      {supabaseStatus?.configured && supabaseStatus?.ready ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold">
                          Connected · Bucket: {supabaseStatus.bucket}
                        </span>
                      ) : supabaseStatus?.configured ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold">
                          Bucket Setup Needed
                        </span>
                      ) : supabaseStatus?.staticHost ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold">
                          Backend Server Required
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold">
                          Add Secrets / Re-publish Live Site
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {supabaseStatus?.configured && supabaseStatus?.ready
                        ? `Ready for fast CDN MP4/MOV reel streaming across preview & live domains.`
                        : supabaseStatus?.staticHost
                          ? supabaseStatus.message
                          : supabaseStatus?.message ||
                            'Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in AI Studio Secrets, then re-publish/share so the live website picks up the new secrets.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {supabaseStatus?.configured && (
                    <button
                      type="button"
                      onClick={handleLoadSupabaseVideos}
                      disabled={loadingSupabaseVideos}
                      className="px-3.5 py-2 rounded-xl glass-pill hover:bg-emerald-500/15 hover:border-emerald-400/50 text-white text-xs font-mono flex items-center gap-1.5 transition-all"
                    >
                      {loadingSupabaseVideos ? (
                        <RefreshCw size={14} className="animate-spin text-emerald-400" />
                      ) : (
                        <FolderOpen size={14} className="text-emerald-400" />
                      )}
                      Browse Supabase Reels
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={refreshSupabaseStatus}
                    disabled={checkingSupabase}
                    className="px-3 py-2 rounded-xl glass-pill hover:bg-[#00cbfe]/15 text-slate-200 text-xs font-mono flex items-center gap-1.5 transition-all"
                  >
                    <RefreshCw size={13} className={checkingSupabase ? 'animate-spin text-[#00cbfe]' : 'text-[#00cbfe]'} />
                    {checkingSupabase ? 'Checking...' : 'Check Connection'}
                  </button>
                </div>
              </div>

              {/* UNPUBLISHED SUPABASE VIDEOS SYNC BANNER */}
              {unpublishedSupabaseVideos.length > 0 && (
                <div className="mb-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/40 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
                      <Cloud size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white font-['Sora']">
                        {unpublishedSupabaseVideos.length} Supabase video{unpublishedSupabaseVideos.length > 1 ? 's are' : ' is'} not yet live on your website
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Publish them straight to Firestore so visitors can play them immediately.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSupabasePicker(true)}
                      className="px-3.5 py-2 rounded-xl glass-pill hover:bg-white/10 text-slate-200 text-xs font-mono"
                    >
                      Review List
                    </button>
                    <button
                      type="button"
                      disabled={syncingSupabaseReels}
                      onClick={handleSyncAllSupabaseReels}
                      className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-black text-xs font-['Sora'] font-bold flex items-center gap-1.5"
                    >
                      <Upload size={14} />
                      {syncingSupabaseReels
                        ? 'Publishing...'
                        : `Publish Supabase Videos (${unpublishedSupabaseVideos.length})`}
                    </button>
                  </div>
                </div>
              )}

              {/* SUPABASE EXISTING VIDEOS PICKER DRAWER */}
              {showSupabasePicker && (
                <div className="mb-6 p-4 rounded-2xl glass-surface-strong border-emerald-400/35 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-mono font-bold text-emerald-300 uppercase flex items-center gap-2">
                      <Cloud size={15} /> Select Video from Supabase Storage ({supabaseVideos.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowSupabasePicker(false)}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <X size={14} /> Close
                    </button>
                  </div>
                  {supabaseVideos.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3">
                      No videos in Supabase Storage bucket yet. Upload your first video below!
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-1">
                      {supabaseVideos.map((item) => {
                        const isLive = publishedSupabaseSet.has(item.path) || publishedSupabaseSet.has(item.publicUrl);
                        return (
                          <div
                            key={item.path}
                            className="p-2.5 rounded-xl glass-subtle border border-white/10 hover:border-emerald-400/50 flex items-center gap-3 transition-all"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectSupabaseVideo(item)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left"
                            >
                              <div className="w-12 h-12 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center shrink-0">
                                <Film size={18} className="text-emerald-400" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-white truncate">{item.name}</p>
                                <p className="text-[10px] text-slate-400 font-mono">
                                  {item.size ? `${(item.size / (1024 * 1024)).toFixed(1)} MB` : 'Supabase Video'}
                                </p>
                              </div>
                            </button>
                            {isLive ? (
                              <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                                Live
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={syncingSupabaseReels}
                                onClick={() => handlePublishSingleSupabaseVideo(item)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-black text-[10px] font-['Sora'] font-bold shrink-0"
                              >
                                Publish
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* FIREBASE AUTH & GOOGLE DRIVE BACKUP CONNECTION BAR */}
              <div className="mb-6 p-4 rounded-2xl glass-subtle border-[#00cbfe]/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`p-2.5 rounded-xl border ${
                      firebaseUser && !needsDriveAuth && driveAccessToken
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
                        : firebaseUser
                        ? 'bg-[#00cbfe]/15 border-[#00cbfe]/40 text-[#00cbfe]'
                        : 'glass-accent text-[#00cbfe]'
                    }`}
                  >
                    <HardDrive size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white font-['Sora']">
                        Google Drive & Firebase Auth Backup
                      </span>
                      {firebaseUser && !needsDriveAuth && driveAccessToken ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold">
                          Google Connected
                        </span>
                      ) : firebaseUser ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#00cbfe]/15 border border-[#00cbfe]/40 text-[#00cbfe] text-[10px] font-mono font-bold">
                          Firebase Signed In
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-slate-300 text-[10px] font-mono font-bold">
                          Optional Backup
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {firebaseUser
                        ? `Signed in as ${firebaseUser.displayName || firebaseUser.email || 'Google Account'}${
                            driveAccessToken ? ' — Google Drive sync ready.' : ' — reconnect if you want Drive browsing/upload.'
                          }`
                        : 'Optional: sign in with Google if you also want to upload or browse reels from Google Drive.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {(!firebaseUser || needsDriveAuth || !driveAccessToken) && (
                    <GoogleSignInButton
                      onClick={handleConnectGoogleDrive}
                      disabled={isConnectingDrive}
                      label={
                        isConnectingDrive
                          ? 'Connecting...'
                          : firebaseUser
                          ? 'Connect Google Drive'
                          : 'Sign in with Google'
                      }
                    />
                  )}
                  {!needsDriveAuth && driveAccessToken && (
                    <button
                      type="button"
                      onClick={handleLoadDriveVideos}
                      disabled={loadingDriveVideos}
                      className="px-3.5 py-2 rounded-xl glass-pill hover:bg-[#00cbfe]/15 hover:border-[#00cbfe]/60 text-white text-xs font-mono flex items-center gap-1.5 transition-all"
                    >
                      {loadingDriveVideos ? <RefreshCw size={14} className="animate-spin text-[#00cbfe]" /> : <FolderOpen size={14} className="text-[#00cbfe]" />}
                      Browse Drive Reels
                    </button>
                  )}
                  {firebaseUser && (
                    <button
                      type="button"
                      onClick={handleDisconnectGoogleDrive}
                      className="px-3 py-2 rounded-xl glass-pill hover:bg-red-500/15 hover:border-red-400/40 text-slate-300 hover:text-red-300 text-xs font-mono flex items-center gap-1.5 transition-all"
                    >
                      <LogOut size={13} /> Sign Out
                    </button>
                  )}
                </div>
              </div>

              {/* UNPUBLISHED GOOGLE DRIVE VIDEOS SYNC BANNER */}
              {unpublishedDriveVideos.length > 0 && (
                <div className="mb-6 p-4 rounded-2xl bg-[#00cbfe]/10 border border-[#00cbfe]/45 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#00cbfe]/20 border border-[#00cbfe]/40 text-[#00cbfe] shrink-0">
                      <Cloud size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white font-['Sora']">
                        {unpublishedDriveVideos.length} Google Drive video{unpublishedDriveVideos.length > 1 ? 's are' : ' is'} not yet live on your website
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Publish them straight to Firestore so visitors can see and play them immediately.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowDrivePicker(true)}
                      className="px-3.5 py-2 rounded-xl glass-pill hover:bg-white/10 text-slate-200 text-xs font-mono"
                    >
                      Review List
                    </button>
                    <button
                      type="button"
                      disabled={syncingDriveReels}
                      onClick={handleSyncAllDriveReels}
                      className="px-4 py-2 rounded-xl bg-[#00cbfe] hover:bg-sky-300 disabled:opacity-60 text-black text-xs font-['Sora'] font-bold flex items-center gap-1.5 shadow-[0_0_16px_rgba(0,203,254,0.3)]"
                    >
                      <Upload size={14} />
                      {syncingDriveReels
                        ? 'Publishing...'
                        : `Publish All Drive Videos to Website (${unpublishedDriveVideos.length})`}
                    </button>
                  </div>
                </div>
              )}

              {/* GOOGLE DRIVE EXISTING VIDEOS PICKER DRAWER */}
              {showDrivePicker && (
                <div className="mb-6 p-4 rounded-2xl glass-surface-strong border-[#00cbfe]/35 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-mono font-bold text-[#00cbfe] uppercase flex items-center gap-2">
                      <Cloud size={15} /> Select Uploaded Video from Google Drive ({driveVideos.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowDrivePicker(false)}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <X size={14} /> Close
                    </button>
                  </div>
                  {driveVideos.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3">
                      No videos uploaded yet. Upload your first video below!
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-1">
                      {driveVideos.map((item) => {
                        const isLive = publishedDriveIds.has(item.id);
                        return (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-xl glass-subtle border border-white/10 hover:border-[#00cbfe]/50 flex items-center gap-3 transition-all"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectDriveVideo(item)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left"
                            >
                              <img
                                src={getGoogleDriveProxyThumbUrl(item.id)}
                                alt={item.name}
                                onError={(ev) => {
                                  const imgEl = ev.currentTarget as HTMLImageElement;
                                  if (!imgEl.dataset.fallback) {
                                    imgEl.dataset.fallback = '1';
                                    imgEl.src = item.thumbnailUrl;
                                  } else {
                                    imgEl.style.display = 'none';
                                  }
                                }}
                                className="w-12 h-12 rounded-lg object-cover bg-black/50 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-white truncate">{item.name}</p>
                                <p className="text-[10px] text-slate-400 font-mono">
                                  {item.size ? `${(Number(item.size) / (1024 * 1024)).toFixed(1)} MB` : 'Google Drive Video'}
                                </p>
                              </div>
                            </button>
                            {isLive ? (
                              <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                                Live
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={syncingDriveReels}
                                onClick={() => handlePublishSingleDriveVideo(item)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#00cbfe] hover:bg-sky-300 disabled:opacity-50 text-black text-[10px] font-['Sora'] font-bold shrink-0"
                              >
                                Publish
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {reelSuccessMsg && (
                <div className="mb-6 p-4 bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 text-emerald-300 text-xs font-mono rounded-xl animate-fade-in flex items-center justify-between">
                  <span>{reelSuccessMsg}</span>
                  <button type="button" onClick={() => setReelSuccessMsg('')} className="text-emerald-400 hover:text-white font-bold ml-2">✕</button>
                </div>
              )}

              {reelErrorMsg && (
                <div className="mb-6 p-4 bg-red-500/15 backdrop-blur-md border border-red-400/40 text-red-200 text-xs font-mono rounded-xl animate-fade-in flex items-center justify-between">
                  <span>{reelErrorMsg}</span>
                  <button type="button" onClick={() => setReelErrorMsg('')} className="text-red-300 hover:text-white font-bold ml-2">✕</button>
                </div>
              )}

              <form onSubmit={handleCreateReel} className="space-y-5 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 mb-1 font-bold">VIDEO REEL TITLE *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Royal Jaipur Wedding Teaser 4K"
                      value={reelTitle}
                      onChange={(e) => setReelTitle(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1 font-bold">CATEGORY</label>
                    <input
                      type="text"
                      placeholder="e.g. Cinematic Wedding, Pre-Wedding, Shot on iPhone"
                      value={reelCategory}
                      onChange={(e) => setReelCategory(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>
                </div>

                {/* MEDIA UPLOAD BOXES GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 glass-subtle rounded-2xl">
                  {/* 1. SUPABASE STORAGE / GOOGLE DRIVE VIDEO UPLOAD / URL */}
                  <div className="glass-surface rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <label className="block text-[#00cbfe] font-bold mb-1 flex items-center gap-1.5">
                        <Film size={14} /> 1. UPLOAD REEL TO SUPABASE OR PASTE LINK *
                      </label>
                      <p className="text-[10px] text-slate-400 mb-3">
                        Select MP4, WebM, or MOV video file — uploads straight to Supabase Storage & Firestore (with automatic Drive/Host fallback)
                      </p>

                      <div className="space-y-2.5">
                        <label className="cursor-pointer block w-full glass-subtle hover:bg-emerald-500/10 border border-dashed border-emerald-400/50 hover:border-emerald-400 rounded-xl p-3.5 text-center transition-all">
                          <Cloud size={18} className="mx-auto text-emerald-400 mb-1" />
                          <span className="text-[11px] font-bold text-slate-100 block">
                            {uploadingVideoFile
                              ? `Uploading to ${uploadTargetLabel}... ${videoUploadProgress}%`
                              : videoFileName
                              ? `Uploaded: ${videoFileName}`
                              : 'Browse & Upload Video to Supabase'}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5 font-sans">
                            {autoPublishAfterUpload
                              ? 'Publishes straight to your live website once uploaded'
                              : 'Attaches link to form below for manual publish'}
                          </span>
                          {uploadingVideoFile && (
                            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-2">
                              <div
                                className="h-full bg-emerald-400 transition-all duration-200"
                                style={{ width: `${videoUploadProgress}%` }}
                              />
                            </div>
                          )}
                          <input
                            type="file"
                            accept="video/*"
                            disabled={uploadingVideoFile}
                            onChange={handlePrimaryReelVideoUpload}
                            className="hidden"
                          />
                        </label>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          {!needsDriveAuth && driveAccessToken ? (
                            <label className="cursor-pointer text-[#00cbfe] hover:text-sky-300 underline">
                              Upload directly to Google Drive instead
                              <input
                                type="file"
                                accept="video/*"
                                disabled={uploadingVideoFile}
                                onChange={handleVideoFileUpload}
                                className="hidden"
                              />
                            </label>
                          ) : (
                            <button
                              type="button"
                              onClick={handleConnectGoogleDrive}
                              disabled={isConnectingDrive}
                              className="text-amber-300 hover:text-amber-200 underline"
                            >
                              {isConnectingDrive ? 'Connecting Google...' : 'Connect Google Drive backup'}
                            </button>
                          )}

                          <label className="cursor-pointer text-slate-400 hover:text-[#00cbfe] underline">
                            Direct Host Upload
                            <input
                              type="file"
                              accept="video/*"
                              disabled={uploadingVideoFile}
                              onChange={handleDirectServerVideoUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <span className="text-[9px] text-slate-400 block uppercase mb-1">
                        Supabase Storage, Google Drive, or External Video Link (YouTube / Instagram / Vimeo / MP4):
                      </span>
                      <input
                        type="text"
                        placeholder="https://...supabase.co/storage/... or Google Drive / YouTube / MP4 URL"
                        value={reelVideoUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setReelVideoUrl(val);
                          const parsedDriveId = extractGoogleDriveFileId(val);
                          setReelDriveFileId(parsedDriveId || '');
                          setReelStoragePath('');
                          setReelStorageProvider(
                            val.includes('.supabase.co/storage/')
                              ? 'supabase'
                              : val.includes('firebasestorage.googleapis.com')
                              ? 'firebase'
                              : parsedDriveId
                              ? 'google-drive'
                              : val.startsWith('/uploads/')
                              ? 'server'
                              : 'external'
                          );
                        }}
                        className="w-full glass-input text-[10px] rounded-lg px-2.5 py-1.5 text-white outline-none"
                      />
                      {reelDriveFileId ? (
                        <div className="mt-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[10px] text-emerald-300 font-sans">
                            <span>Google Drive video ready ({reelDriveFileId}) — click Publish Video Reel below to post it live.</span>
                            <a
                              href={getGoogleDriveShareUrl(reelDriveFileId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#00cbfe] hover:underline shrink-0"
                            >
                              Open in Drive <ExternalLink size={11} />
                            </a>
                          </div>
                          <div className="rounded-lg overflow-hidden bg-black border border-white/10 max-h-44">
                            <video
                              key={reelDriveFileId}
                              src={getGoogleDriveStreamUrl(reelDriveFileId)}
                              poster={getGoogleDriveThumbnailUrl(reelDriveFileId)}
                              controls
                              muted
                              playsInline
                              className="w-full max-h-44 object-contain"
                            />
                          </div>
                        </div>
                      ) : reelVideoUrl && (reelStorageProvider === 'supabase' || reelStorageProvider === 'firebase') ? (
                        <div className="mt-2.5 space-y-2">
                          <p className="text-[10px] text-emerald-300 font-sans">
                            {reelStorageProvider === 'supabase' ? 'Supabase Storage' : 'Firebase Storage'} video ready — click Publish Video Reel below to post it live.
                          </p>
                          <div className="rounded-lg overflow-hidden bg-black border border-white/10 max-h-44">
                            <video
                              key={reelVideoUrl}
                              src={reelVideoUrl}
                              controls
                              muted
                              playsInline
                              className="w-full max-h-44 object-contain"
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* 2. OPTIONAL AUDIO TRACK MP3 */}
                  <div className="glass-surface rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1 flex items-center gap-1.5">
                        <Music size={14} className="text-[#00cbfe]" /> 2. OPTIONAL AUDIO TRACK (MP3)
                      </label>
                      <p className="text-[10px] text-slate-400 mb-3">
                        Select background MP3 audio track if separate
                      </p>

                      <label className="cursor-pointer block w-full glass-subtle hover:bg-[#00cbfe]/10 border border-dashed border-white/20 hover:border-[#00cbfe] rounded-xl p-3 text-center transition-all">
                        <Upload size={18} className="mx-auto text-slate-400 mb-1" />
                        <span className="text-[11px] font-bold text-slate-200 block">
                          {uploadingAudioFile
                            ? 'Uploading audio...'
                            : audioFileName
                            ? `Uploaded: ${audioFileName}`
                            : 'Browse MP3 Audio File'}
                        </span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={handleAudioFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="mt-3">
                      <span className="text-[9px] text-slate-400 block uppercase mb-1">Or Paste Audio URL:</span>
                      <input
                        type="text"
                        placeholder="https://.../audio.mp3"
                        value={reelAudioUrl}
                        onChange={(e) => setReelAudioUrl(e.target.value)}
                        className="w-full glass-input text-[10px] rounded-lg px-2.5 py-1.5 text-white outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-300 font-bold">TAGS (COMMA SEPARATED)</label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!reelTags.includes('Shot on iPhone')) {
                          setReelTags(reelTags ? `${reelTags}, Shot on iPhone` : 'Shot on iPhone');
                        }
                      }}
                      className="text-[10px] glass-accent text-[#00cbfe] hover:bg-[#00cbfe] hover:text-black font-bold px-2.5 py-1 rounded-md transition-all flex items-center gap-1"
                    >
                      <span>📱</span> + Add 'Shot on iPhone' Tag
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Royal, Cinema, Shot on iPhone, 4K"
                    value={reelTags}
                    onChange={(e) => setReelTags(e.target.value)}
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-mono text-[#00cbfe] font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoPublishAfterUpload}
                      onChange={(e) => setAutoPublishAfterUpload(e.target.checked)}
                      className="w-4 h-4 accent-[#00cbfe] rounded cursor-pointer"
                    />
                    Auto-publish to live website immediately after upload finishes
                  </label>
                  <label className="flex items-center gap-2 text-xs font-mono text-amber-400 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reelIsPinned}
                      onChange={(e) => setReelIsPinned(e.target.checked)}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                    <Pin size={14} className="fill-current" />
                    Pin this Reel to Top of Website Showcase
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={uploadingReel || uploadingVideoFile || uploadingAudioFile}
                  className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 disabled:opacity-60 text-black font-['Sora'] font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center gap-2"
                >
                  <Upload size={14} />{' '}
                  {uploadingVideoFile
                    ? `UPLOADING TO ${uploadTargetLabel.toUpperCase()} (${videoUploadProgress}%)...`
                    : uploadingAudioFile
                    ? 'UPLOADING AUDIO...'
                    : uploadingReel
                    ? 'PUBLISHING REEL...'
                    : 'PUBLISH VIDEO REEL'}
                </button>
              </form>
            </div>

            {/* PUBLISHED VIDEO REELS LIST */}
            <div>
              <h4 className="text-base font-bold text-white font-['Sora'] mb-4 flex items-center gap-2">
                <Film size={16} className="text-[#00cbfe]" /> Published Video Reels ({reels.length})
              </h4>

              {reels.length === 0 ? (
                <div className="glass-surface rounded-2xl p-8 text-center text-slate-400 font-mono text-xs">
                  No video reels published yet. Use the form above to post your first video reel!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {reels.map((reel) => {
                    const cardDriveId = reel.driveFileId || extractGoogleDriveFileId(reel.videoUrl);
                    const isExternalEmbed = Boolean(
                      cardDriveId ||
                        (reel.videoUrl && /youtube\.com|youtu\.be|vimeo\.com|instagram\.com|drive\.google\.com/i.test(reel.videoUrl))
                    );

                    return (
                      <div key={reel.id} className="glass-surface rounded-2xl overflow-hidden p-4 flex flex-col justify-between group">
                        <div>
                          <div className="relative aspect-[9/16] glass-subtle rounded-xl overflow-hidden mb-3">
                            {reel.videoUrl && !isExternalEmbed ? (
                              <video
                                src={reel.videoUrl}
                                muted
                                playsInline
                                controls
                                preload="metadata"
                                className="w-full h-full object-cover bg-black/60"
                              />
                            ) : cardDriveId ? (
                              <div className="relative w-full h-full bg-gradient-to-br from-[#0e1a20] via-[#0c1220] to-[#050810]">
                                <video
                                  src={getGoogleDriveStreamUrl(cardDriveId)}
                                  poster={getGoogleDriveProxyThumbUrl(cardDriveId)}
                                  muted
                                  playsInline
                                  controls
                                  preload="metadata"
                                  className="w-full h-full object-cover bg-black/60"
                                />
                                <a
                                  href={getGoogleDriveShareUrl(cardDriveId)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 bg-black/75 hover:bg-black text-[#00cbfe] text-[9px] font-mono px-2 py-1 rounded-md border border-white/15"
                                  title="Open in Google Drive"
                                >
                                  <ExternalLink size={10} /> Drive
                                </a>
                              </div>
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#0e1a20] via-[#0c1220] to-[#050810]">
                                <Film className="w-8 h-8 text-[#00cbfe] mb-1" />
                                <span className="text-[10px] text-slate-400 font-mono text-center">
                                  {reel.videoUrl ? 'External Reel Link' : 'Audio Reel'}
                                </span>
                              </div>
                            )}
                            <div className="absolute top-2 left-2 flex flex-col gap-1 items-start z-10 pointer-events-none">
                              <span className="glass-pill px-2 py-0.5 rounded text-[9px] font-mono text-[#00cbfe]">
                                {reel.category}
                              </span>
                              {reel.isPinned && (
                                <span className="bg-amber-500 text-black px-2 py-0.5 rounded text-[9px] font-mono font-bold flex items-center gap-1 shadow-[0_0_10px_rgba(245,158,11,0.5)]">
                                  <Pin size={10} className="fill-current" /> Pinned Top
                                </span>
                              )}
                            </div>
                          </div>
                          <h4 className="font-bold text-white text-sm font-['Sora'] mb-1 line-clamp-1">{reel.title}</h4>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-white/10">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-slate-400">
                              {reel.duration || '0:30'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[9px] font-mono text-[#00cbfe]/90 uppercase">
                              {reel.storageProvider === 'supabase' || reel.videoUrl?.includes('.supabase.co/storage/')
                                ? 'Supabase'
                                : reel.storageProvider === 'firebase' || reel.videoUrl?.includes('firebasestorage.googleapis.com')
                                ? 'Firebase'
                                : cardDriveId || reel.storageProvider === 'google-drive'
                                ? 'Drive'
                                : reel.storageProvider === 'server'
                                ? 'Host'
                                : 'Link'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onTogglePinReel && onTogglePinReel(reel.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono flex items-center gap-1 transition-all ${
                                reel.isPinned
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/45 hover:bg-amber-500/30'
                                  : 'glass-pill text-slate-300 hover:text-white'
                              }`}
                              title={reel.isPinned ? 'Unpin from Top' : 'Pin to Top of Website'}
                            >
                              <Pin size={11} className={reel.isPinned ? 'fill-current text-amber-400' : ''} />
                              <span>{reel.isPinned ? 'Pinned' : 'Pin Top'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setReelPendingDelete(reel)}
                              className="p-2 glass-pill hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-lg transition-colors"
                              title="Delete Video Reel"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SERVICE PACKAGES TAB */}
        {activeTab === 'packages' && (
          <div className="space-y-8 animate-fade-in">
            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <h3 className="text-xl font-bold font-['Sora'] text-white mb-6 flex items-center gap-2">
                <DollarSign className="text-[#00cbfe]" /> Add New Service Package
              </h3>

              <form onSubmit={handleCreatePackage} className="space-y-4 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-300 mb-1">PACKAGE NAME *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Royal Heritage Wedding"
                      value={pkgName}
                      onChange={(e) => setPkgName(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">CATEGORY</label>
                    <select
                      value={pkgCategory}
                      onChange={(e) => setPkgCategory(e.target.value as any)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    >
                      <option value="WEDDING">WEDDING</option>
                      <option value="OUTDOOR">OUTDOOR</option>
                      <option value="ROYAL">ROYAL</option>
                      <option value="COMMERCIAL">COMMERCIAL</option>
                      <option value="EVENT">EVENT</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[#00cbfe] mb-1 font-bold">BASE PRICE (INR ₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="125000"
                      value={pkgPrice}
                      onChange={(e) => setPkgPrice(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">DESCRIPTION</label>
                  <input
                    type="text"
                    placeholder="Package summary..."
                    value={pkgDesc}
                    onChange={(e) => setPkgDesc(e.target.value)}
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">INCLUDED FEATURES (ONE PER LINE)</label>
                  <textarea
                    rows={3}
                    value={pkgFeatures}
                    onChange={(e) => setPkgFeatures(e.target.value)}
                    className="w-full glass-input rounded-xl p-3 text-white outline-none font-sans"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingPkg}
                  className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-['Sora'] font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center gap-2"
                >
                  <Plus size={14} /> {creatingPkg ? 'CREATING...' : 'PUBLISH PACKAGE'}
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {packages.map((pkg) => (
                <div key={pkg.id} className="glass-surface rounded-2xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="px-2.5 py-0.5 rounded glass-pill text-[#00cbfe] font-mono text-[10px] font-bold">
                        {pkg.category}
                      </span>
                      <button onClick={() => onDeletePackage(pkg.id)} className="text-slate-400 hover:text-red-400">
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <h4 className="text-lg font-bold text-white font-['Sora'] mb-1">{pkg.name}</h4>
                    <p className="text-2xl font-bold font-mono text-[#00cbfe] mb-4">₹{pkg.basePrice.toLocaleString('en-IN')}</p>
                    <ul className="text-xs text-slate-300 space-y-1 mb-4 font-sans">
                      {pkg.features.map((f, i) => (
                        <li key={i}>• {f}</li>
                      ))}
                    </ul>
                  </div>

                  <span className="text-[10px] font-mono text-emerald-400 uppercase">Status: Active on Site</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WHY CHOOSE US EDITING TAB */}
        {activeTab === 'why-us' && (
          <div className="space-y-8 animate-fade-in">
            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <h3 className="text-xl font-bold font-heading text-white mb-2 flex items-center gap-2">
                <ShieldCheck className="text-[#00cbfe]" /> Manage "Why Choose ICLICKS" Feature Pillars
              </h3>
              <p className="text-xs text-slate-400 font-sans mb-6">
                Add, customize, and edit the value propositions, technology badges, and cinematic showcase pillars displayed on the main landing page.
              </p>

              {pillarMsg && (
                <div className="mb-6 p-4 bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 text-emerald-200 text-xs font-mono rounded-xl flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" /> {pillarMsg}
                </div>
              )}

              <form onSubmit={handleCreatePillar} className="space-y-4 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-300 mb-1">FEATURE TITLE *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Shot on iPhone ProRes & Log"
                      value={pillarTitle}
                      onChange={(e) => setPillarTitle(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">TAGLINE / SUBHEADER</label>
                    <input
                      type="text"
                      placeholder="e.g. ULTRA-MOBILE CINEMATIC REELS"
                      value={pillarTagline}
                      onChange={(e) => setPillarTagline(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">BADGE LABEL TEXT</label>
                    <input
                      type="text"
                      placeholder="e.g. iPhone Certified Workflow"
                      value={pillarBadgeText}
                      onChange={(e) => setPillarBadgeText(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">ICON CATEGORY</label>
                    <select
                      value={pillarIconType}
                      onChange={(e) => setPillarIconType(e.target.value as any)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    >
                      <option value="iphone">📱 iPhone / Mobile Cinema</option>
                      <option value="film">🎬 Cinema Film Rig</option>
                      <option value="wand">🪄 DaVinci Color Grading</option>
                      <option value="sparkles">✨ Cultural Luxury / Sparkles</option>
                      <option value="camera">📷 High-Res Camera</option>
                      <option value="award">🏆 Award / Quality</option>
                      <option value="compass">🧭 Creative Direction</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-slate-300 mb-1">COVER IMAGE URL (OPTIONAL)</label>
                    <input
                      type="url"
                      placeholder="Optional image URL"
                      value={pillarImage}
                      onChange={(e) => setPillarImage(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">FULL PILLAR DESCRIPTION *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe how ICLICKS executes this feature for clients..."
                    value={pillarDescription}
                    onChange={(e) => setPillarDescription(e.target.value)}
                    className="w-full glass-input rounded-xl p-3 text-white outline-none font-sans"
                  />
                </div>

                <button
                  type="submit"
                  disabled={addingPillar}
                  className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center gap-2"
                >
                  <Plus size={14} /> {addingPillar ? 'PUBLISHING...' : 'PUBLISH FEATURE PILLAR'}
                </button>
              </form>
            </div>

            {/* Current Pillars Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {whyChoosePillars.map((pillar, idx) => (
                <div
                  key={pillar.id || idx}
                  className="glass-surface rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <span className="px-2.5 py-1 rounded-full glass-accent text-[#00cbfe] font-mono text-[10px] font-bold uppercase">
                        {pillar.tagline}
                      </span>
                      {onDeleteWhyChoosePillar && (
                        <button
                          onClick={() => onDeleteWhyChoosePillar(pillar.id)}
                          className="p-1.5 glass-pill hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-lg transition-colors"
                          title="Delete Pillar"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    <h4 className="text-lg font-bold text-white font-heading mb-2">{pillar.title}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans mb-4">{pillar.description}</p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center">
                    <span className="text-[10px] font-mono text-white glass-pill px-2.5 py-1 rounded">
                      {pillar.badgeText || 'iCLICKS Quality'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CLIENT REVIEWS MANAGEMENT TAB */}
        {activeTab === 'reviews' && (
          <div className="space-y-8 animate-fade-in">
            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-xl font-bold font-heading text-white mb-1 flex items-center gap-2">
                    <Star className="text-[#00cbfe]" /> {editingReviewId ? 'Edit Client Review' : 'Add Client Testimonial'}
                  </h3>
                  <p className="text-xs text-slate-400 font-sans">
                    Store verified client quotes in Firestore (`client_reviews`) and control which testimonials appear on the public website.
                  </p>
                </div>

                {editingReviewId && (
                  <button
                    type="button"
                    onClick={resetReviewForm}
                    className="px-4 py-2 glass-pill text-slate-300 text-xs font-mono rounded-xl transition-colors"
                  >
                    Cancel Editing
                  </button>
                )}
              </div>

              {reviewMsg && (
                <div className="mb-6 p-4 bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 text-emerald-200 text-xs font-mono rounded-xl flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" /> {reviewMsg}
                </div>
              )}

              {reviewErrorMsg && (
                <div className="mb-6 p-4 bg-red-500/15 backdrop-blur-md border border-red-400/40 text-red-200 text-xs font-mono rounded-xl">
                  {reviewErrorMsg}
                </div>
              )}

              <form onSubmit={handleSaveReview} className="space-y-5 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-slate-300 mb-1">CLIENT NAME *</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="e.g. Riya & Kabir Mehta"
                      value={reviewClientName}
                      onChange={(e) => setReviewClientName(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">EVENT / SHOOT TYPE *</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="e.g. Cinematic Wedding"
                      value={reviewEventType}
                      onChange={(e) => setReviewEventType(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">CITY *</label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      placeholder="e.g. Udaipur"
                      value={reviewCity}
                      onChange={(e) => setReviewCity(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">EVENT DATE / MONTH</label>
                    <input
                      type="text"
                      maxLength={40}
                      placeholder="e.g. Feb 2026"
                      value={reviewEventDate}
                      onChange={(e) => setReviewEventDate(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none font-sans"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-slate-300 mb-1">PACKAGE OR DELIVERABLE (OPTIONAL)</label>
                    <input
                      type="text"
                      maxLength={100}
                      placeholder="e.g. 3-Day Wedding Film & Same-Day Reels"
                      value={reviewService}
                      onChange={(e) => setReviewService(e.target.value)}
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1.5">STAR RATING *</label>
                    <div className="flex items-center gap-2 glass-subtle rounded-xl px-4 py-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-1 transition-transform hover:scale-110"
                          aria-label={`Set rating to ${star} stars`}
                        >
                          <Star
                            size={18}
                            className={
                              star <= reviewRating
                                ? 'fill-[#00cbfe] text-[#00cbfe]'
                                : 'text-slate-600'
                            }
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-sans text-slate-300 tabular-nums">
                        {reviewRating} / 5
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">CLIENT TESTIMONIAL QUOTE *</label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    maxLength={1200}
                    placeholder="Write the client's exact words about their film, reels, or coverage experience..."
                    value={reviewQuote}
                    onChange={(e) => setReviewQuote(e.target.value)}
                    className="w-full glass-input rounded-xl p-3 text-white outline-none font-sans text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex flex-wrap items-center gap-6 font-sans text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reviewPublished}
                        onChange={(e) => setReviewPublished(e.target.checked)}
                        className="accent-[#00cbfe] w-4 h-4 rounded"
                      />
                      <span>Publish on Public Website</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reviewFeatured}
                        onChange={(e) => setReviewFeatured(e.target.checked)}
                        className="accent-[#00cbfe] w-4 h-4 rounded"
                      />
                      <span>Highlight as Featured Story</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingReview}
                    className="px-6 py-3 bg-[#00cbfe] hover:bg-sky-400 text-black font-heading font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center gap-2"
                  >
                    <Plus size={14} />
                    {savingReview
                      ? 'SAVING...'
                      : editingReviewId
                      ? 'UPDATE REVIEW'
                      : 'SAVE CLIENT REVIEW'}
                  </button>
                </div>
              </form>
            </div>

            {/* Search & Filter Controls */}
            <div className="glass-surface rounded-2xl p-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search reviews by client, city, event, or quote..."
                    value={reviewSearchQuery}
                    onChange={(e) => setReviewSearchQuery(e.target.value)}
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none font-sans"
                  />
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px]">
                  {(['ALL', 'PUBLISHED', 'HIDDEN'] as const).map((filterKey) => (
                    <button
                      key={filterKey}
                      type="button"
                      onClick={() => setReviewFilterStatus(filterKey)}
                      className={`px-3.5 py-2 rounded-xl border transition-all ${
                        reviewFilterStatus === filterKey
                          ? 'bg-[#00cbfe] text-black font-bold border-[#00cbfe]'
                          : 'glass-pill text-slate-300 hover:text-white'
                      }`}
                    >
                      {filterKey}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const filteredReviews = clientReviews.filter((rev) => {
                  const matchesStatus =
                    reviewFilterStatus === 'ALL' ||
                    (reviewFilterStatus === 'PUBLISHED' && rev.isPublished !== false) ||
                    (reviewFilterStatus === 'HIDDEN' && rev.isPublished === false);
                  const q = reviewSearchQuery.trim().toLowerCase();
                  const matchesQuery =
                    !q ||
                    rev.clientName.toLowerCase().includes(q) ||
                    rev.city.toLowerCase().includes(q) ||
                    rev.eventType.toLowerCase().includes(q) ||
                    rev.quote.toLowerCase().includes(q);
                  return matchesStatus && matchesQuery;
                });

                if (filteredReviews.length === 0) {
                  return (
                    <div className="py-12 text-center glass-subtle border border-dashed border-white/15 rounded-2xl">
                      <Quote className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                      <p className="text-sm font-heading font-semibold text-slate-300">
                        {clientReviews.length === 0
                          ? 'No client reviews saved yet.'
                          : 'No reviews match your current search or filter.'}
                      </p>
                      <p className="text-xs text-slate-400 font-sans mt-1">
                        Add your first client testimonial above to publish it on the live website.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {filteredReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className={`glass-subtle rounded-2xl p-6 flex flex-col justify-between transition-all ${
                          rev.isPublished === false
                            ? 'opacity-70'
                            : rev.featured
                            ? 'border-[#00cbfe]/50'
                            : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  size={14}
                                  className={
                                    star <= (rev.rating || 5)
                                      ? 'fill-[#00cbfe] text-[#00cbfe]'
                                      : 'text-slate-600'
                                  }
                                />
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {rev.featured && (
                                <span className="px-2 py-0.5 rounded glass-accent text-[#00cbfe] font-mono text-[10px] font-bold">
                                  FEATURED
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                                  rev.isPublished === false
                                    ? 'glass-pill text-slate-400'
                                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                                }`}
                              >
                                {rev.isPublished === false ? 'HIDDEN' : 'LIVE'}
                              </span>
                            </div>
                          </div>

                          <p className="text-sm text-slate-200 font-sans leading-relaxed mb-4">
                            “{rev.quote}”
                          </p>
                        </div>

                        <div>
                          <div className="pb-4 mb-4 border-b border-white/10">
                            <p className="font-heading font-bold text-white text-base">{rev.clientName}</p>
                            <p className="text-xs text-slate-400 font-sans mt-0.5">
                              {rev.eventType} · {rev.city}
                              {rev.eventDate ? ` · ${rev.eventDate}` : ''}
                            </p>
                            {rev.packageOrService && (
                              <p className="text-xs text-[#00cbfe] font-sans mt-1">{rev.packageOrService}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                            <div className="flex items-center gap-2">
                              {onUpdateReview && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateReview({ ...rev, isPublished: rev.isPublished === false })}
                                  className="px-3 py-1.5 rounded-lg glass-pill text-slate-200 flex items-center gap-1.5 transition-colors"
                                >
                                  {rev.isPublished === false ? <Eye size={13} /> : <EyeOff size={13} />}
                                  {rev.isPublished === false ? 'Publish' : 'Hide'}
                                </button>
                              )}
                              {onUpdateReview && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateReview({ ...rev, featured: !rev.featured })}
                                  className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-colors ${
                                    rev.featured
                                      ? 'glass-accent text-[#00cbfe]'
                                      : 'glass-pill text-slate-200'
                                  }`}
                                >
                                  <Star size={13} /> {rev.featured ? 'Unfeature' : 'Feature'}
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEditReview(rev)}
                                className="px-3 py-1.5 rounded-lg glass-pill text-slate-200 flex items-center gap-1.5 transition-colors"
                              >
                                <Edit3 size={13} /> Edit
                              </button>
                              {onDeleteReview && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteReview(rev.id)}
                                  className="p-1.5 rounded-lg glass-pill hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                                  title="Delete Review"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* BOOKINGS & SLOT DISPATCHER TAB */}
        {activeTab === 'bookings' && (
          <div className="space-y-8 animate-fade-in">
            {/* GOOGLE SHEETS BOOKINGS & OPERATIONS SYNC CARD */}
            <div className="glass-surface-strong border border-[#00cbfe]/35 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <FileSpreadsheet size={22} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold font-['Sora'] text-white">
                        Google Sheets Booking Sync
                      </h4>
                      {!needsDriveAuth && driveAccessToken ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold">
                          Google Connected
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold">
                          Sign-in Required
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 font-sans mt-1 leading-relaxed">
                      Save all bookings, shoot descriptions, cities, assigned crew slots, packages, and client reviews into an organized multi-tab Google Sheet.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {needsDriveAuth || !driveAccessToken ? (
                    <GoogleSignInButton
                      onClick={handleConnectGoogleDrive}
                      disabled={isConnectingDrive}
                      label={isConnectingDrive ? 'Connecting...' : 'Sign in with Google'}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleOpenSheetsSyncConfirm}
                        disabled={syncingSheets}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-heading font-bold text-xs flex items-center gap-2 shadow-[0_0_18px_rgba(16,185,129,0.3)] transition-all disabled:opacity-50"
                      >
                        <FileSpreadsheet size={15} />
                        {syncingSheets ? 'Saving...' : 'Save Bookings to Google Sheets'}
                      </button>

                      {(lastSheetsSyncResult?.spreadsheetUrl || socials?.googleSheetUrl) && (
                        <a
                          href={lastSheetsSyncResult?.spreadsheetUrl || socials?.googleSheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2.5 rounded-xl glass-pill hover:border-[#00cbfe]/60 text-[#00cbfe] text-xs font-mono font-bold flex items-center gap-1.5 transition-all"
                        >
                          Open Google Sheet <ExternalLink size={13} />
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>

              {!needsDriveAuth && driveAccessToken && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-1 uppercase">
                      Target Google Sheet URL or ID (leave blank to auto-create &ldquo;iCLICKS Bookings &amp; Data&rdquo;)
                    </label>
                    <input
                      type="text"
                      value={sheetInputId}
                      onChange={(e) => setSheetInputId(e.target.value)}
                      placeholder="Paste existing Google Sheet link or ID (optional)..."
                      className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white font-mono"
                    />
                  </div>
                  <div className="flex flex-col justify-end text-[11px] font-mono text-slate-300">
                    <span>
                      Records queued: <strong className="text-white">{bookings.length}</strong> Bookings ·{' '}
                      <strong className="text-white">{slots.length}</strong> Assigned Slots ·{' '}
                      <strong className="text-white">{packages.length}</strong> Packages
                    </span>
                    {(lastSheetsSyncResult?.syncedAt || socials?.googleSheetLastSyncedAt) && (
                      <span className="text-emerald-400 mt-1">
                        Last synced:{' '}
                        {new Date(
                          lastSheetsSyncResult?.syncedAt || socials?.googleSheetLastSyncedAt || ''
                        ).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {sheetsSyncMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-sans flex items-center justify-between gap-3">
                  <span>{sheetsSyncMsg}</span>
                  {(lastSheetsSyncResult?.spreadsheetUrl || socials?.googleSheetUrl) && (
                    <a
                      href={lastSheetsSyncResult?.spreadsheetUrl || socials?.googleSheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-300 hover:underline font-bold shrink-0 inline-flex items-center gap-1"
                    >
                      View Sheet <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}

              {sheetsErrorMsg && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-sans">
                  {sheetsErrorMsg}
                </div>
              )}
            </div>

            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                <h3 className="text-xl font-bold font-['Sora'] text-white flex items-center gap-2">
                  <Calendar className="text-[#00cbfe]" /> Customer Bookings & Slot Dispatcher
                </h3>
                <div className="w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="Search bookings..."
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    className="w-full glass-input text-xs rounded-xl px-4 py-2.5 text-white outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b border-white/10 text-[#00cbfe]">
                    <tr>
                      <th className="pb-3 uppercase">ID</th>
                      <th className="pb-3 uppercase">CLIENT NAME</th>
                      <th className="pb-3 uppercase">EVENT DETAILS</th>
                      <th className="pb-3 uppercase">CITY & DATE</th>
                      <th className="pb-3 uppercase">CALL WINDOW</th>
                      <th className="pb-3 uppercase">WHATSAPP ALERT</th>
                      <th className="pb-3 uppercase">ASSIGNED TEAM</th>
                      <th className="pb-3 uppercase text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {bookings
                      .filter((b) =>
                        bookingSearch === '' ||
                        b.fullName.toLowerCase().includes(bookingSearch.toLowerCase()) ||
                        b.id.toLowerCase().includes(bookingSearch.toLowerCase()) ||
                        b.city.toLowerCase().includes(bookingSearch.toLowerCase()) ||
                        (b.assignedTeamMemberName || '').toLowerCase().includes(bookingSearch.toLowerCase())
                      )
                      .map((b) => (
                      <tr key={b.id} className="hover:bg-white/[0.04]">
                        <td className="py-4 font-bold text-white">{b.id}</td>
                        <td className="py-4">
                          <span className="font-bold text-white block">{b.fullName}</span>
                          <span className="text-slate-400 text-[10px]">{b.contactNumber}</span>
                        </td>
                        <td className="py-4 text-[#00cbfe] font-bold">{b.eventType}</td>
                        <td className="py-4 text-slate-300">
                          {b.city} • {b.eventDate}
                        </td>
                        <td className="py-4 text-slate-300">{b.preferredCallTime}</td>
                        <td className="py-4">
                          {(() => {
                            const adminDigits = (socials?.whatsapp || '919876543210').replace(/[^0-9]/g, '');
                            const normalizedAdmin = adminDigits.length === 10 ? `91${adminDigits}` : adminDigits;
                            const fallbackUrl = `https://wa.me/${normalizedAdmin}?text=${encodeURIComponent(
                              `New Booking #${b.id}: ${b.fullName} (${b.contactNumber}) - ${b.eventType} in ${b.city} on ${b.eventDate}. Location: ${b.location}`
                            )}`;
                            const safeUrl =
                              b.whatsappAlertUrl && b.whatsappAlertUrl.startsWith('https://wa.me/')
                                ? b.whatsappAlertUrl
                                : fallbackUrl;
                            return (
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    b.whatsappAlertStatus === 'SENT'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'glass-pill text-slate-300'
                                  }`}
                                >
                                  {b.whatsappAlertStatus === 'SENT' ? 'Sent' : 'Ready'}
                                </span>
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-black rounded-lg transition-colors"
                                  title="Open / Send Booking Alert on WhatsApp"
                                >
                                  <MessageCircle size={13} />
                                </a>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-4">
                          {b.assignedTeamMemberName ? (
                            <span className="px-2 py-1 rounded glass-accent text-[#00cbfe] font-bold">
                              {b.assignedTeamMemberName}
                            </span>
                          ) : (
                            <span className="text-amber-400 font-bold">Unassigned</span>
                          )}
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelectedBookingId(b.id)}
                              className="px-3 py-1.5 bg-[#00cbfe] text-black font-bold uppercase rounded-lg hover:bg-sky-400 transition-colors text-[11px]"
                            >
                              Assign Slot
                            </button>
                            {onDeleteBooking && (
                              <button
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete booking log #${b.id} (${b.fullName})?`)) {
                                    onDeleteBooking(b.id);
                                  }
                                }}
                                className="p-1.5 glass-pill hover:bg-red-500/25 text-red-300 hover:text-white border-red-400/35 rounded-lg transition-all"
                                title="Delete Booking Log"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Assign Slot Box */}
            {selectedBookingId && (
              <div className="glass-surface-strong border-2 border-[#00cbfe]/60 rounded-2xl p-6 animate-fade-in">
                <h4 className="text-lg font-bold font-['Sora'] text-white mb-4">
                  Dispatch Slot Timing for Booking Reference #{selectedBookingId}
                </h4>

                <form onSubmit={handleAssignSlotSubmit} className="space-y-4 font-mono text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-slate-300 mb-1">SELECT TEAM MEMBER</label>
                      <select
                        value={assignTeamMemberId}
                        onChange={(e) => setAssignTeamMemberId(e.target.value)}
                        className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                      >
                        {teamMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.id}) — {m.role}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">SLOT TIME WINDOW</label>
                      <input
                        type="text"
                        value={assignSlotTime}
                        onChange={(e) => setAssignSlotTime(e.target.value)}
                        placeholder="09:00 AM - 11:30 AM"
                        className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">ASSIGNED EQUIPMENT</label>
                      <input
                        type="text"
                        value={assignEquipment}
                        onChange={(e) => setAssignEquipment(e.target.value)}
                        placeholder="iPhone 16 Pro Max + Gimbal Stabilizer"
                        className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">ADMIN SPECIAL INSTRUCTIONS</label>
                    <input
                      type="text"
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      placeholder="Royal entrance focus..."
                      className="w-full glass-input rounded-xl px-4 py-2.5 text-white outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBookingId(null)}
                      className="px-4 py-2 rounded-xl glass-pill text-slate-200 font-bold uppercase"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={assigningSlot}
                      className="px-6 py-2 bg-[#00cbfe] text-black font-bold uppercase rounded-xl shadow-lg"
                    >
                      {assigningSlot ? 'Dispatching...' : 'Dispatch Slot to Team Schedule'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* SEPARATE ASSIGNED SLOTS LOG TAB */}
        {activeTab === 'assigned-slots' && (
          <div className="space-y-8 animate-fade-in">
            {/* Header & KPI Metrics */}
            <div className="glass-surface border-[#00cbfe]/30 rounded-2xl p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-2xl font-bold font-heading text-white flex items-center gap-2">
                    <Clock className="text-[#00cbfe]" /> Assigned Slots Log & Dispatch Master
                  </h3>
                  <p className="text-xs text-slate-400 font-sans mt-1">
                    Complete historical log of all dispatched shoots, assigned team cinematographers, allocated gear, and production status updates.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('bookings')}
                  className="px-4 py-2 glass-accent hover:bg-[#00cbfe] text-[#00cbfe] hover:text-black rounded-xl text-xs font-mono font-bold uppercase transition-all flex items-center gap-1.5 self-start md:self-auto"
                >
                  <Plus size={14} /> Dispatch New Slot from Bookings
                </button>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6 font-mono text-xs">
                <div className="glass-subtle rounded-xl p-4">
                  <span className="text-slate-400 block text-[10px] uppercase">TOTAL DISPATCHED SLOTS</span>
                  <span className="text-2xl font-bold text-white mt-1 block">{slots.length}</span>
                </div>
                <div className="glass-subtle border-amber-400/25 rounded-xl p-4">
                  <span className="text-amber-400 block text-[10px] uppercase">ACTIVE ON FIELD (SHOOTING/EN ROUTE)</span>
                  <span className="text-2xl font-bold text-amber-400 mt-1 block">
                    {slots.filter((s) => s.status === 'Shooting' || s.status === 'En Route').length}
                  </span>
                </div>
                <div className="glass-subtle border-purple-400/25 rounded-xl p-4">
                  <span className="text-purple-400 block text-[10px] uppercase">POST-PRODUCTION</span>
                  <span className="text-2xl font-bold text-purple-400 mt-1 block">
                    {slots.filter((s) => s.status === 'Post-Production').length}
                  </span>
                </div>
                <div className="glass-subtle border-emerald-400/25 rounded-xl p-4">
                  <span className="text-emerald-400 block text-[10px] uppercase">COMPLETED SHOOTS</span>
                  <span className="text-2xl font-bold text-emerald-400 mt-1 block">
                    {slots.filter((s) => s.status === 'Completed').length}
                  </span>
                </div>
              </div>

              {/* Search & Status Filters */}
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between border-t border-white/10 pt-6">
                <div className="relative w-full md:w-80">
                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by Client, Team, Slot ID, City..."
                    value={slotSearchQuery}
                    onChange={(e) => setSlotSearchQuery(e.target.value)}
                    className="w-full glass-input rounded-xl pl-9 pr-4 py-2 text-xs text-white outline-none font-mono"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto font-mono text-[11px]">
                  <span className="text-slate-400 flex items-center gap-1 mr-1">
                    <Filter size={12} /> FILTER:
                  </span>
                  {['ALL', 'Assigned', 'En Route', 'Shooting', 'Post-Production', 'Completed'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setSlotStatusFilter(status)}
                      className={`px-3 py-1 rounded-lg border transition-all ${
                        slotStatusFilter === status
                          ? 'bg-[#00cbfe] text-black font-bold border-[#00cbfe]'
                          : 'glass-pill text-slate-300 hover:text-white'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Assigned Slots Detailed Table Log */}
            <div className="glass-surface rounded-2xl p-6">
              {(() => {
                const filteredSlots = slots.filter((slot) => {
                  const matchesStatus = slotStatusFilter === 'ALL' || slot.status === slotStatusFilter;
                  const query = slotSearchQuery.toLowerCase();
                  const matchesQuery =
                    !query ||
                    slot.id.toLowerCase().includes(query) ||
                    slot.bookingId.toLowerCase().includes(query) ||
                    slot.clientName.toLowerCase().includes(query) ||
                    slot.teamMemberName.toLowerCase().includes(query) ||
                    slot.city.toLowerCase().includes(query) ||
                    slot.eventType.toLowerCase().includes(query);
                  return matchesStatus && matchesQuery;
                });

                if (filteredSlots.length === 0) {
                  return (
                    <div className="text-center py-16 px-4 font-mono">
                      <Clock className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <h4 className="text-lg font-bold text-slate-200">No Assigned Slots Found</h4>
                      <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 mb-6 font-sans">
                        {slots.length === 0
                          ? 'No customer bookings have been dispatched to team slots yet. Go to the Bookings tab to assign team members.'
                          : 'No assigned slots match your search filter.'}
                      </p>
                      {slots.length === 0 && (
                        <button
                          onClick={() => setActiveTab('bookings')}
                          className="px-5 py-2.5 bg-[#00cbfe] text-black font-heading font-bold text-xs uppercase rounded-xl shadow-lg hover:bg-sky-400 transition-colors"
                        >
                          Go to Bookings to Assign Slot →
                        </button>
                      )}
                    </div>
                  );
                }

                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="border-b border-white/10 text-[#00cbfe]">
                        <tr>
                          <th className="pb-3 uppercase">SLOT ID</th>
                          <th className="pb-3 uppercase">CLIENT DETAILS</th>
                          <th className="pb-3 uppercase">EVENT & VENUE</th>
                          <th className="pb-3 uppercase">TIME WINDOW</th>
                          <th className="pb-3 uppercase">ASSIGNED TEAM</th>
                          <th className="pb-3 uppercase">GEAR & NOTES</th>
                          <th className="pb-3 uppercase">STATUS LOG</th>
                          <th className="pb-3 uppercase text-right">ACTION</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {filteredSlots.map((slot) => {
                          const getStatusStyle = (st: string) => {
                            switch (st) {
                              case 'Assigned':
                                return 'bg-blue-500/15 text-blue-300 border-blue-400/35';
                              case 'En Route':
                                return 'bg-amber-500/15 text-amber-300 border-amber-400/35';
                              case 'Shooting':
                                return 'bg-red-500/20 text-red-300 border-red-400/40 animate-pulse';
                              case 'Post-Production':
                                return 'bg-purple-500/15 text-purple-300 border-purple-400/35';
                              case 'Completed':
                                return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35';
                              default:
                                return 'glass-pill text-slate-300';
                            }
                          };

                          return (
                            <tr key={slot.id} className="hover:bg-white/[0.04] transition-colors">
                              <td className="py-4 align-top">
                                <span className="font-bold text-white block">{slot.id}</span>
                                <span className="text-slate-400 text-[10px] block">Ref #{slot.bookingId}</span>
                              </td>

                              <td className="py-4 align-top">
                                <span className="font-bold text-white block">{slot.clientName}</span>
                                <a
                                  href={`tel:${slot.clientContact}`}
                                  className="text-[#00cbfe] hover:underline text-[10px] flex items-center gap-1 mt-0.5"
                                >
                                  <Phone size={10} /> {slot.clientContact}
                                </a>
                              </td>

                              <td className="py-4 align-top">
                                <span className="text-[#00cbfe] font-bold block">{slot.eventType}</span>
                                <span className="text-slate-300 block">{slot.city} • {slot.eventDate}</span>
                                <span className="text-slate-400 text-[10px] block truncate max-w-[180px]" title={slot.venueAddress}>
                                  📍 {slot.venueAddress}
                                </span>
                              </td>

                              <td className="py-4 align-top">
                                <span className="px-2 py-1 glass-subtle text-white rounded font-bold block w-fit">
                                  {slot.slotTime}
                                </span>
                              </td>

                              <td className="py-4 align-top">
                                <span className="px-2.5 py-1 rounded-lg glass-accent text-[#00cbfe] font-bold block w-fit">
                                  {slot.teamMemberName}
                                </span>
                                <span className="text-slate-400 text-[10px] block mt-1">ID: {slot.teamMemberId}</span>
                              </td>

                              <td className="py-4 align-top max-w-[200px]">
                                <span className="text-slate-300 font-sans text-[11px] block">{slot.equipment}</span>
                                {slot.notes && (
                                  <span className="text-slate-400 text-[10px] italic block mt-1 truncate" title={slot.notes}>
                                    "{slot.notes}"
                                  </span>
                                )}
                              </td>

                              <td className="py-4 align-top">
                                {onUpdateSlotStatus ? (
                                  <select
                                    value={slot.status}
                                    onChange={(e) => onUpdateSlotStatus(slot.id, e.target.value as any)}
                                    className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] outline-none cursor-pointer ${getStatusStyle(
                                      slot.status
                                    )}`}
                                  >
                                    <option value="Assigned" className="bg-slate-900 text-white">● Assigned</option>
                                    <option value="En Route" className="bg-slate-900 text-white">● En Route</option>
                                    <option value="Shooting" className="bg-slate-900 text-white">● Shooting</option>
                                    <option value="Post-Production" className="bg-slate-900 text-white">● Post-Production</option>
                                    <option value="Completed" className="bg-slate-900 text-white">● Completed</option>
                                  </select>
                                ) : (
                                  <span className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] inline-block ${getStatusStyle(slot.status)}`}>
                                    ● {slot.status}
                                  </span>
                                )}
                              </td>
                              <td className="py-4 text-right align-top">
                                {onDeleteSlot && (
                                  <button
                                    onClick={() => {
                                      if (confirm(`Are you sure you want to delete the assigned slot for ${slot.clientName}?`)) {
                                        onDeleteSlot(slot.id);
                                      }
                                    }}
                                    className="p-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-lg transition-colors"
                                    title="Delete Slot"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* MANDATORY CONFIRMATION MODAL BEFORE UPDATING GOOGLE SHEETS */}
      {showSheetsConfirmModal && (
        <div className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in">
          <div className="glass-surface-strong border border-emerald-400/45 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 text-white">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                <FileSpreadsheet size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold font-['Sora'] text-white">
                  Save All Data to Google Sheets?
                </h3>
                <p className="text-xs text-slate-300 font-sans mt-1 leading-relaxed">
                  This will update the tabs (<strong>Bookings</strong>, <strong>Assigned Slots</strong>, <strong>Packages</strong>, and <strong>Crew &amp; Reviews</strong>) in{' '}
                  {extractSpreadsheetId(sheetInputId) || socials?.googleSheetId
                    ? `your connected spreadsheet (${extractSpreadsheetId(sheetInputId) || socials?.googleSheetId})`
                    : 'a new Google Sheet titled "iCLICKS Bookings & Data"'}.
                </p>
              </div>
            </div>

            <div className="glass-subtle rounded-2xl p-4 text-xs font-mono space-y-1.5 text-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-400">Customer Bookings:</span>
                <span className="text-[#00cbfe] font-bold">{bookings.length} rows</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Assigned Crew Slots:</span>
                <span className="text-white font-bold">{slots.length} rows</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Packages &amp; Crew/Reviews:</span>
                <span className="text-white font-bold">
                  {packages.length + teamMembers.length + clientReviews.length} rows
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSheetsConfirmModal(false)}
                disabled={syncingSheets}
                className="px-5 py-2.5 rounded-xl glass-pill text-slate-200 text-xs font-heading font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSyncToGoogleSheets}
                disabled={syncingSheets}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-heading font-bold flex items-center justify-center gap-2"
              >
                {syncingSheets ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" /> Syncing to Google Sheets...
                  </>
                ) : (
                  <>
                    <FileSpreadsheet size={14} /> Confirm &amp; Save to Google Sheets
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
