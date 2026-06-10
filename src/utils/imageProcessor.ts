import { StyleProfile } from "../types";

// Helper: Convert RGB to HSL
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

// Helper: Convert HSL to RGB
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h /= 360;
  s /= 100;
  l /= 100;
  let r = l;
  let g = l;
  let b = l;

  if (s !== 0) {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

// Helper: Parse Hex Color
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

// Map hue component to color grading channel
function getChannelKey(hue: number): "red" | "orange" | "yellow" | "green" | "cyan" | "blue" | "purple" | "magenta" {
  if (hue >= 345 || hue < 15) return "red";
  if (hue >= 15 && hue < 45) return "orange";
  if (hue >= 45 && hue < 75) return "yellow";
  if (hue >= 75 && hue < 155) return "green";
  if (hue >= 155 && hue < 185) return "cyan";
  if (hue >= 185 && hue < 255) return "blue";
  if (hue >= 255 && hue < 305) return "purple";
  return "magenta";
}

/**
 * Processes an image using HTML5 Canvas according to style profile sliders and strength intensity.
 */
export function processImage(
  imageSource: HTMLImageElement,
  profile: StyleProfile,
  intensity: number, // 0 to 100
  options: { maxWidth?: number; maxHeight?: number } = {}
): Promise<string> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      resolve(imageSource.src);
      return;
    }

    // Determine target dimensions
    let width = imageSource.naturalWidth || imageSource.width;
    let height = imageSource.naturalHeight || imageSource.height;

    // Constrain size for fast performance if requested
    if (options.maxWidth && width > options.maxWidth) {
      height = Math.round((height * options.maxWidth) / width);
      width = options.maxWidth;
    }
    if (options.maxHeight && height > options.maxHeight) {
      width = Math.round((width * options.maxHeight) / height);
      height = options.maxHeight;
    }

    canvas.width = width;
    canvas.height = height;

    // Draw raw image onto canvas
    ctx.drawImage(imageSource, 0, 0, width, height);

    if (intensity === 0) {
      resolve(canvas.toDataURL("image/jpeg", 0.95));
      return;
    }

    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    const len = data.length;

    // Intensity scaling factor (0.0 to 1.0)
    const factor = intensity / 100;

    // Precalculate general settings
    const tempAdjust = profile.temperature * factor; // -100 to 100
    const tintAdjust = profile.tint * factor;       // -100 to 100
    
    // Brightness offset: map -100 -> -100, 100 -> 100 values to appropriate scaling
    const brightOffset = (profile.brightness * 1.5) * factor; // -150 to +150
    const contrastFactor = 1 + (profile.contrast / 100) * factor * 0.8; // e.g. 0.2 to 1.8
    const satMultiplier = 1 + (profile.saturation / 100) * factor; // 0 (grayscale) to 2 (vivid)

    // Highlights & Shadows factors
    const highlightAdjust = profile.highlights * factor * 0.5; // -50 to 50
    const shadowAdjust = profile.shadows * factor * 0.5;       // -50 to 50

    // Split toning RGBs
    const hlTint = profile.split_toning.highlights_color !== "#none" && profile.split_toning.highlights_color !== "none"
      ? hexToRgb(profile.split_toning.highlights_color)
      : null;
    const hlTintSat = (profile.split_toning.highlights_saturation / 100) * factor;

    const shTint = profile.split_toning.shadows_color !== "#none" && profile.split_toning.shadows_color !== "none"
      ? hexToRgb(profile.split_toning.shadows_color)
      : null;
    const shTintSat = (profile.split_toning.shadows_saturation / 100) * factor;

    // Process each pixel
    for (let i = 0; i < len; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // 1. Temperature & Tint Adjustment (Photographic White Balance)
      // Warmth (tempAdjust > 0: add red, subtract blue. cool: reverse)
      r += tempAdjust * 0.6;
      b -= tempAdjust * 0.6;

      // Tint (tintAdjust > 0: add red/blue/magenta, subtract green)
      g -= tintAdjust * 0.5;
      r += tintAdjust * 0.25;
      b += tintAdjust * 0.25;

      // 2. Exposure/Brightness and Contrast
      // Brightness offset
      r += brightOffset;
      g += brightOffset;
      b += brightOffset;

      // Contrast scaling around center grayscale weight (127.5)
      r = (r - 127.5) * contrastFactor + 127.5;
      g = (g - 127.5) * contrastFactor + 127.5;
      b = (b - 127.5) * contrastFactor + 127.5;

      // Calculate relative luminance (standard REC 601 coefficients)
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // 3. Highlights & Shadows Adjustments
      if (lum > 127.5) {
        // Pixel is in highlights sector
        const hlWeight = (lum - 127.5) / 127.5; // 0.0 to 1.0
        r += highlightAdjust * hlWeight;
        g += highlightAdjust * hlWeight;
        b += highlightAdjust * hlWeight;
      } else {
        // Pixel is in shadows sector
        const shWeight = (127.5 - lum) / 127.5; // 0.0 to 1.0
        r += shadowAdjust * shWeight;
        g += shadowAdjust * shWeight;
        b += shadowAdjust * shWeight;
      }

      // Re-constrain RGB bounds to prevent overflow crashes prior to advanced toning
      r = Math.max(0, Math.min(255, r));
      g = Math.max(0, Math.min(255, g));
      b = Math.max(0, Math.min(255, b));

      // 4. Color-Grading HSL channels (Selective adjustments)
      let [h, s, l] = rgbToHsl(r, g, b);
      const chKey = getChannelKey(h);
      const chConfig = profile.color_grading_recipe[chKey];

      if (chConfig) {
        h += chConfig.hue * factor * 0.3; // Hue shift within bounds
        if (h < 0) h += 360;
        if (h >= 360) h -= 360;

        // Apply selective saturation and luminance shifts
        s *= (1 + (chConfig.sat / 100) * factor);
        l += (chConfig.lum * 0.3) * factor;

        s = Math.max(0, Math.min(100, s));
        l = Math.max(0, Math.min(100, l));
      }

      // Convert back to RGB
      const [newR, newG, newB] = hslToRgb(h, s, l);
      r = newR;
      g = newG;
      b = newB;

      // 5. Global Saturation adjustment
      const finalLum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = finalLum + (r - finalLum) * satMultiplier;
      g = finalLum + (g - finalLum) * satMultiplier;
      b = finalLum + (b - finalLum) * satMultiplier;

      // 6. Split Toning Tint application
      if (hlTint && finalLum > 127.5) {
        const hlFactor = ((finalLum - 127.5) / 127.5) * hlTintSat;
        r = r * (1 - hlFactor) + hlTint.r * hlFactor;
        g = g * (1 - hlFactor) + hlTint.g * hlFactor;
        b = b * (1 - hlFactor) + hlTint.b * hlFactor;
      } else if (shTint && finalLum <= 127.5) {
        const shFactor = ((127.5 - finalLum) / 127.5) * shTintSat;
        r = r * (1 - shFactor) + shTint.r * shFactor;
        g = g * (1 - shFactor) + shTint.g * shFactor;
        b = b * (1 - shFactor) + shTint.b * shFactor;
      }

      // Bounds safeguard
      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }

    // 7. Add Radial Vignette Shading (dark borders)
    if (profile.vignette > 0) {
      const vignetteIntensity = (profile.vignette / 100) * factor * 0.8;
      const centerX = width / 2;
      const centerY = height / 2;
      const maxDistance = Math.sqrt(centerX * centerX + centerY * centerY);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const dx = x - centerX;
          const dy = y - centerY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const ratio = dist / maxDistance; // 0 at center, 1 at corner

          // Darken towards edge
          if (ratio > 0.4) {
            const darken = 1 - (ratio - 0.4) * vignetteIntensity;
            imgData.data[idx] *= darken;
            imgData.data[idx + 1] *= darken;
            imgData.data[idx + 2] *= darken;
          }
        }
      }
    }

    // 8. Add Organic Film Grain Noise
    if (profile.grain > 0) {
      const grainMax = (profile.grain / 100) * factor * 25; // max random offset size
      for (let i = 0; i < len; i += 4) {
        // Simulating film luminance grain: grain is visible in midtones and slightly less in dark/white
        const l1 = 0.299 * imgData.data[i] + 0.587 * imgData.data[i+1] + 0.114 * imgData.data[i+2];
        const weight = Math.sin((l1 / 255) * Math.PI); // Peak grain in the midtones (127)
        
        const noise = (Math.random() - 0.5) * grainMax * weight;
        imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + noise));
        imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + noise));
        imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + noise));
      }
    }

    // Recommit modified pixel buffers to the element
    ctx.putImageData(imgData, 0, 0);
    resolve(canvas.toDataURL("image/jpeg", 0.95));
  });
}
