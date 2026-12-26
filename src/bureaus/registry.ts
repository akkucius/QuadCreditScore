import { getAuthToken } from './auth';
import { BureauConfig, readBureauConfig } from './config';
import { HttpBureauProvider } from './httpProvider';
import { LiveBureauProviderStub } from './liveProviderStub';
import { MockBureauProvider } from './mockProvider';
import { BureauId, BureauInfo, CreditBureauProvider } from './types';

export const BUREAUS: Record<BureauId, BureauInfo> = {
  cibil: { id: 'cibil', name: 'TransUnion CIBIL', shortName: 'CIBIL', accent: '#0E7C86', scoreMin: 300, scoreMax: 900 },
  experian: { id: 'experian', name: 'Experian', shortName: 'Experian', accent: '#5B4BDB', scoreMin: 300, scoreMax: 900 },
  crif: { id: 'crif', name: 'CRIF High Mark', shortName: 'CRIF', accent: '#D9622B', scoreMin: 300, scoreMax: 900 },
  equifax: { id: 'equifax', name: 'Equifax', shortName: 'Equifax', accent: '#C23B6B', scoreMin: 300, scoreMax: 900 },
};

export const BUREAU_ORDER: BureauId[] = ['cibil', 'experian', 'crif', 'equifax'];

const MOCK_SEEDS: Record<BureauId, number> = { cibil: 11, experian: 23, crif: 37, equifax: 41 };

/**
 * Every bureau runs on the mock unless the build asks for it to go live AND the backend URL is valid.
 * A bureau asked to go live with no usable backend URL becomes a "not connected" stub, never a silent
 * mock, so a misconfigured release cannot pass demo data off as real.
 */
export function createProviders(
  config: BureauConfig,
  getToken: () => Promise<string> = getAuthToken,
  fetchImpl?: typeof fetch,
): Record<BureauId, CreditBureauProvider> {
  const make = (id: BureauId): CreditBureauProvider => {
    const info = BUREAUS[id];
    if (!config.liveBureaus.includes(id)) return new MockBureauProvider(info, MOCK_SEEDS[id]);
    if (!config.baseUrl) return new LiveBureauProviderStub(info);
    return new HttpBureauProvider(info, { baseUrl: config.baseUrl, getToken, fetchImpl });
  };
  return { cibil: make('cibil'), experian: make('experian'), crif: make('crif'), equifax: make('equifax') };
}

// Expo inlines EXPO_PUBLIC_* only for these literal property reads, so keep them written out in full.
const providers = createProviders(
  readBureauConfig({
    EXPO_PUBLIC_QCS_API_BASE_URL: process.env.EXPO_PUBLIC_QCS_API_BASE_URL,
    EXPO_PUBLIC_QCS_LIVE_BUREAUS: process.env.EXPO_PUBLIC_QCS_LIVE_BUREAUS,
  }),
);

export function getProvider(id: BureauId): CreditBureauProvider {
  return providers[id];
}
