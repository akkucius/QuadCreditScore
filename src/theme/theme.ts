import { ScoreBand } from '../bureaus/types';

export const colors = {
  bg: '#F6F7FB',
  card: '#FFFFFF',
  ink: '#101828',
  inkSoft: '#475467',
  inkMute: '#98A2B3',
  line: '#E4E7EC',
  brand: '#1F3FD6',
  brandSoft: '#E8ECFD',
  good: '#12915A',
  goodSoft: '#E3F6EC',
  warn: '#C77700',
  warnSoft: '#FFF3DB',
  bad: '#C8321E',
  badSoft: '#FDE8E4',
};

export const radius = { sm: 10, md: 16, lg: 24 };
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const bandMeta: Record<ScoreBand, { label: string; color: string; soft: string }> = {
  poor: { label: 'Poor', color: colors.bad, soft: colors.badSoft },
  fair: { label: 'Fair', color: colors.warn, soft: colors.warnSoft },
  good: { label: 'Good', color: '#4C9A2A', soft: '#EAF5E3' },
  very_good: { label: 'Very good', color: colors.good, soft: colors.goodSoft },
  excellent: { label: 'Excellent', color: '#0B7A4B', soft: colors.goodSoft },
};

export const inr = (n: number) =>
  '₹' + Math.round(n).toLocaleString('en-IN');
