import { bandFor } from '../mockProvider';

describe('bandFor', () => {
  it.each([
    [900, 'excellent'],
    [800, 'excellent'],
    [799, 'very_good'],
    [750, 'very_good'],
    [749, 'good'],
    [700, 'good'],
    [699, 'fair'],
    [650, 'fair'],
    [649, 'poor'],
    [300, 'poor'],
  ] as const)('maps %i to %s', (score, band) => {
    expect(bandFor(score)).toBe(band);
  });

  it('treats out-of-range scores sensibly', () => {
    expect(bandFor(0)).toBe('poor');
    expect(bandFor(1000)).toBe('excellent');
  });
});
