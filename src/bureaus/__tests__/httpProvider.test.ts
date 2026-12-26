import { HttpBureauProvider } from '../httpProvider';
import { BureauError } from '../types';
import { identity, info, validConsent, validReport } from './fixtures';

type Call = { url: string; init: RequestInit };

function fakeFetch(respond: (call: Call) => { status: number; body?: unknown; badJson?: boolean } | Error) {
  const calls: Call[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    const call = { url, init };
    calls.push(call);
    const r = respond(call);
    if (r instanceof Error) throw r;
    return {
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      json: async () => {
        if (r.badJson) throw new SyntaxError('bad json');
        return r.body;
      },
    } as unknown as Response;
  }) as unknown as typeof fetch;
  return { impl, calls };
}

const make = (impl: typeof fetch, getToken = async () => 'tok-123') =>
  new HttpBureauProvider(info, { baseUrl: 'https://api.example.com', getToken, fetchImpl: impl });

const codeOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(BureauError);
    return (e as BureauError).code;
  }
  throw new Error('expected rejection');
};

describe('HttpBureauProvider: requests', () => {
  it('is live and reports its bureau info', () => {
    const p = make(fakeFetch(() => ({ status: 200 })).impl);
    expect(p.isLive).toBe(true);
    expect(p.info.id).toBe('experian');
  });

  it('starts verification with a POST whose body is the identity, and no PAN in the URL', async () => {
    const f = fakeFetch(() => ({ status: 200, body: { challengeId: 'c-1' } }));
    const out = await make(f.impl).requestVerification(identity);
    expect(out).toEqual({ challengeId: 'c-1' });
    const { url, init } = f.calls[0];
    expect(url).toBe('https://api.example.com/v1/bureaus/experian/verification');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(identity);
    expect(url).not.toContain(identity.pan);
    expect(url).not.toContain(identity.mobile);
  });

  it('confirms with challengeId and otp in the body only', async () => {
    const f = fakeFetch(() => ({ status: 200, body: validConsent() }));
    const consent = await make(f.impl).confirmVerification('c-1', '654321');
    expect(consent.bureau).toBe('experian');
    const { url, init } = f.calls[0];
    expect(url).toBe('https://api.example.com/v1/bureaus/experian/verification/confirm');
    expect(url).not.toContain('654321');
    expect(JSON.parse(init.body as string)).toEqual({ challengeId: 'c-1', otp: '654321' });
  });

  it('fetches the report with GET, no body, and never sends the identity', async () => {
    const f = fakeFetch(() => ({ status: 200, body: validReport() }));
    const r = await make(f.impl).fetchReport(identity);
    expect(r.score).toBe(742);
    const { url, init } = f.calls[0];
    expect(url).toBe('https://api.example.com/v1/bureaus/experian/report');
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(JSON.stringify(f.calls)).not.toContain(identity.pan);
  });

  it('sends a bearer token, no cookies, no caching', async () => {
    const f = fakeFetch(() => ({ status: 200, body: validReport() }));
    await make(f.impl).fetchReport();
    const init = f.calls[0].init;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok-123');
    expect(init.credentials).toBe('omit');
    expect(init.cache).toBe('no-store');
  });

  it('makes no request at all when the token is unavailable', async () => {
    const f = fakeFetch(() => ({ status: 200, body: validReport() }));
    const p = make(f.impl, async () => {
      throw new BureauError('NOT_CONFIGURED', 'Sign-in is not set up yet.');
    });
    expect(await codeOf(p.fetchReport())).toBe('NOT_CONFIGURED');
    expect(f.calls).toHaveLength(0);
  });

  it('DELETEs consent and treats 204 as success', async () => {
    const f = fakeFetch(() => ({ status: 204 }));
    await expect(make(f.impl).revokeConsent()).resolves.toBeUndefined();
    expect(f.calls[0].init.method).toBe('DELETE');
    expect(f.calls[0].url).toBe('https://api.example.com/v1/bureaus/experian/consent');
  });

  it('treats revoking an already-absent consent (404) as success', async () => {
    const f = fakeFetch(() => ({ status: 404 }));
    await expect(make(f.impl).revokeConsent()).resolves.toBeUndefined();
  });
});

describe('HttpBureauProvider: error mapping', () => {
  const run = (status: number, body?: unknown) =>
    codeOf(make(fakeFetch(() => ({ status, body })).impl).fetchReport());

  it.each([
    [403, 'CONSENT_REQUIRED'],
    [404, 'NO_RECORD'],
    [422, 'OTP_INVALID'],
    [401, 'UNAVAILABLE'],
    [429, 'UNAVAILABLE'],
    [500, 'UNAVAILABLE'],
    [503, 'UNAVAILABLE'],
  ])('maps HTTP %i with no error body to %s', async (status, code) => {
    expect(await run(status)).toBe(code);
  });

  it('prefers a recognised code from the error body over the status', async () => {
    expect(await run(500, { error: { code: 'NO_RECORD', message: 'x' } })).toBe('NO_RECORD');
    expect(await run(403, { error: { code: 'OTP_INVALID' } })).toBe('OTP_INVALID');
  });

  it('ignores an unrecognised body code and falls back to the status', async () => {
    expect(await run(403, { error: { code: 'MADE_UP' } })).toBe('CONSENT_REQUIRED');
  });

  it('never shows server-supplied error text', async () => {
    const f = fakeFetch(() => ({
      status: 422,
      body: { error: { code: 'OTP_INVALID', message: 'PAN ABCDE1234F mismatch for 9876543210' } },
    }));
    try {
      await make(f.impl).confirmVerification('c', '000000');
    } catch (e) {
      expect((e as Error).message).toBe('That code is not correct. Please try again.');
      expect((e as Error).message).not.toContain('ABCDE1234F');
      return;
    }
    throw new Error('expected rejection');
  });

  it('maps a network failure to UNAVAILABLE without leaking the cause', async () => {
    const f = fakeFetch(() => new Error('connect ECONNREFUSED 10.1.2.3 for ABCDE1234F'));
    try {
      await make(f.impl).fetchReport();
    } catch (e) {
      expect((e as BureauError).code).toBe('UNAVAILABLE');
      expect((e as Error).message).not.toContain('ABCDE1234F');
      return;
    }
    throw new Error('expected rejection');
  });

  it('maps a 200 with unparseable JSON to UNAVAILABLE', async () => {
    const f = fakeFetch(() => ({ status: 200, badJson: true }));
    expect(await codeOf(make(f.impl).fetchReport())).toBe('UNAVAILABLE');
  });

  it('maps a 200 with a malformed report to UNAVAILABLE', async () => {
    const f = fakeFetch(() => ({ status: 200, body: { ...validReport(), score: 9999 } }));
    expect(await codeOf(make(f.impl).fetchReport())).toBe('UNAVAILABLE');
  });

  it('does not retry on failure', async () => {
    const f = fakeFetch(() => ({ status: 503 }));
    await codeOf(make(f.impl).requestVerification(identity));
    expect(f.calls).toHaveLength(1);
  });
});

describe('HttpBureauProvider: timeout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('aborts a hung request and reports UNAVAILABLE', async () => {
    const hung = ((_u: string, init: RequestInit) =>
      new Promise((_res, rej) => {
        init.signal?.addEventListener('abort', () => rej(new Error('aborted')));
      })) as unknown as typeof fetch;
    const p = new HttpBureauProvider(info, {
      baseUrl: 'https://api.example.com',
      getToken: async () => 't',
      fetchImpl: hung,
      timeoutMs: 1000,
    });
    const outcome = codeOf(p.fetchReport());
    await jest.advanceTimersByTimeAsync(1500);
    expect(await outcome).toBe('UNAVAILABLE');
  });
});
