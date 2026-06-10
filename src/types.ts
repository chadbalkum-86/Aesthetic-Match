export interface ColorGradingChannel {
  hue: number;        // -100 to 100
  sat: number;        // -100 to 100
  lum: number;        // -100 to 100
}

export interface ColorGradingRecipe {
  red: ColorGradingChannel;
  orange: ColorGradingChannel;
  yellow: ColorGradingChannel;
  green: ColorGradingChannel;
  cyan: ColorGradingChannel;
  blue: ColorGradingChannel;
  purple: ColorGradingChannel;
  magenta: ColorGradingChannel;
}

export interface SplitToning {
  highlights_color: string;      // hex string or "none"
  highlights_saturation: number;  // 0 to 100
  shadows_color: string;         // hex string or "none"
  shadows_saturation: number;    // 0 to 100
}

export interface StyleProfile {
  mood: string;
  lighting: string;
  temperature: number;      // -100 to 100
  tint: number;             // -100 to 100
  brightness: number;       // -100 to 100
  contrast: number;         // -100 to 100
  saturation: number;       // -100 to 100
  highlights: number;       // -100 to 100
  shadows: number;          // -100 to 100
  grain: number;            // 0 to 100
  vignette: number;         // 0 to 100
  color_palette: string[];  // 5 HEX colors
  color_grading_recipe: ColorGradingRecipe;
  split_toning: SplitToning;
  editing_strategy: string;
}

export interface PresetStyle {
  id: string;
  name: string;
  description: string;
  thumbnail: string; // CDNs or beautiful gradients
  profile: StyleProfile;
}

export type ViewMode = "split" | "side-by-side" | "toggle";
export type ActiveTab = "adjust" | "palette" | "recipe" | "strategy" | "compare";
