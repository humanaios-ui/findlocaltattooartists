import { CITIES, cityPath } from './cities';

export function guideNavigation(role: string | undefined, path: string) {
  const groups = [
    { title: 'Explore', links: [
      { href: '/', label: 'Home', detail: 'Start here' },
      { href: '/search', label: 'Find an artist', detail: 'Search styles and portfolios' },
      ...CITIES.map(city => ({ href: cityPath(city.slug), label: city.name, detail: city.stateName })),
    ] },
    { title: 'Participate', links: role === 'artist'
      ? [{ href: '/artist/dashboard', label: 'Your listing', detail: 'Manage your work and requests' }]
      : role === 'admin'
        ? [{ href: '/admin', label: 'Moderation', detail: 'Review listings' }]
        : [{ href: '/artist/signup', label: 'List your work', detail: 'Join as an artist' },
           { href: '/artist/login', label: 'Artist login', detail: 'Access your listing' }] },
    { title: 'Understand', links: [
      { href: '/terms', label: 'Terms', detail: 'Draft — pending legal review' },
      { href: '/privacy', label: 'Privacy', detail: 'Draft — pending legal review' },
    ] },
  ];
  const here = groups.flatMap(group => group.links).find(link => link.href === path)?.label;
  return { groups, here };
}
