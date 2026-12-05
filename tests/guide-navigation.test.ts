import { describe, expect, it } from 'vitest';
import { guideNavigation } from '../src/lib/guide-navigation';

const links = (role: string | undefined, path = '/') => guideNavigation(role, path).groups.flatMap(group => group.links);
describe('DRIP navigation evidence boundary', () => {
  it('exposes only the existing public destinations for a guest', () => {
    expect(links(undefined).map(link => link.href)).toEqual([
      '/', '/search', '/phoenix', '/fort-walton-beach', '/artist/signup', '/artist/login', '/terms', '/privacy',
    ]);
  });
  it('uses existing role destinations without exposing moderation to guests or artists', () => {
    expect(links('artist').map(link => link.href)).toContain('/artist/dashboard');
    expect(links('artist').map(link => link.href)).not.toContain('/admin');
    expect(links('admin').map(link => link.href)).toContain('/admin');
    expect(links(undefined).map(link => link.href)).not.toContain('/admin');
  });
  it('matches the known path only and never echoes an unknown private path', () => {
    expect(guideNavigation(undefined, '/search').here).toBe('Find an artist');
    expect(guideNavigation(undefined, '/booking/private-token').here).toBeUndefined();
    expect(guideNavigation(undefined, '/unknown-city').here).toBeUndefined();
  });
});

describe('DRIP contextual help', () => {
  it.each([
    ['search-picker', 'Choose a city'],
    ['search-blocked', 'Outside service area'],
    ['search-empty', 'No matching artists'],
    ['search-results', 'Search results'],
    ['profile-found', 'Artist profile'],
    ['profile-missing', 'Artist not found'],
    ['booking-found', 'Booking request'],
    ['booking-missing', 'Request not found'],
  ] as const)('uses the server outcome %s', (context, label) => {
    expect(guideNavigation(undefined, '/private-token', context).here).toBe(label);
    expect(JSON.stringify(guideNavigation(undefined, '/private-token', context))).not.toContain('private-token');
  });
  it('does not treat an unrecognized context as evidence', () => {
    expect(guideNavigation(undefined, '/bookings/secret-token').here).toBeUndefined();
  });
  it('offers existing artist-only task links without granting access', () => {
    expect(links('artist').map(l => l.href)).toContain('/artist/bookings');
    expect(links('artist').map(l => l.href)).toContain('/artist/listing');
    expect(links(undefined).map(l => l.href)).not.toContain('/artist/bookings');
  });
});
