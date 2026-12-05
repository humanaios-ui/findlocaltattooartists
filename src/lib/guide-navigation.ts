import { CITIES, cityPath } from './cities';

// Only trusted server-rendered page outcomes are passed; never raw tokens or user text.
export type GuideContext = 'search-picker' | 'search-blocked' | 'search-empty' | 'search-results' | 'profile-found' | 'profile-missing' | 'booking-found' | 'booking-missing';

const contextualHelp: Record<GuideContext, { label: string; help: string }> = {
  'search-picker': { label: 'Choose a city', help: 'Browse either supported city or select a tattoo style.' },
  'search-blocked': { label: 'Outside service area', help: 'We cannot find artists outside the supported cities. Choose a supported city or change your search.' },
  'search-empty': { label: 'No matching artists', help: 'Try a different style or clear the filters. No matching artist is confirmed by this search.' },
  'search-results': { label: 'Search results', help: 'Open a portfolio to see the artist’s published work. Availability is not verified.' },
  'profile-found': { label: 'Artist profile', help: 'Review the portfolio. If you choose, use the booking form to request an appointment.' },
  'profile-missing': { label: 'Artist not found', help: 'Return to search to browse published listings. This profile is not available.' },
  'booking-found': { label: 'Booking request', help: 'Read the booking status shown on this page. DRIP cannot verify email delivery.' },
  'booking-missing': { label: 'Request not found', help: 'Check your original private request link. DRIP cannot recover or verify a missing request.' },
};

export function guideNavigation(role: string | undefined, path: string, context?: GuideContext) {
  const groups = [
    { title: 'Explore', links: [
      { href: '/', label: 'Home', detail: 'Start here' },
      { href: '/search', label: 'Find an artist', detail: 'Search styles and portfolios' },
      ...CITIES.map(city => ({ href: cityPath(city.slug), label: city.name, detail: city.stateName })),
    ] },
    { title: 'Participate', links: role === 'artist'
      ? [{ href: '/artist/dashboard', label: 'Your listing', detail: 'Manage your work and requests' }, { href: '/artist/listing', label: 'Edit listing', detail: 'Update your artist information' }, { href: '/artist/bookings', label: 'Booking requests', detail: 'Review guest requests' }]
      : role === 'admin'
        ? [{ href: '/admin', label: 'Moderation', detail: 'Review listings' }]
        : [{ href: '/artist/signup', label: 'Artist registration', detail: 'Join as an artist' },
           { href: '/artist/login', label: 'Artist login', detail: 'Access your listing' }] },
    { title: 'Understand', links: [
      { href: '/terms', label: 'Terms', detail: 'Draft — pending legal review' },
      { href: '/privacy', label: 'Privacy', detail: 'Draft — pending legal review' },
    ] },
  ];
  const here = groups.flatMap(group => group.links).find(link => link.href === path)?.label;
  const artistHelp: Record<string, string> = {
    '/artist/signup': 'Create your account first. Then build your listing and portfolio.',
    '/artist/listing': 'Edit your public-facing details and inspect the private live preview before saving.',
    '/artist/dashboard': 'Manage your listing, review moderation status and preview portfolio images before uploading.',
  };
  const contextual = context && Object.hasOwn(contextualHelp, context) ? contextualHelp[context] : undefined;
  return { groups, here: contextual?.label ?? here, help: contextual?.help ?? (Object.hasOwn(artistHelp, path) ? artistHelp[path] : undefined) };
}
