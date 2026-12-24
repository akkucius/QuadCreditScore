import { BureauError, BureauInfo, CreditBureauProvider } from './types';

/**
 * WHERE YOUR OWN LICENSED INTEGRATION GOES.
 *
 * To show real credit data you need your own agreement with each bureau
 * (or registration as a Specified User under the Credit Information Companies
 * (Regulation) Act, 2005). Once you have credentials, implement the four
 * methods below against YOUR bureau's documented API and register the class in
 * `registry.ts` in place of `MockBureauProvider`.
 *
 * Rules to keep when you do:
 *  - Call the bureau from YOUR OWN backend, never directly from the app, so
 *    credentials and raw reports never ship inside the APK.
 *  - Record explicit, expiring consent before any fetch (see ConsentRecord).
 *  - Do not log or persist PAN, OTPs or full reports on the device.
 */
export class LiveBureauProviderStub implements CreditBureauProvider {
  readonly isLive = true;

  constructor(readonly info: BureauInfo) {}

  private notConfigured(): never {
    throw new BureauError('NOT_CONFIGURED', `${this.info.name} is not connected yet.`);
  }

  requestVerification(): Promise<{ challengeId: string }> {
    return this.notConfigured();
  }
  confirmVerification(): Promise<never> {
    return this.notConfigured();
  }
  fetchReport(): Promise<never> {
    return this.notConfigured();
  }
  revokeConsent(): Promise<void> {
    return this.notConfigured();
  }
}
