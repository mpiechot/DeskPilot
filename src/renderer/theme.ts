export type ThemeAnimation = Readonly<{
  durationMs: number;
  easing: string;
}>;

export type ThemeSound = Readonly<{
  asset: string;
  volume: number;
}>;

export type OptionalThemeEffect<T> = T | "disabled";
export type OptionalThemeEffectOverride<T> = T | "disabled" | "off";

const defaultThemePresentation = {
  "font-family-body":
    'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  "font-synthesis": "none",
  "text-rendering": "optimizeLegibility",
  "font-size-2xs": "0.56rem",
  "font-size-xs": "0.6rem",
  "font-size-sm": "0.68rem",
  "font-size-sm-emphasis": "0.7rem",
  "font-size-caption": "0.72rem",
  "font-size-caption-strong": "0.74rem",
  "font-size-control": "0.76rem",
  "font-size-label": "0.78rem",
  "font-size-body-small": "0.8rem",
  "font-size-body-compact": "0.82rem",
  "font-size-body-medium": "0.84rem",
  "font-size-body": "0.86rem",
  "font-size-body-relaxed": "0.88rem",
  "font-size-title-secondary": "1rem",
  "font-size-title": "1.45rem",
  "font-size-empty-state": "clamp(2rem, 5vw, 3.4rem)",
  "font-size-settings-title": "clamp(2rem, 5vw, 3rem)",
  "font-weight-strong": "700",
  "font-weight-control": "800",
  "font-weight-emphasis": "900",
  "line-height-tightest": "1",
  "line-height-title": "1.1",
  "line-height-compact": "1.15",
  "line-height-heading": "1.2",
  "line-height-copy-compact": "1.3",
  "line-height-copy": "1.35",
  "line-height-copy-relaxed": "1.4",
  "line-height-empty-state": "1.55",
  "letter-spacing-brand": "0.04em",
  "letter-spacing-eyebrow": "0.08em",
  "text-case-eyebrow": "uppercase",
  "border-width": "1px",
  "focus-outline-width": "3px",
  "focus-outline-offset": "2px",
  "radius-compact": "6px",
  "radius-small": "7px",
  "radius-control": "8px",
  "radius-toast": "10px",
  "radius-surface": "14px",
  "radius-illustration": "15px",
  "radius-navigation": "18px",
  "radius-empty-state": "20px",
  "radius-pill": "999px",
  "state-dragging-opacity": "0.46",
  "color-text": "#22252a",
  "color-heading": "#1c2025",
  "color-heading-secondary": "#20242a",
  "color-text-strong": "#302639",
  "color-text-muted": "#5c625d",
  "color-text-subtle": "#6d726c",
  "color-text-control": "#4f5852",
  "color-text-disabled": "#8a8d88",
  "color-text-on-dark": "#fffaf0",
  "color-text-on-navigation": "#e9d8f6",
  "color-text-on-navigation-muted": "#cfb8e4",
  "color-text-on-navigation-strong": "#fff7ff",
  "color-text-on-navigation-warning": "#f0d79c",
  "color-text-body-strong": "#302639",
  "color-text-accent-strong": "#59128a",
  "color-text-accent": "#6921a2",
  "color-text-accent-muted": "#702aaa",
  "color-text-accent-soft": "#69348b",
  "color-text-accent-subtle": "#79528e",
  "color-icon-accent": "#8c56b1",
  "color-text-warning": "#70480c",
  "color-text-warning-muted": "#7c5620",
  "color-text-warning-strong": "#5f4317",
  "color-text-danger": "#70352d",
  "color-text-danger-strong": "#7c2f27",
  "surface-canvas": "#f5f1e8",
  "surface-canvas-gradient-start": "rgba(245, 241, 232, 0.96)",
  "surface-canvas-gradient-end": "rgba(236,230,242,0.96)",
  "surface-navigation-start": "#352244",
  "surface-navigation-end": "#24182f",
  "surface-navigation-control": "rgba(255, 250, 240, 0.08)",
  "surface-navigation-selected": "#7835a9",
  "surface-brand": "#eed9fb",
  "surface-accent": "#f2e5fc",
  "surface-accent-secondary": "#efe0fa",
  "surface-accent-strong": "#352244",
  "surface-panel": "#fffaf0",
  "surface-panel-soft": "rgba(255, 250, 240, 0.62)",
  "surface-panel-raised": "rgba(255, 250, 240, 0.72)",
  "surface-panel-subtle": "rgba(255, 250, 240, 0.76)",
  "surface-panel-card": "rgba(255, 250, 240, 0.78)",
  "surface-panel-tab": "rgba(255, 250, 240, 0.82)",
  "surface-panel-opaque": "rgba(255, 250, 240, 0.9)",
  "surface-accent-soft": "rgba(242,229,252,0.66)",
  "surface-accent-raised": "rgba(242,229,252,0.72)",
  "surface-warning": "#fff0d2",
  "surface-warning-muted": "#f0e4c7",
  "surface-warning-soft": "rgba(240, 228, 199, 0.78)",
  "surface-danger": "#f8dfda",
  "surface-disabled": "#ebe4d8",
  "border-navigation": "#24182f",
  "border-navigation-control": "rgba(225,191,255,0.42)",
  "border-navigation-selected": "#d38aff",
  "border-brand": "#b58acc",
  "border-content": "#cbbbd5",
  "border-accent": "#a15bc8",
  "border-accent-soft": "#d9bce9",
  "border-accent-muted": "#dfc9ee",
  "border-section": "#d8cbe2",
  "border-control": "#c9c0b2",
  "border-panel": "#d2cabc",
  "border-subtle": "#d7d0c2",
  "border-card": "#d8d1c3",
  "border-note": "#d9d1c3",
  "border-danger": "#d0b6ad",
  "border-danger-strong": "#c67f77",
  "border-warning": "#c99b55",
  "border-warning-muted": "#c7a35c",
  "focus-ring": "rgba(191,64,255,0.35)",
  "selection-ring": "rgba(191,64,255,0.20)",
  "shadow-navigation": "0 10px 24px rgba(36,24,47,0.2)",
  "shadow-brand": "0 2px 8px rgba(36,24,47,0.18)",
  "shadow-navigation-selected":
    "0 0 0 3px rgba(191,64,255,0.30), 0 3px 10px rgba(36,24,47,0.22)",
  "shadow-toast": "0 8px 24px rgba(36,24,47,0.16)",
  "shadow-control": "0 4px 14px rgba(36,24,47,0.18)"
} as const;

export type ThemePresentationToken = keyof typeof defaultThemePresentation;
export type ThemePresentation = Readonly<Record<ThemePresentationToken, string>>;

export type ThemeAssetId =
  | "brand-dp"
  | "browser-pilot"
  | "keyboard"
  | "lightbulb"
  | "settings";

export type ThemeAssets = Readonly<{
  brand: ThemeAssetId;
  settingsTheme: ThemeAssetId;
  navigation: Readonly<{
    browser: ThemeAssetId;
    desktop: ThemeAssetId;
    environment: ThemeAssetId;
    settings: ThemeAssetId;
  }>;
}>;

export type ThemeEffects = Readonly<{
  animations: Readonly<{
    toastEntrance: OptionalThemeEffect<ThemeAnimation>;
  }>;
  sounds: Readonly<{
    notification: OptionalThemeEffect<ThemeSound>;
  }>;
}>;

export type ResolvedTheme = Readonly<{
  id: string;
  name: string;
  presentation: ThemePresentation;
  assets: ThemeAssets;
  effects: ThemeEffects;
}>;

export type ThemeOverlay = Readonly<{
  id?: string;
  name?: string;
  presentation?: Partial<ThemePresentation>;
  assets?: Readonly<{
    brand?: ThemeAssetId;
    settingsTheme?: ThemeAssetId;
    navigation?: Partial<ThemeAssets["navigation"]>;
  }>;
  effects?: Readonly<{
    animations?: Readonly<{
      toastEntrance?: OptionalThemeEffectOverride<ThemeAnimation>;
    }>;
    sounds?: Readonly<{
      notification?: OptionalThemeEffectOverride<ThemeSound>;
    }>;
  }>;
}>;

const defaultThemeValue: ResolvedTheme = {
  id: "default",
  name: "Default Theme",
  presentation: defaultThemePresentation,
  assets: {
    brand: "brand-dp",
    settingsTheme: "lightbulb",
    navigation: {
      browser: "browser-pilot",
      desktop: "keyboard",
      environment: "lightbulb",
      settings: "settings"
    }
  },
  effects: {
    animations: {
      toastEntrance: "disabled"
    },
    sounds: {
      notification: "disabled"
    }
  }
};

function resolveOptionalEffect<T>(
  override: OptionalThemeEffectOverride<T> | undefined,
  fallback: OptionalThemeEffect<T>
): OptionalThemeEffect<T> {
  if (override === undefined) {
    return fallback;
  }

  return override === "off" ? "disabled" : override;
}

export const defaultTheme = resolveTheme();
export const darkTheme = resolveTheme({
  id: "dark",
  name: "Dark / Neon Violet",
  presentation: {
  "color-text": "#e9e5ef",
  "color-heading": "#faf7ff",
  "color-heading-secondary": "#f2eafa",
  "color-text-strong": "#f1e8fa",
  "color-text-muted": "#b9afc5",
  "color-text-subtle": "#a59ab3",
  "color-text-control": "#d7cce3",
  "color-text-disabled": "#82788d",
  "color-text-on-dark": "#fff7ff",
  "color-text-on-navigation": "#e9d8f6",
  "color-text-on-navigation-muted": "#baa9cb",
  "color-text-on-navigation-strong": "#fff7ff",
  "color-text-on-navigation-warning": "#f6d794",
  "color-text-body-strong": "#f2eafa",
  "color-text-accent-strong": "#e7b6ff",
  "color-text-accent": "#d899ff",
  "color-text-accent-muted": "#cf75ff",
  "color-text-accent-soft": "#d4a0f4",
  "color-text-accent-subtle": "#c08be0",
  "color-icon-accent": "#cf75ff",
  "color-text-warning": "#ffdc90",
  "color-text-warning-muted": "#edc77c",
  "color-text-warning-strong": "#ffe6b4",
  "color-text-danger": "#ffb3b0",
  "color-text-danger-strong": "#ffc4c0",
  "surface-canvas": "#111118",
  "surface-canvas-gradient-start": "#111118",
  "surface-canvas-gradient-end": "#15121e",
  "surface-navigation-start": "#20172c",
  "surface-navigation-end": "#19131f",
  "surface-navigation-control": "#2a2235",
  "surface-navigation-selected": "#56316f",
  "surface-brand": "#3a2450",
  "surface-accent": "#30203e",
  "surface-accent-secondary": "#362346",
  "surface-accent-strong": "#593275",
  "surface-panel": "#1d1d29",
  "surface-panel-soft": "#1a1924",
  "surface-panel-raised": "#242230",
  "surface-panel-subtle": "#21202c",
  "surface-panel-card": "#242230",
  "surface-panel-tab": "#262332",
  "surface-panel-opaque": "#1d1d29",
  "surface-accent-soft": "#282035",
  "surface-accent-raised": "#392747",
  "surface-warning": "#3d301d",
  "surface-warning-muted": "#3a3023",
  "surface-warning-soft": "#352c20",
  "surface-danger": "#42252d",
  "surface-disabled": "#24232d",
  "border-navigation": "#393044",
  "border-navigation-control": "#544261",
  "border-navigation-selected": "#bf40ff",
  "border-brand": "#a34ae1",
  "border-content": "#3a3347",
  "border-accent": "#bf40ff",
  "border-accent-soft": "#69417e",
  "border-accent-muted": "#51375f",
  "border-section": "#40364e",
  "border-control": "#554962",
  "border-panel": "#3f364c",
  "border-subtle": "#3c3448",
  "border-card": "#443950",
  "border-note": "#40354b",
  "border-danger": "#7d424e",
  "border-danger-strong": "#bc6575",
  "border-warning": "#a47c3d",
  "border-warning-muted": "#826738",
  "focus-ring": "rgba(191,64,255,0.50)",
  "selection-ring": "rgba(191,64,255,0.28)",
  "shadow-navigation": "0 6px 20px rgba(0,0,0,0.38)",
  "shadow-brand": "0 2px 8px rgba(0,0,0,0.3)",
  "shadow-navigation-selected": "0 0 0 2px rgba(191,64,255,0.4), 0 0 12px rgba(191,64,255,0.3)",
  "shadow-toast": "0 8px 24px rgba(0,0,0,0.38)",
  "shadow-control": "0 4px 14px rgba(0,0,0,0.35)"
}
});
export const availableThemes: readonly ResolvedTheme[] = [defaultTheme, darkTheme];

export function resolveTheme(overlay: ThemeOverlay = {}): ResolvedTheme {
  return {
    id: overlay.id ?? defaultThemeValue.id,
    name: overlay.name ?? defaultThemeValue.name,
    presentation: {
      ...defaultThemeValue.presentation,
      ...overlay.presentation
    },
    assets: {
      brand: overlay.assets?.brand ?? defaultThemeValue.assets.brand,
      settingsTheme: overlay.assets?.settingsTheme ?? defaultThemeValue.assets.settingsTheme,
      navigation: {
        ...defaultThemeValue.assets.navigation,
        ...overlay.assets?.navigation
      }
    },
    effects: {
      animations: {
        toastEntrance: resolveOptionalEffect(
          overlay.effects?.animations?.toastEntrance,
          defaultThemeValue.effects.animations.toastEntrance
        )
      },
      sounds: {
        notification: resolveOptionalEffect(
          overlay.effects?.sounds?.notification,
          defaultThemeValue.effects.sounds.notification
        )
      }
    }
  };
}

export function themeToCssCustomProperties(theme: ResolvedTheme): Record<`--theme-${string}`, string> {
  return Object.fromEntries(
    Object.entries(theme.presentation).map(([token, value]) => [`--theme-${token}`, value])
  ) as Record<`--theme-${string}`, string>;
}
