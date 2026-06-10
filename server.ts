import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Configure high payload limits for raw base64 image uploading
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Route - Get current system status
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      models: ["gemini-3.5-flash", "gemini-2.5-flash-image"],
    });
  });

  // API Route - Analyze Reference Image Style
  app.post("/api/analyze-style", async (req, res) => {
    try {
      const { image, mimeType } = req.body;

      if (!image || !mimeType) {
        return res.status(400).json({ error: "Missing image data or mimeType" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "API Key Error",
          message: "GEMINI_API_KEY is not configured in the server environment. Please define it in your Secrets.",
        });
      }

      // Format image for Gemini SDK inlineData
      const imagePart = {
        inlineData: {
          data: image,
          mimeType: mimeType,
        },
      };

      const prompt = `Analyze this reference style image. Extract its core photographic DNA, aesthetic essence, and color grading details. 
You must output a highly precise JSON containing aesthetic properties that can be mapped to sliders and color palettes to style-transfer a raw target photo.

Return a JSON object with this exact structure:
{
  "mood": "vintage-gold | cinematic-drama | moody-earthy | bright-airy | high-contrast-editorial | dark-noir | cyber-vibrant",
  "lighting": "Description of lighting style (e.g., 'Soft diffused backlighting', 'Hard directional shadow contrast', etc.)",
  "temperature": -50, // integer from -100 (cool/blue-shifted) to 100 (warm/yellow-shifted)
  "tint": 15,       // integer from -100 (green tint) to 100 (magenta/pink-shifted tint)
  "brightness": 5, // integer from -100 to 100
  "contrast": 25,   // integer from -100 to 100
  "saturation": -15, // integer from -100 to 100
  "highlights": 10, // integer from -100 to 100 (highlights boost/reduce)
  "shadows": -10,  // integer from -100 to 100 (shadows boost/reduce)
  "grain": 15,     // integer from 0 (no film grain) to 100 (extreme grain)
  "vignette": 20,  // integer from 0 (none) to 100 (ambient heavy dark-edges)
  "color_palette": ["HEX1", "HEX2", "HEX3", "HEX4", "HEX5"], // Array of exactly 5 dominant hex-code strings representing the primary aesthetic color swatches
  "color_grading_recipe": {
    "red": { "hue": 0, "sat": 10, "lum": -5 },     // sliders from -100 to 100
    "orange": { "hue": 5, "sat": 25, "lum": 10 },
    "yellow": { "hue": -5, "sat": -20, "lum": 5 },
    "green": { "hue": 15, "sat": -50, "lum": -10 }, // e.g. muted greens
    "blue": { "hue": -10, "sat": -15, "lum": -15 },
    "purple": { "hue": 0, "sat": 0, "lum": 0 },
    "magenta": { "hue": 0, "sat": 0, "lum": 0 }
  },
  "split_toning": {
    "highlights_color": "#HEX_OR_NONE",     // Color tint applied to highlights
    "highlights_saturation": 10,            // Tint opacity/saturation (0 - 100)
    "shadows_color": "#HEX_OR_NONE",        // Color tint applied to shadows
    "shadows_saturation": 15               // Tint opacity/saturation (0 - 100)
  },
  "editing_strategy": "A short, descriptive prompt describing how a photographer should color grade, tone, style, and post-process a raw photo to look like this reference."
}

DO NOT wrap the response in markdown blocks or any other characters. Return ONLY a valid JSON string.`;

      // Call gemini-3.5-flash for visual styling analysis
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [imagePart, prompt],
        config: {
          responseMimeType: "application/json",
        },
      });

      const text = response.text || "{}";
      const styleProfile = JSON.parse(text.trim());

      res.json({ success: true, styleProfile });
    } catch (error: any) {
      console.error("Style analysis error:", error);
      res.status(500).json({
        error: "Style Analysis Failed",
        message: error.message || "An unknown error occurred during style analysis",
      });
    }
  });

  // API Route - Generative Style Transfer with gemini-2.5-flash-image
  app.post("/api/generative-style-transfer", async (req, res) => {
    try {
      const { rawImage, rawMimeType, styleProfile, intensity } = req.body;

      if (!rawImage || !rawMimeType || !styleProfile) {
        return res.status(400).json({ error: "Missing rawImage, rawMimeType, or styleProfile" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "API Key Error",
          message: "GEMINI_API_KEY is not configured. Real-time style transfers will still operate locally via canvas filters.",
        });
      }

      const rawPart = {
        inlineData: {
          data: rawImage,
          mimeType: rawMimeType,
        },
      };

      const prompt = `Transform the style of this raw target image to match the visual styling parameters defined below.

PROPERTIES TO APPLY (at ${intensity || 100}% style strength):
- Mood: ${styleProfile.mood || "cinematic"}
- Lighting feel: ${styleProfile.lighting || "ambient matching"}
- Tone parameters: Temp ${styleProfile.temperature}, Contrast ${styleProfile.contrast}, Saturation ${styleProfile.saturation}, Highlights ${styleProfile.highlights}, Shadows ${styleProfile.shadows}
- Specific guidelines: ${styleProfile.editing_strategy || "Apply color grading to match the theme."}

CRITICAL RULES:
1. Absolutely preserve the subject identity, person facial features, fine structural details, outlines, objects, and overall composition of the target raw image with 100% integrity.
2. Only adjust color levels, saturation, shadows, highlights, tint, warmth, dynamic range, and texture (grain/vignette) to perfectly transfer the aesthetic style. Do not add foreign objects, change clothing, or alter faces.
3. Return only the newly styled, edited image.`;

      // Call image-editing model
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: [rawPart, prompt],
      });

      let editedImageBase64 = "";
      let logs = [];

      if (response.candidates && response.candidates[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            editedImageBase64 = part.inlineData.data;
          } else if (part.text) {
            logs.push(part.text);
          }
        }
      }

      if (!editedImageBase64) {
        throw new Error("No image data returned from image generation model.");
      }

      res.json({
        success: true,
        image: editedImageBase64,
        mimeType: "image/png",
        logs: logs.join("\n"),
      });
    } catch (error: any) {
      console.error("Generative Style Transfer failed:", error);
      res.status(500).json({
        error: "Generative Style Transfer Failed",
        message: error.message || "An error occurred with the Gemini Image Editing model. Please use the Local High-Fidelity slider, which is fully operational locally.",
      });
    }
  });

  // Serve static files & configure front-end routing
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started on port ${PORT}`);
  });
}

startServer();
