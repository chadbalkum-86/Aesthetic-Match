import { PresetStyle } from "./types";

export const PRESETS: PresetStyle[] = [
  {
    id: "golden-hour-film",
    name: "Golden Hour Film",
    description: "Analog photographic film style with warm organic glows and rich sun-kissed nostalgia.",
    thumbnail: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=150&h=150&q=80",
    profile: {
      mood: "vintage-gold",
      lighting: "Soft backlighting with dynamic lens flare and golden highlights",
      temperature: 35,
      tint: 10,
      brightness: 5,
      contrast: 15,
      saturation: 12,
      highlights: 15,
      shadows: 8,
      grain: 20,
      vignette: 15,
      color_palette: ["#faba5a", "#e08d3c", "#baa283", "#7a5c3e", "#3a210f"],
      color_grading_recipe: {
        red: { hue: 5, sat: 15, lum: 5 },
        orange: { hue: 2, sat: 20, lum: 8 },
        yellow: { hue: -5, sat: 10, lum: 3 },
        green: { hue: -15, sat: -25, lum: -5 },
        cyan: { hue: 0, sat: -20, lum: -10 },
        blue: { hue: -10, sat: -30, lum: -15 },
        purple: { hue: 0, sat: -10, lum: 0 },
        magenta: { hue: 5, sat: 5, lum: 0 }
      },
      split_toning: {
        highlights_color: "#ffd59a",
        highlights_saturation: 15,
        shadows_color: "#2f3e46",
        shadows_saturation: 8
      },
      editing_strategy: "Warm up temperature substantially (+35). Lift shadows slightly and increase highlight roll-off. Moderate grain configuration (+20) to evoke nostalgic 35mm film stock. Shift green saturation down to make autumnal colors pop."
    }
  },
  {
    id: "cinematic-teal-orange",
    name: "Cinematic Indigo & Rust",
    description: "Deep teal shadows balanced by warm skin highlights, iconic of cinematic narrative styles.",
    thumbnail: "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&w=150&h=150&q=80",
    profile: {
      mood: "cinematic-drama",
      lighting: "High contrast chiaroscuro-inspired side lighting",
      temperature: 15,
      tint: -5,
      brightness: -2,
      contrast: 30,
      saturation: -5,
      highlights: 5,
      shadows: -15,
      grain: 10,
      vignette: 25,
      color_palette: ["#124e5c", "#0b2630", "#eb7d44", "#d4a373", "#121d24"],
      color_grading_recipe: {
        red: { hue: -5, sat: 10, lum: -2 },
        orange: { hue: 5, sat: 30, lum: 12 },
        yellow: { hue: 10, sat: -15, lum: -5 },
        green: { hue: 25, sat: -40, lum: -15 },
        cyan: { hue: -10, sat: 20, lum: -5 },
        blue: { hue: -5, sat: 25, lum: -10 },
        purple: { hue: 0, sat: -10, lum: 0 },
        magenta: { hue: 0, sat: 0, lum: 0 }
      },
      split_toning: {
        highlights_color: "#fbc396",
        highlights_saturation: 20,
        shadows_color: "#0a2633",
        shadows_saturation: 25
      },
      editing_strategy: "Inject strong cinematic contrast (+30) and split-tone shadows with deep teal-blue while preserving skin tones via Rust/Orange saturation boost (+30). Mute extraneous green and yellow channels to concentrate viewer attention on the subject."
    }
  },
  {
    id: "airy-pastel-editorial",
    name: "Airy Pastel Editorial",
    description: "Luminous whites, bright pastel tints, and soft low-contoured tones for fashion & weddings.",
    thumbnail: "https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=150&h=150&q=80",
    profile: {
      mood: "bright-airy",
      lighting: "Diffused high-key ambient light with delicate shadows",
      temperature: 8,
      tint: 12,
      brightness: 25,
      contrast: -15,
      saturation: 10,
      highlights: -10,
      shadows: 25,
      grain: 5,
      vignette: 0,
      color_palette: ["#f5ebe0", "#e3d5ca", "#d5bdaf", "#e63946", "#fdf0d5"],
      color_grading_recipe: {
        red: { hue: 5, sat: 5, lum: 10 },
        orange: { hue: 2, sat: 10, lum: 15 },
        yellow: { hue: 5, sat: -10, lum: 10 },
        green: { hue: 10, sat: -15, lum: 12 },
        cyan: { hue: 0, sat: 0, lum: 0 },
        blue: { hue: 5, sat: 15, lum: 15 },
        purple: { hue: 0, sat: 0, lum: 0 },
        magenta: { hue: 10, sat: 10, lum: 5 }
      },
      split_toning: {
        highlights_color: "#fbfffe",
        highlights_saturation: 0,
        shadows_color: "#ffffff",
        shadows_saturation: 0
      },
      editing_strategy: "Increase brightness significantly (+25) while reducing overall contrast (-15) to pull up shadows (+25) into a dreamlike pastel grade. Mute highlights slightly to avoid clipping. Ideal for bridal captures, botanical spaces, or soft editorial products."
    }
  },
  {
    id: "dark-noir-classic",
    name: "Silver Halide Monochrome",
    description: "Classic high-contrast silver monochrome with deep shadows and gleaming highlights.",
    thumbnail: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=150&h=150&q=80",
    profile: {
      mood: "dark-noir",
      lighting: "Harsh directional focus and deep noir shadows",
      temperature: 0,
      tint: 0,
      brightness: -5,
      contrast: 40,
      saturation: -100, // True Monochromatic
      highlights: 20,
      shadows: -30,
      grain: 35,
      vignette: 30,
      color_palette: ["#ffffff", "#cccccc", "#888888", "#333333", "#000000"],
      color_grading_recipe: {
        red: { hue: 0, sat: -100, lum: 10 },
        orange: { hue: 0, sat: -100, lum: 5 },
        yellow: { hue: 0, sat: -100, lum: 0 },
        green: { hue: 0, sat: -100, lum: -15 },
        cyan: { hue: 0, sat: -100, lum: 0 },
        blue: { hue: 0, sat: -100, lum: -20 }, // Crushes blue skies
        purple: { hue: 0, sat: -100, lum: 0 },
        magenta: { hue: 0, sat: -100, lum: 0 }
      },
      split_toning: {
        highlights_color: "#none",
        highlights_saturation: 0,
        shadows_color: "#none",
        shadows_saturation: 0
      },
      editing_strategy: "Strip all saturation completely (-100). Push contrast aggressively (+40) and restrict shadow details (-30) to evoke a physical silver-halide black and white darkroom print. Add substantial organic noise grain (+35) and deep vignette shading (+30)."
    }
  },
  {
    id: "moody-forest-emerald",
    name: "Moody Sage & Whiskey",
    description: "Earthy, organic vibes featuring muted forest greens, warm cedarwood wood tones, and cool mist.",
    thumbnail: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=150&h=150&q=80",
    profile: {
      mood: "moody-earthy",
      lighting: "Atmospheric, soft overcast sky lighting",
      temperature: -5,
      tint: -8,
      brightness: -8,
      contrast: 15,
      saturation: -18,
      highlights: -12,
      shadows: -5,
      grain: 15,
      vignette: 20,
      color_palette: ["#2d4a22", "#1d2a1c", "#875e3b", "#baa183", "#121b14"],
      color_grading_recipe: {
        red: { hue: 10, sat: -10, lum: -5 },
        orange: { hue: -5, sat: 15, lum: 5 },
        yellow: { hue: -10, sat: -25, lum: -10 },
        green: { hue: -20, sat: -35, lum: -20 }, // shifts greens slightly yellow-brown and desaturates
        cyan: { hue: 10, sat: -15, lum: -10 },
        blue: { hue: -15, sat: -20, lum: -15 },
        purple: { hue: 0, sat: 0, lum: 0 },
        magenta: { hue: 0, sat: 0, lum: 0 }
      },
      split_toning: {
        highlights_color: "#eae2cc",
        highlights_saturation: 10,
        shadows_color: "#182c20",
        shadows_saturation: 12
      },
      editing_strategy: "Lower overall exposure slightly (-8). De-saturate and shift the greens (-35% saturation, -20% hue) to evoke a rainy Nordic woodland vibe. Warm wood tones (orange/brown) are slightly boosted to offer beautiful earthy focus points against dark shadows."
    }
  }
];
