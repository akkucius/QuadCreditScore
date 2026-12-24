import { MockBureauProvider } from './mockProvider';
import { BureauId, BureauInfo, CreditBureauProvider } from './types';

export const BUREAUS: Record<BureauId, BureauInfo> = {
  cibil: { id: 'cibil', name: 'TransUnion CIBIL', shortName: 'CIBIL', accent: '#0E7C86', scoreMin: 300, scoreMax: 900 },
  experian: { id: 'experian', name: 'Experian', shortName: 'Experian', accent: '#5B4BDB', scoreMin: 300, scoreMax: 900 },
  crif: { id: 'crif', name: 'CRIF High Mark', shortName: 'CRIF', accent: '#D9622B', scoreMin: 300, scoreMax: 900 },
  equifax: { id: 'equifax', name: 'Equifax', shortName: 'Equifax', accent: '#C23B6B', scoreMin: 300, scoreMax: 900 },
};

export const BUREAU_ORDER: BureauId[] = ['cibil', 'experian', 'crif', 'equifax'];

/**
 * Swap any entry for a real implementation (see liveProviderStub.ts) once you
 * hold your own licence for that bureau. The UI needs no other change.
 */
const providers: Record<BureauId, CreditBureauProvider> = {
  cibil: new MockBureauProvider(BUREAUS.cibil, 11),
  experian: new MockBureauProvider(BUREAUS.experian, 23),
  crif: new MockBureauProvider(BUREAUS.crif, 37),
  equifax: new MockBureauProvider(BUREAUS.equifax, 41),
};

export function getProvider(id: BureauId): CreditBureauProvider {
  return providers[id];
}
