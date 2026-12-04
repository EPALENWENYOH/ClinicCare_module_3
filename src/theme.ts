/**
 * Clinic Care (Santé Plus Polyclinic) — Track 3 Design Tokens & Helper Styles
 * Light & Dark clinical color system aligned with FR-3.1 through FR-3.5.
 */

export type ThemeMode = 'light' | 'dark';

export interface SurfacePalette {
  canvas: string;
  card: string;
  subtleFill: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  shadow: string;
}

export interface SemanticAccent {
  base: string;
  hover?: string;
  soft: string;
  text: string;
  border: string;
}

export const CLINIC_COLORS = {
  light: {
    canvas: '#F0F5FF',
    card: '#FFFFFF',
    subtleFill: '#F5F8FF',
    textPrimary: '#0B1B36',
    textSecondary: '#526484',
    border: '#D6E4FF',
    shadow: '0 4px 16px rgba(22, 104, 220, 0.08)',
  } satisfies SurfacePalette,
  dark: {
    canvas: '#080F1E',
    card: '#101C36',
    subtleFill: '#17274A',
    textPrimary: '#FFFFFF',
    textSecondary: '#9AB0D4',
    border: '#223866',
    shadow: '0 4px 16px rgba(22, 104, 220, 0.16)',
  } satisfies SurfacePalette,
  accents: {
    brandBlue: {
      base: '#1668DC',
      hover: '#1D74F5',
      soft: '#EBF3FF',
      text: '#1668DC',
      border: '#1668DC',
    } satisfies SemanticAccent,
    progressionAmber: {
      base: '#F59E0B',
      soft: '#FFFBEB',
      text: '#92400E',
      border: '#F59E0B',
    } satisfies SemanticAccent,
    alertCoral: {
      base: '#FF4D4F',
      soft: '#FFF1F0',
      text: '#B91C1C',
      border: '#FF4D4F',
    } satisfies SemanticAccent,
    aquaCyan: {
      base: '#00B8D9',
      soft: '#E6FAFD',
      text: '#00687B',
      border: '#00B8D9',
    } satisfies SemanticAccent,
    emeraldGreen: {
      base: '#16A34A',
      soft: '#ECFDF3',
      text: '#15803D',
      border: '#16A34A',
    } satisfies SemanticAccent,
  },
} as const;

export const CLINIC_RADII = {
  sm: 6,
  md: 12,
  lg: 16,
  pill: 9999,
} as const;

export const CLINIC_SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/**
 * Reusable Tailwind helper classes enforcing the Clinic Care token system
 * across 390px mobile phones and 1024px+ bedside tablets.
 */
export const THEME_CLASSES = {
  canvas:
    'min-h-screen bg-[#F0F5FF] dark:bg-[#080F1E] text-[#0B1B36] dark:text-white transition-colors duration-150',
  card:
    'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] rounded-[16px] shadow-[0_4px_16px_rgba(22,104,220,0.08)]',
  subCard:
    'bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] rounded-[12px]',
  textPrimary: 'text-[#0B1B36] dark:text-white',
  textSecondary: 'text-[#526484] dark:text-[#9AB0D4]',
  divider: 'border-[#D6E4FF] dark:border-[#223866]',
  primaryButton:
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#1668DC] hover:bg-[#1D74F5] text-white font-semibold text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] focus-visible:ring-offset-2',
  secondaryButton:
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-[#0B1B36] dark:text-white hover:border-[#1668DC] font-semibold text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC]',
} as const;

export type BedStatusTone = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE';

export function getBedStatusStyles(status: BedStatusTone): {
  label: string;
  pillClass: string;
  cardClass: string;
  subtextClass: string;
} {
  switch (status) {
    case 'AVAILABLE':
      return {
        label: 'AVAILABLE',
        pillClass:
          'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7] border border-[#16A34A]/30',
        cardClass:
          'bg-[#ECFDF3]/70 dark:bg-[#10261C] border-[#16A34A]/60 hover:border-[#1668DC]',
        subtextClass: 'text-[#15803D] dark:text-[#86EFAC]',
      };
    case 'OCCUPIED':
      return {
        label: 'OCCUPIED',
        pillClass:
          'bg-[#1668DC] text-white border border-[#1668DC]',
        cardClass:
          'bg-[#EBF3FF]/80 dark:bg-[#132547] border-[#1668DC]/40',
        subtextClass: 'text-[#526484] dark:text-[#9AB0D4]',
      };
    case 'CLEANING':
      return {
        label: 'CLEANING',
        pillClass:
          'bg-[#FFFBEB] dark:bg-[#332409] text-[#92400E] dark:text-[#FCD34D] border border-[#F59E0B]/40',
        cardClass:
          'bg-[#FFFBEB]/80 dark:bg-[#2A200C] border-[#F59E0B]/60',
        subtextClass: 'text-[#92400E] dark:text-[#FDE68A]',
      };
    case 'MAINTENANCE':
      return {
        label: 'MAINTENANCE',
        pillClass:
          'bg-[#FFF1F0] dark:bg-[#3B1215] text-[#B91C1C] dark:text-[#FCA5A5] border border-[#FF4D4F]/40',
        cardClass:
          'bg-[#FFF1F0]/75 dark:bg-[#2D1418] border-[#FF4D4F]/50',
        subtextClass: 'text-[#B91C1C] dark:text-[#FCA5A5]',
      };
  }
}
