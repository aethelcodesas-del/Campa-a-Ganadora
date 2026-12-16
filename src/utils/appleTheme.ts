export type AppleThemeId = 'ios-blue';

export interface AppleThemeDefinition {
  id: AppleThemeId;
  name: string;
  shortName: string;
  subtitle: string;
  appearance: 'dark';
  accent: string;
  accentSecondary: string;
  accentTertiary: string;
  swatchGradient: string;
  buttonGradient: string;
  heroGradient: string;
  glowRgba: string;
  canvasBg: string;
  surfaceBg: string;
  textPrimary: string;
  textSecondary: string;
  ringColor: string;
}

/**
 * Paleta Comercial Única Apple iOS (Sapphire Blue & Liquid Glass).
 * Diseñada para atractivo comercial universal, confianza ejecutiva y legibilidad WCAG AA.
 */
export const APPLE_COMMERCIAL_THEME: AppleThemeDefinition = {
  id: 'ios-blue',
  name: 'Apple Sapphire iOS',
  shortName: 'Apple iOS',
  subtitle: 'System Blue, Sky Cyan & Liquid Glass',
  appearance: 'dark',
  accent: '#0A84FF',
  accentSecondary: '#64D2FF',
  accentTertiary: '#5E5CE6',
  swatchGradient: 'linear-gradient(135deg, #0A84FF 0%, #32ADE6 55%, #64D2FF 100%)',
  buttonGradient: 'linear-gradient(135deg, #007AFF 0%, #0A84FF 55%, #5E5CE6 100%)',
  heroGradient: 'linear-gradient(135deg, #FFFFFF 0%, #64D2FF 45%, #0A84FF 100%)',
  glowRgba: 'rgba(10, 132, 255, 0.34)',
  canvasBg: '#040812',
  surfaceBg: 'rgba(10, 22, 44, 0.72)',
  textPrimary: '#F5F5F7',
  textSecondary: '#9CA8BA',
  ringColor: 'rgba(10, 132, 255, 0.5)',
};

export const APPLE_THEMES: AppleThemeDefinition[] = [APPLE_COMMERCIAL_THEME];
export const DEFAULT_APPLE_THEME_ID: AppleThemeId = 'ios-blue';

export function getAppleThemeDefinition(): AppleThemeDefinition {
  return APPLE_COMMERCIAL_THEME;
}

export function applyAppleThemeToDocument(): AppleThemeDefinition {
  const def = APPLE_COMMERCIAL_THEME;
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-apple-theme', def.id);
    root.setAttribute('data-apple-appearance', def.appearance);
    root.style.setProperty('--apple-accent', def.accent);
    root.style.setProperty('--apple-accent-2', def.accentSecondary);
    root.style.setProperty('--apple-accent-3', def.accentTertiary);
    root.style.setProperty('--apple-gradient', def.buttonGradient);
    root.style.setProperty('--apple-hero-gradient', def.heroGradient);
    root.style.setProperty('--apple-glow', def.glowRgba);
    root.style.setProperty('--apple-canvas', def.canvasBg);
    root.style.setProperty('--apple-surface', def.surfaceBg);
    root.style.setProperty('--apple-text', def.textPrimary);
    root.style.setProperty('--apple-text-secondary', def.textSecondary);
    root.style.setProperty('--apple-ring', def.ringColor);
  }
  return def;
}

export function initAppleTheme(): AppleThemeDefinition {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('app_apple_theme_palette');
    } catch {
      // ignore
    }
  }
  return applyAppleThemeToDocument();
}

export function useAppleTheme() {
  return {
    themeId: APPLE_COMMERCIAL_THEME.id,
    theme: APPLE_COMMERCIAL_THEME,
    themes: APPLE_THEMES,
    isLightApple: false,
    selectTheme: () => APPLE_COMMERCIAL_THEME,
  };
}
