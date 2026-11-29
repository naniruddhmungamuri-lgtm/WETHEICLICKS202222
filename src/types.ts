export type EventType =
  | 'Cinematic Wedding'
  | 'Pre-Wedding Shoot'
  | 'Sangeet & Haldi'
  | 'Royal Reception'
  | 'Corporate Gala'
  | 'Commercial & Product'
  | 'Fashion & Portraiture'
  | 'Birthday & Milestone';

export type CityOption =
  | 'Mumbai'
  | 'Delhi NCR'
  | 'Jaipur'
  | 'Udaipur'
  | 'Hyderabad'
  | 'Bengaluru'
  | 'Kolkata'
  | 'Chennai'
  | 'Pune'
  | 'Ahmedabad'
  | 'Goa'
  | 'Other';

export type PreferredCallTime = 'Morning (10 AM - 12 PM)' | 'Afternoon (2 PM - 5 PM)' | 'Evening (6 PM - 9 PM)';

export interface Booking {
  id: string;
  fullName: string;
  contactNumber: string;
  email: string;
  eventType: EventType;
  city: CityOption;
  eventDate: string;
  location: string;
  preferredCallTime: PreferredCallTime;
  assignedTeamMemberId?: string;
  assignedTeamMemberName?: string;
  assignedSlotTime?: string;
  customFieldsData?: Record<string, string>;
  status: 'Pending' | 'Slot Assigned' | 'Confirmed' | 'In Progress' | 'Completed';
  whatsappAlertStatus?: 'SENT' | 'LINK_READY' | 'FAILED';
  whatsappAlertUrl?: string;
  whatsappAlertSentAt?: string;
  whatsappAlertProvider?: string;
  createdAt: string;
}

export interface Reel {
  id: string;
  title: string;
  category: string;
  coverImage: string;
  videoUrl?: string;
  audioUrl?: string; // MP3 Audio URL or Base64
  views: string;
  duration: string;
  date: string;
  tags: string[];
  isPinned?: boolean;
}

export interface Package {
  id: string;
  name: string;
  category: 'WEDDING' | 'OUTDOOR' | 'COMMERCIAL' | 'EVENT' | 'ROYAL';
  basePrice: number;
  description: string;
  features: string[];
  status: 'Active' | 'Draft';
  popular?: boolean;
}

export interface FormField {
  id: string;
  label: string;
  key: string;
  type: 'text' | 'number' | 'select' | 'textarea' | 'date';
  required: boolean;
  enabled: boolean;
  options?: string[];
}

export interface FormConfig {
  primaryColor: string; // e.g. '#00cbfe'
  themeStyle: 'Cyan Flare' | 'Electric Blue' | 'Royal Gold' | 'Neon Silver';
  fontFamily?: string; // e.g. 'Plus Jakarta Sans', 'Playfair Display', 'Cinzel', 'Syne', 'Montserrat', 'Poppins', 'Space Grotesk', 'Outfit', 'Cormorant Garamond'
  fields: FormField[];
  customFields: FormField[];
}

export interface TeamMember {
  id: string; // e.g. 'ICL-TEAM-101'
  accessKey: string; // Password / Access Key
  name: string;
  role: string;
  avatar?: string;
  phone: string; // Linked Mobile Number for SMS Reset
  email: string;
  status?: 'Active' | 'On Shoot' | 'Inactive';
  assignedCount?: number;
  bio?: string;
  specialties?: string[];
  yearsExperience?: number;
  completedShoots?: number;
  cameraGear?: string[];
  instagram?: string;
  awardText?: string;
}

export interface SlotAssignment {
  id: string;
  bookingId: string;
  teamMemberId: string;
  teamMemberName: string;
  clientName: string;
  clientContact: string;
  eventType: string;
  eventDate: string;
  slotTime: string;
  venueAddress: string;
  city: string;
  equipment: string;
  status: 'Assigned' | 'En Route' | 'Shooting' | 'Post-Production' | 'Completed';
  notes?: string;
}

export interface SocialLinks {
  instagram: string;
  youtube: string;
  facebook: string;
  whatsapp: string;
  whatsappContactName?: string; // e.g. 'Studio Director'
  whatsappContactType?: 'Bot / AI Assistant' | 'Studio Director' | 'Lead Cinematographer' | 'Customer Support';
  whatsappGreeting?: string; // Custom default template greeting
  twitter: string;
  linkedin: string;
  phone: string;
  email: string;
  address: string;
  customLogoUrl?: string;
  studioHubs?: string[];
}

export interface WhyChoosePillar {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  badgeText?: string;
  iconType?: 'film' | 'wand' | 'compass' | 'sparkles' | 'camera' | 'iphone' | 'award';
}

export interface ClientReview {
  id: string;
  clientName: string;
  eventType: string;
  city: string;
  eventDate?: string;
  rating: number;
  quote: string;
  packageOrService?: string;
  isPublished: boolean;
  featured?: boolean;
  createdAt: string;
}

