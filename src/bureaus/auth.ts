import { BureauError } from './types';

/**
 * PLACEHOLDER. Returns the short-lived token that proves to OUR backend which app user is calling.
 *
 * There is no user sign-in yet, so a build that switches a bureau live will get NOT_CONFIGURED here
 * instead of making an unauthenticated request. Replace this once the backend has user authentication
 * (see docs/BACKEND_CONTRACT.md, "Authentication"). Never store the token in plain storage.
 */
export async function getAuthToken(): Promise<string> {
  throw new BureauError('NOT_CONFIGURED', 'Sign-in is not set up yet.');
}
