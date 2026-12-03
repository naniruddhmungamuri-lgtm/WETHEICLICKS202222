import { Booking, ClientReview, FormConfig, Package, Reel, SlotAssignment, TeamMember, SocialLinks, WhyChoosePillar } from '../types';

export const initialFormConfig: FormConfig = {
  primaryColor: '#00cbfe',
  themeStyle: 'Cyan Flare',
  fontFamily: 'Plus Jakarta Sans',
  fields: [
    { id: 'f1', label: 'Full Name', key: 'fullName', type: 'text', required: true, enabled: true },
    { id: 'f2', label: 'Contact Number', key: 'contactNumber', type: 'text', required: true, enabled: true },
    { id: 'f3', label: 'Email Address', key: 'email', type: 'text', required: true, enabled: true },
    { id: 'f4', label: 'Description of Shoot', key: 'eventType', type: 'textarea', required: true, enabled: true },
    { id: 'f5', label: 'City', key: 'city', type: 'text', required: true, enabled: true },
    { id: 'f6', label: 'Date of Venue', key: 'eventDate', type: 'date', required: true, enabled: true },
    { id: 'f7', label: 'Location (Full Address)', key: 'location', type: 'textarea', required: true, enabled: true },
    { id: 'f8', label: 'Preferred Time to Call', key: 'preferredCallTime', type: 'select', required: true, enabled: true },
  ],
  customFields: [
    { id: 'cf1', label: 'Estimated Guests Count', key: 'guestCount', type: 'number', required: false, enabled: false },
    { id: 'cf2', label: 'Drone Videography Required?', key: 'droneRequired', type: 'select', required: false, enabled: false, options: ['Yes', 'No', 'Optional Recommendation'] },
  ],
};

export const initialSocials: SocialLinks = {
  instagram: 'https://instagram.com/wetheiclicks',
  facebook: 'https://facebook.com/wetheiclicks',
  whatsapp: '+919876543210',
  whatsappContactName: 'Creative Director',
  whatsappContactType: 'Creative Director',
  whatsappGreeting: 'Hi iCLICKS! I would like to check availability and packages for an upcoming shoot.',
  phone: '+91 98765 43210',
  email: 'iclicks@wetheiclicks.com',
  address: 'Vijayawada',
};

export const initialPackages: Package[] = [];

export const initialReels: Reel[] = [];

export const initialTeamMembers: TeamMember[] = [];

export const initialBookings: Booking[] = [];

export const initialSlots: SlotAssignment[] = [];

export const initialClientReviews: ClientReview[] = [];

export const initialWhyChoosePillars: WhyChoosePillar[] = [
  {
    id: 'pillar-1',
    title: 'Wedding Films Made to Last',
    tagline: 'Cinema & Storytelling',
    description:
      'We film celebrations the way great stories are told — unhurried, deeply personal, and attentive to the quiet glances as much as the grand moments.',
    image: '',
    badgeText: '4K Feature-Grade Films',
    iconType: 'film',
  },
  {
    id: 'pillar-2',
    title: 'Same-Day Mobile Reels',
    tagline: 'Shot on iPhone',
    description:
      'We shoot stabilized vertical stories and highlight films exclusively on iPhone Pro rigs so you receive crisp, color-graded reels within hours of your event.',
    image: '',
    badgeText: 'Fast Social Delivery',
    iconType: 'iphone',
  },
  {
    id: 'pillar-3',
    title: 'True-to-Life Color Grading',
    tagline: 'In-House Finishing',
    description:
      'Every frame is graded by hand in-house with close attention to natural skin tones, warm ambient light, and rich fabric detail that never feels over-processed.',
    image: '',
    badgeText: 'DaVinci Color Finish',
    iconType: 'wand',
  },
  {
    id: 'pillar-4',
    title: 'Rooted in Indian Traditions',
    tagline: 'Cultural Nuance',
    description:
      'From the early morning haldi and lively baraat to the quiet emotions of kanyadaan, our crew moves thoughtfully around every ritual without ever getting in the way.',
    image: '',
    badgeText: 'Weddings & Celebrations',
    iconType: 'sparkles',
  },
];
