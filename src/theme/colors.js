// FinPulse - Dark luxury finance theme
// Inspired by Bloomberg Terminal meets modern fintech

export const Colors = {
  // Core backgrounds
  bg: '#0A0E17',
  bgCard: '#111827',
  bgCardAlt: '#1A2233',
  bgElevated: '#1F2937',
  bgModal: '#0D1320',
  bgInput: '#162032',

  // Primary accent - Electric Teal
  primary: '#00E5A0',
  primaryDim: '#00B87D',
  primaryGlow: 'rgba(0, 229, 160, 0.15)',
  primaryGlowStrong: 'rgba(0, 229, 160, 0.3)',

  // Secondary accent - Warm Gold
  accent: '#FFB830',
  accentDim: '#E5A020',
  accentGlow: 'rgba(255, 184, 48, 0.15)',

  // Status colors
  profit: '#00E5A0',
  loss: '#FF4757',
  warning: '#FFB830',
  info: '#5B8DEF',

  // Text hierarchy
  textPrimary: '#F0F4F8',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textInverse: '#0A0E17',

  // Borders
  border: '#1E293B',
  borderLight: '#2D3B4F',
  borderAccent: 'rgba(0, 229, 160, 0.3)',

  // Gradients (array pairs)
  gradientPrimary: ['#00E5A0', '#00B4D8'],
  gradientAccent: ['#FFB830', '#FF6B35'],
  gradientDanger: ['#FF4757', '#FF6B81'],
  gradientCard: ['#111827', '#1A2233'],
  gradientDark: ['#0A0E17', '#111827'],

  // Category colors for charts
  category: {
    mutualFund: '#00E5A0',
    fd: '#5B8DEF',
    pf: '#A78BFA',
    lic: '#FFB830',
    stocks: '#FF6B35',
    gold: '#F59E0B',
    realEstate: '#EC4899',
    crypto: '#06B6D4',
    food: '#FB923C',
    shopping: '#E879F9',
    travel: '#38BDF8',
    bills: '#F87171',
    entertainment: '#A3E635',
    health: '#2DD4BF',
    other: '#94A3B8',
  },

  // Card brand colors
  cardBrand: {
    visa: '#1A1F71',
    mastercard: '#EB001B',
    amex: '#006FCF',
    rupay: '#6C2D91',
  },

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.6)',
  shimmer: 'rgba(255, 255, 255, 0.05)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const FontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  xxxl: 28,
  hero: 36,
};

export const Shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  glow: (color) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  }),
};
