import { normaliseBaseUrl, parseLiveBureaus, readBureauConfig } from '../config';
import { BUREAUS, createProviders } from '../registry';
import { HttpBureauProvider } from '../httpProvider';
import { LiveBureauProviderStub } from '../liveProviderStub';
import { MockBureauProvider } from '../mockProvider';

describe('normaliseBaseUrl', () => {
  it.each([
    ['https://api.example.com', 'https://api.example.com'],
    ['https://api.example.com/', 'https://api.example.com'],
    ['  https://api.example.com/app/  ', 'https://api.example.com/app'],
    ['http://localhost:3000', 'http://localhost:3000'],
    ['http://10.0.2.2:8080', 'http://10.0.2.2:8080'],
  ])('accepts %s', (raw, expected) => expect(normaliseBaseUrl(raw)).toBe(expected));

  it.each([
    ['undefined', undefined],
    ['empty', ''],
    ['not a URL', 'api.example.com'],
    ['plain http to a real host', 'http://api.example.com'],
    ['other scheme', 'ftp://api.example.com'],
    ['embedded credentials', 'https://user:pass@api.example.com'],
    ['a query string', 'https://api.example.com?key=abc'],
    ['a fragment', 'https://api.example.com#x'],
  ])('rejects %s', (_n, raw) => expect(normaliseBaseUrl(raw as string | undefined)).toBeNull());
});

describe('parseLiveBureaus', () => {
  it('keeps only known ids, case-insensitively, in display order', () => {
    expect(parseLiveBureaus(' Experian , cibil,bogus ')).toEqual(['cibil', 'experian']);
    expect(parseLiveBureaus('')).toEqual([]);
    expect(parseLiveBureaus(undefined)).toEqual([]);
  });
});

describe('createProviders', () => {
  const none = readBureauConfig({});
  it('keeps every bureau on the mock by default', () => {
    const p = createProviders(none);
    Object.values(p).forEach((x) => {
      expect(x).toBeInstanceOf(MockBureauProvider);
      expect(x.isLive).toBe(false);
    });
  });

  it('ignores a backend URL when no bureau asks to go live', () => {
    const p = createProviders(readBureauConfig({ EXPO_PUBLIC_QCS_API_BASE_URL: 'https://api.example.com' }));
    expect(p.experian).toBeInstanceOf(MockBureauProvider);
  });

  it('switches only the requested bureau live', () => {
    const p = createProviders(
      readBureauConfig({
        EXPO_PUBLIC_QCS_API_BASE_URL: 'https://api.example.com',
        EXPO_PUBLIC_QCS_LIVE_BUREAUS: 'experian',
      }),
    );
    expect(p.experian).toBeInstanceOf(HttpBureauProvider);
    expect(p.experian.isLive).toBe(true);
    expect(p.cibil).toBeInstanceOf(MockBureauProvider);
    expect(p.crif).toBeInstanceOf(MockBureauProvider);
    expect(p.equifax).toBeInstanceOf(MockBureauProvider);
  });

  it('uses a not-connected stub, never the mock, when live is requested without a usable URL', async () => {
    for (const url of [undefined, 'http://api.example.com']) {
      const p = createProviders(
        readBureauConfig({ EXPO_PUBLIC_QCS_API_BASE_URL: url, EXPO_PUBLIC_QCS_LIVE_BUREAUS: 'experian' }),
      );
      expect(p.experian).toBeInstanceOf(LiveBureauProviderStub);
      await expect(Promise.resolve().then(() => p.experian.fetchReport({} as never))).rejects.toMatchObject({
        code: 'NOT_CONFIGURED',
      });
    }
  });

  it('keeps provider info aligned with the registry', () => {
    const p = createProviders(none);
    expect(p.experian.info).toBe(BUREAUS.experian);
  });
});
