import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { BUREAU_ORDER, getProvider } from '../bureaus/registry';
import { BureauError, BureauId, BureauReport, UserIdentity } from '../bureaus/types';

export type BureauStatus = 'idle' | 'loading' | 'needs_verification' | 'ready' | 'error';

export interface BureauState {
  status: BureauStatus;
  report?: BureauReport;
  message?: string;
}

interface CreditContextValue {
  identity: UserIdentity | null;
  setIdentity: (i: UserIdentity | null) => void;
  states: Record<BureauId, BureauState>;
  load: (id: BureauId) => Promise<void>;
  startVerification: (id: BureauId) => Promise<string>;
  confirmVerification: (id: BureauId, challengeId: string, otp: string) => Promise<void>;
  revoke: (id: BureauId) => Promise<void>;
  /** Revoke every consent and wipe identity, reports and selection from memory. */
  eraseAll: () => Promise<void>;
  selected: BureauId;
  setSelected: (id: BureauId) => void;
}

const Ctx = createContext<CreditContextValue | null>(null);

const initial = (): Record<BureauId, BureauState> =>
  Object.fromEntries(BUREAU_ORDER.map((id) => [id, { status: 'idle' } as BureauState])) as Record<
    BureauId,
    BureauState
  >;

export function CreditProvider({ children }: { children: React.ReactNode }) {
  const [identity, setIdentity] = useState<UserIdentity | null>(null);
  const [states, setStates] = useState(initial);
  const [selected, setSelected] = useState<BureauId>("cibil");

  const patch = useCallback((id: BureauId, s: BureauState) => setStates((prev) => ({ ...prev, [id]: s })), []);

  const load = useCallback(
    async (id: BureauId) => {
      if (!identity) return;
      patch(id, { status: 'loading' });
      try {
        const report = await getProvider(id).fetchReport(identity);
        patch(id, { status: 'ready', report });
      } catch (e) {
        if (e instanceof BureauError && e.code === 'CONSENT_REQUIRED') {
          patch(id, { status: 'needs_verification', message: e.message });
        } else {
          patch(id, { status: 'error', message: e instanceof Error ? e.message : 'Something went wrong.' });
        }
      }
    },
    [identity, patch],
  );

  const startVerification = useCallback(
    async (id: BureauId) => {
      if (!identity) throw new Error('Add your details first.');
      const { challengeId } = await getProvider(id).requestVerification(identity);
      return challengeId;
    },
    [identity],
  );

  const confirmVerification = useCallback(
    async (id: BureauId, challengeId: string, otp: string) => {
      await getProvider(id).confirmVerification(challengeId, otp);
      await load(id);
    },
    [load],
  );

  const revoke = useCallback(
    async (id: BureauId) => {
      await getProvider(id).revokeConsent();
      patch(id, { status: 'needs_verification' });
    },
    [patch],
  );

  const eraseAll = useCallback(async () => {
    await Promise.all(BUREAU_ORDER.map((id) => getProvider(id).revokeConsent()));
    setStates(initial());
    setSelected('cibil');
    setIdentity(null);
  }, []);

  const value = useMemo(
    () => ({ identity, setIdentity, states, load, startVerification, confirmVerification, revoke, eraseAll, selected, setSelected }),
    [identity, states, load, startVerification, confirmVerification, revoke, eraseAll, selected],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCredit() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCredit must be used inside CreditProvider');
  return v;
}
