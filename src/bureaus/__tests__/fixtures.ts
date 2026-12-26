import { BUREAUS } from '../registry';
import { UserIdentity } from '../types';

/** Obviously fake, synthetic data. Never paste a real bureau response here. */
export const identity: UserIdentity = {
  fullName: 'Demo User',
  pan: 'ABCDE1234F',
  mobile: '9876543210',
  dateOfBirth: '1990-01-01',
};

export const info = BUREAUS.experian;

export const validReport = () => ({
  bureau: 'experian',
  score: 742,
  band: 'good',
  fetchedAt: '2026-06-15T10:00:00Z',
  history: [
    { month: '2026-05', score: 735 },
    { month: '2026-06', score: 742 },
  ],
  accounts: [
    {
      id: 'a1',
      lender: 'Northwind Bank',
      type: 'credit_card',
      status: 'active',
      limitOrAmount: 200000,
      outstanding: 40000,
      openedOn: '2022-01-10',
      paymentHistory: [true, true, false, true],
    },
  ],
  enquiries: [{ lender: 'Lakeview Finance', date: '2026-04-01', purpose: 'Credit card' }],
  factors: [
    { id: 'payment_history', label: 'Payment history', impact: 'high', grade: 'good', value: 90, summary: 'On time.' },
  ],
});

export const validConsent = () => ({
  bureau: 'experian',
  grantedAt: '2026-06-15T10:00:00Z',
  expiresAt: '2026-12-12T10:00:00Z',
});
