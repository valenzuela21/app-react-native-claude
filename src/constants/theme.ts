/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform, type ViewStyle } from 'react-native';

/**
 * Palette.
 *
 * `background` is the canvas, `backgroundElement` is the raised surface cards
 * sit on, and `surfaceMuted` is for inputs and inner wells. The `*Muted`
 * variants of the semantic colors are tinted backgrounds meant to carry their
 * solid counterpart as foreground — never text on text.
 *
 * Both palettes must declare exactly the same keys: `ThemeColor` is their
 * intersection, so a key missing from one side silently disappears.
 */
export const Colors = {
  light: {
    text: '#0C1016',
    background: '#F4F6F9',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E8F1FD',
    surfaceMuted: '#EDF0F5',
    textSecondary: '#5A6472',
    border: '#E2E6EC',
    borderStrong: '#C7CED8',
    primary: '#1565D8',
    onPrimary: '#FFFFFF',
    primaryMuted: '#E6EFFC',
    success: '#157F4F',
    successMuted: '#E2F5EB',
    warning: '#9A5B00',
    warningMuted: '#FBEFDA',
    danger: '#C62A2F',
    dangerMuted: '#FBE7E7',
    shadow: '#0C1016',
    overlay: 'rgba(12, 16, 22, 0.45)',
  },
  dark: {
    text: '#F2F5F8',
    background: '#0B0E12',
    backgroundElement: '#171B21',
    backgroundSelected: '#1E2A36',
    surfaceMuted: '#1F242B',
    textSecondary: '#A3ABB8',
    border: '#272C34',
    borderStrong: '#39414D',
    primary: '#4DA2F5',
    onPrimary: '#06131F',
    primaryMuted: '#132637',
    success: '#4CC38A',
    successMuted: '#102A20',
    warning: '#FFB224',
    warningMuted: '#2C1F08',
    danger: '#FF6369',
    dangerMuted: '#2F1517',
    shadow: '#000000',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Corner radius scale. Kept separate from `Spacing` so the two can diverge. */
export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/**
 * Soft elevation for raised surfaces.
 *
 * The classic `shadow*` props are used rather than `boxShadow` because
 * react-native-web maps them to CSS and Android needs `elevation` regardless,
 * which keeps one definition working on all three platforms.
 */
export function elevation(level: 1 | 2, shadowColor: string): ViewStyle {
  if (level === 1) {
    return {
      shadowColor,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.07,
      shadowRadius: 3,
      elevation: 1,
    };
  }

  return {
    shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  };
}

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;

/**
 * Space reserved at the top of tab screens for the web tab bar, which is
 * absolutely positioned over the content in `components/app-tabs.web.tsx`.
 * Zero on native, where the tab bar is a real native bar.
 */
export const WebTopBarInset = Platform.select({ web: 84 }) ?? 0;

export const MaxContentWidth = 800;
