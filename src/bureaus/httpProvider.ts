import { API_PREFIX, parseChallenge, parseConsent, parseErrorCode, parseReport } from './contract';
import {
  BureauError,
  BureauErrorCode,
  BureauInfo,
  BureauReport,
  ConsentRecord,
  CreditBureauProvider,
  UserIdentity,
} from './types';

export interface HttpProviderOptions {
  /** Validated origin of OUR backend (see config.normaliseBaseUrl). */
  baseUrl: string;
  /** Short-lived token for OUR backend. May throw BureauError (e.g. NOT_CONFIGURED). */
  getToken: () => Promise<string>;
  /** Injectable for tests. Defaults to the global fetch. */
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Talks to OUR backend, never to a bureau. The backend holds the bureau credentials and does the bureau call.
 *
 * Privacy rules enforced here:
 *  - PAN, mobile, date of birth and the OTP travel only in POST bodies, never in URLs.
 *  - fetchReport sends no identity at all: the backend already knows it from the verification step.
 *  - Server-supplied error text is never shown; messages are fixed strings, so a backend bug cannot
 *    echo personal data into the UI.
 *  - No cookies are sent or stored, and responses are not cached.
 *  - No automatic retries: repeating a verification could text the user a second OTP or bill a second pull.
 */
export class HttpBureauProvider implements CreditBureauProvider {
  readonly isLive = true;

  constructor(
    readonly info: BureauInfo,
    private readonly opts: HttpProviderOptions,
  ) {}

  async requestVerification(identity: UserIdentity): Promise<{ challengeId: string }> {
    const body = await this.request('POST', 'verification', identity);
    return parseChallenge(body);
  }

  async confirmVerification(challengeId: string, otp: string): Promise<ConsentRecord> {
    const body = await this.request('POST', 'verification/confirm', { challengeId, otp });
    return parseConsent(body, this.info.id);
  }

  // Identity is deliberately not sent: see the class comment.
  async fetchReport(_identity?: UserIdentity): Promise<BureauReport> {
    const body = await this.request('GET', 'report');
    return parseReport(body, this.info);
  }

  async revokeConsent(): Promise<void> {
    try {
      await this.request('DELETE', 'consent');
    } catch (e) {
      // Already withdrawn (or never granted) is the outcome we wanted.
      if (e instanceof BureauError && e.code === 'NO_RECORD') return;
      throw e;
    }
  }

  private message(code: BureauErrorCode): string {
    const name = this.info.shortName;
    switch (code) {
      case 'CONSENT_REQUIRED':
        return `Please verify with ${name} to view your report.`;
      case 'OTP_INVALID':
        return 'That code is not correct. Please try again.';
      case 'NO_RECORD':
        return `${name} has no credit record for these details.`;
      case 'NOT_CONFIGURED':
        return `${name} is not connected yet.`;
      default:
        return `${name} is unavailable right now. Please try again later.`;
    }
  }

  private err(code: BureauErrorCode): BureauError {
    return new BureauError(code, this.message(code));
  }

  /** Our own status mapping, used only when the backend sent no recognised error code. */
  private codeForStatus(status: number): BureauErrorCode {
    if (status === 403) return 'CONSENT_REQUIRED';
    if (status === 404) return 'NO_RECORD';
    if (status === 422) return 'OTP_INVALID';
    return 'UNAVAILABLE'; // 401, 429, 5xx and anything else
  }

  private async request(method: 'GET' | 'POST' | 'DELETE', path: string, json?: unknown): Promise<unknown> {
    const token = await this.opts.getToken();
    const doFetch = this.opts.fetchImpl ?? fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);

    let res: Response;
    try {
      res = await doFetch(`${this.opts.baseUrl}${API_PREFIX}/${this.info.id}/${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(json === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: json === undefined ? undefined : JSON.stringify(json),
        signal: controller.signal,
        credentials: 'omit',
        cache: 'no-store',
      });
    } catch {
      // Network failure or timeout. Nothing from the error is surfaced.
      throw this.err('UNAVAILABLE');
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      let code: BureauErrorCode | undefined;
      try {
        code = parseErrorCode(await res.json());
      } catch {
        code = undefined;
      }
      throw this.err(code ?? this.codeForStatus(res.status));
    }
    if (res.status === 204) return null;
    try {
      return await res.json();
    } catch {
      throw this.err('UNAVAILABLE');
    }
  }
}
