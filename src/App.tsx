import { useState, useEffect, useRef } from "react";
import {
  Camera,
  Upload,
  X,
  Sliders,
  Sparkles,
  Palette,
  Layers,
  Eye,
  Download,
  RefreshCw,
  Play,
  Check,
  Compass,
  FileText,
  Columns,
  Maximize2,
  Minimize2,
  Info,
  SlidersHorizontal
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PRESETS } from "./presets";
import { processImage } from "./utils/imageProcessor";
import { StyleProfile, ViewMode, ActiveTab, PresetStyle } from "./types";
import ImageUploader from "./components/ImageUploader";

export default function App() {
  // App state
  const [referenceBase64, setReferenceBase64] = useState<string | null>(null);
  const [referenceMimeType, setReferenceMimeType] = useState<string | null>(null);
  const [referenceFilename, setReferenceFilename] = useState<string | null>(null);

  const [rawBase64, setRawBase64] = useState<string | null>(null);
  const [rawMimeType, setRawMimeType] = useState<string | null>(null);
  const [rawFilename, setRawFilename] = useState<string | null>(null);

  // Result photo state
  const [styledOutput, setStyledOutput] = useState<string | null>(null);
  const [generativeOutput, setGenerativeOutput] = useState<string | null>(null);
  const [useGenerativeModel, setUseGenerativeModel] = useState<boolean>(false);

  // Process triggers & loaders
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isTransferring, setIsTransferring] = useState<boolean>(false);
  const [apiError, setApiError] = useState<{ title: string; message: string } | null>(null);

  // Control Parameters
  const [styleProfile, setStyleProfile] = useState<StyleProfile>(PRESETS[0].profile);
  const [intensity, setIntensity] = useState<number>(75);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("golden-hour-film");

  // UI state
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [activeTab, setActiveTab] = useState<ActiveTab>("adjust");
  const [dragProgress, setDragProgress] = useState<number>(50); // percentage for split screen drag
  const [isComparingPressed, setIsComparingPressed] = useState<boolean>(false); // for Hold-to-Compare feature

  // Image Ref elements for local fast canvas operations
  const rawImageRef = useRef<HTMLImageElement | null>(null);
  const [isRawImageLoaded, setIsRawImageLoaded] = useState<boolean>(false);

  // Split view dragging state
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef<boolean>(false);

  // Load preset initially
  useEffect(() => {
    const initialPreset = PRESETS.find((p) => p.id === "golden-hour-film") || PRESETS[0];
    setStyleProfile(JSON.parse(JSON.stringify(initialPreset.profile)));
  }, []);

  // Whenever core styleProfile, intensity, or rawImage changes, execute the high performance local styling layer!
  useEffect(() => {
    if (rawBase64 && isRawImageLoaded && rawImageRef.current) {
      const handler = setTimeout(() => {
        processImage(rawImageRef.current!, styleProfile, intensity)
          .then((output) => {
            setStyledOutput(output);
          })
          .catch((err) => {
            console.error("Local processing failure:", err);
          });
      }, 50); // fast debounced drawing
      return () => clearTimeout(handler);
    } else {
      setStyledOutput(null);
    }
  }, [styleProfile, intensity, rawBase64, isRawImageLoaded]);

  // Handle Preset Click
  const handleSelectPreset = (preset: PresetStyle) => {
    setSelectedPresetId(preset.id);
    setStyleProfile(JSON.parse(JSON.stringify(preset.profile)));
    // Clear custom reference uploaded image info to highlight preset source
    setReferenceBase64(null);
    setReferenceMimeType(null);
    setReferenceFilename(preset.name);
  };

  // Upload & Analyze Reference Style via server route
  const handleReferenceSelected = async (base64: string, mimeType: string, filename: string) => {
    setReferenceBase64(base64);
    setReferenceMimeType(mimeType);
    setReferenceFilename(filename);
    setSelectedPresetId("custom");
    setIsAnalyzing(true);
    setApiError(null);

    try {
      const response = await fetch("/api/analyze-style", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mimeType }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status code ${response.status}`);
      }

      const data = await response.json();
      if (data.success && data.styleProfile) {
        setStyleProfile(data.styleProfile);
        setActiveTab("strategy"); // switch tab to show strategy and stats
      } else {
        throw new Error(data.message || "Failed to extract structured profile from image.");
      }
    } catch (err: any) {
      console.error("Style Analysis Exception:", err);
      setApiError({
        title: "Style Analysis Failed",
        message: err.message || "An issue occurred querying Gemini Vision model. Using preset profile coordinates instead.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Trigger Generative API Edit using Gemini 2.5 Image editing
  const triggerGenerativeAIEdit = async () => {
    if (!rawBase64 || !rawMimeType) {
      setApiError({
        title: "No Target Photo",
        message: "Please drag & drop or upload a raw photo in the target box to style transfer.",
      });
      return;
    }

    setIsTransferring(true);
    setApiError(null);

    try {
      const response = await fetch("/api/generative-style-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawImage: rawBase64,
          rawMimeType: rawMimeType,
          styleProfile: styleProfile,
          intensity: intensity,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();
      if (data.success && data.image) {
        setGenerativeOutput(`data:${data.mimeType || "image/png"};base64,${data.image}`);
        setUseGenerativeModel(true);
      } else {
        throw new Error(data.message || "No image data returned. The raw photo could be too complex.");
      }
    } catch (err: any) {
      console.error("GenAI edit failure:", err);
      setApiError({
        title: "Generative AI Edit Unavailable",
        message: err.message || "The model was unable to generate the modified pixel buffer. Falling back to the instant High-Fidelity local rendering engine.",
      });
      setUseGenerativeModel(false);
    } finally {
      setIsTransferring(false);
    }
  };

  // Drag handles for Before/After split screen slider
  const handleSplitDown = (e: any) => {
    e.preventDefault();
    isDraggingRef.current = true;
    document.addEventListener("mousemove", handleSplitMove);
    document.addEventListener("mouseup", handleSplitUp);
    document.addEventListener("touchmove", handleSplitMove);
    document.addEventListener("touchend", handleSplitUp);
  };

  const handleSplitMove = (e: MouseEvent | TouchEvent) => {
    if (!isDraggingRef.current || !splitContainerRef.current) return;
    const rect = splitContainerRef.current.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const offset = clientX - rect.left;
    const percent = Math.max(0, Math.min(100, (offset / rect.width) * 100));
    setDragProgress(percent);
  };

  const handleSplitUp = () => {
    isDraggingRef.current = false;
    document.removeEventListener("mousemove", handleSplitMove);
    document.removeEventListener("mouseup", handleSplitUp);
    document.removeEventListener("touchmove", handleSplitMove);
    document.removeEventListener("touchend", handleSplitUp);
  };

  // Manual Adjuster handler
  const updateProfileValue = (key: keyof StyleProfile, value: any) => {
    setStyleProfile((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // Color channel recipe changer
  const updateRecipeValue = (
    channel: keyof StyleProfile["color_grading_recipe"],
    subKey: "hue" | "sat" | "lum",
    value: number
  ) => {
    setStyleProfile((prev) => {
      const recipeCopy = { ...prev.color_grading_recipe };
      recipeCopy[channel] = {
        ...recipeCopy[channel],
        [subKey]: value,
      };
      return {
        ...prev,
        color_grading_recipe: recipeCopy,
      };
    });
  };

  // Split Toning Changer
  const updateSplitToningValue = (subKey: keyof StyleProfile["split_toning"], value: any) => {
    setStyleProfile((prev) => ({
      ...prev,
      split_toning: {
        ...prev.split_toning,
        [subKey]: value,
      },
    }));
  };

  // Export File Function
  const handleExport = (format: "jpg" | "png") => {
    const activeImageSrc = useGenerativeModel ? generativeOutput : styledOutput;
    if (!activeImageSrc) return;

    const link = document.createElement("a");
    link.href = activeImageSrc;
    link.download = `aesthetic_match_edit.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Quick reset all modifications back to current reference standard
  const handleResetFilters = () => {
    if (selectedPresetId !== "custom") {
      const presetObj = PRESETS.find((p) => p.id === selectedPresetId);
      if (presetObj) {
        setStyleProfile(JSON.parse(JSON.stringify(presetObj.profile)));
      }
    }
  };

  // Render variables
  const currentBeforeImage = rawBase64 ? `data:${rawMimeType || "image/png"};base64,${rawBase64}` : null;
  const currentAfterImage = useGenerativeModel ? generativeOutput : styledOutput;

  return (
    <div className="w-[1024px] h-[768px] bg-[#050506] text-slate-200 flex flex-col overflow-hidden relative font-sans leading-relaxed selection:bg-emerald-500/30 selection:text-white" id="aesthetic-match-app">
      {/* Decorative Blur Background Glows */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-600/15 rounded-full blur-[130px] pointer-events-none" id="blur-glow-top"></div>
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-emerald-600/15 rounded-full blur-[130px] pointer-events-none" id="blur-glow-bottom"></div>

      {/* Primary Global Navigation Header */}
      <header className="h-16 border-b border-white/10 flex items-center justify-between px-8 bg-white/2 backdrop-blur-md z-10" id="app-header-container">
        <div className="flex items-center gap-3" id="app-logo-area">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-emerald-400 rounded-lg flex items-center justify-center shadow-md shadow-emerald-500/10">
            <span className="font-extrabold text-white text-xs">A</span>
          </div>
          <h1 className="text-sm font-bold tracking-widest uppercase text-white">
            Aesthetic Match <span className="text-emerald-400">AI</span>
          </h1>
        </div>

        {/* Global Nav status/tabs */}
        <div className="flex items-center gap-8" id="header-interactive-items">
          <div className="flex gap-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <span className="text-white border-b-2 border-emerald-400 pb-5 pt-4 cursor-pointer mt-1 font-mono">
              WORKSTATION
            </span>
            <span className="hover:text-white transition-colors cursor-pointer pt-5 mt-1">
              LIBRARY PRESETS
            </span>
            <span className="hover:text-white transition-colors cursor-pointer pt-5 mt-1">
              BATCH ENGINE
            </span>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-[10px] font-mono text-emerald-300 font-bold shadow-sm">
            CB
          </div>
        </div>
      </header>

      {/* Main Canvas + Working Area */}
      <main className="flex-1 flex overflow-hidden p-5 gap-5 relative z-10" id="editor-grid">
        
        {/* LEFT COLUMN: Aesthetic Source & Analysis Engine */}
        <div className="w-80 flex flex-col gap-4 overflow-y-auto pr-1 select-none" id="left-controls-sidebar">
          
          {/* Section A: Style Reference Selector / Upload */}
          <section className="bg-white/4 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex flex-col gap-3.5" id="style-reference-container">
            <h2 className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold flex items-center gap-1.5 leading-none">
              <Camera className="w-3.5 h-3.5" />
              Reference Style
            </h2>

            {/* Custom Reference Image Upload Trigger */}
            <div className="grid grid-cols-5 gap-2" id="preset-grid-horizontal">
              {PRESETS.map((preset) => (
                <button
                  id={`preset-btn-${preset.id}`}
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className={`relative aspect-square rounded-lg overflow-hidden border transition-all ${
                    selectedPresetId === preset.id
                      ? "border-emerald-400 scale-[1.05] ring-2 ring-emerald-400/20 shadow-md"
                      : "border-white/10 opacity-60 hover:opacity-100 hover:border-white/30"
                  }`}
                  title={preset.name}
                >
                  <img src={preset.thumbnail} alt={preset.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/10"></div>
                </button>
              ))}
            </div>

            {/* Drag Drop Reference Spot */}
            <div className="border border-dashed border-white/15 rounded-xl p-3 bg-white/2 hover:bg-white/4 transition-colors relative" id="reference-uploader-box">
              {isAnalyzing && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-20 rounded-xl">
                  <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin mb-1.5" />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">Extracting DNA Profile...</span>
                </div>
              )}
              
              <ImageUploader
                id="ref-img"
                label={referenceFilename || "Upload Custom Style Reference"}
                description="Input a photo to clone its grading look"
                imageSrc={referenceBase64}
                onImageSelected={handleReferenceSelected}
                onClear={() => {
                  setReferenceBase64(null);
                  setReferenceMimeType(null);
                  setReferenceFilename(null);
                  setSelectedPresetId("golden-hour-film");
                  const pObj = PRESETS.find((p) => p.id === "golden-hour-film")!;
                  setStyleProfile(JSON.parse(JSON.stringify(pObj.profile)));
                }}
              />
            </div>
          </section>

          {/* Section B: Detail Style DNA Profile parameters and selective fine tuning */}
          <section className="bg-white/4 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex flex-col flex-1 min-h-[300px]" id="style-dna-tuning-panel">
            <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
              <h2 className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold">
                Style DNA Profile
              </h2>
              {selectedPresetId !== "custom" && (
                <span className="text-[9px] font-mono text-indigo-400 uppercase font-semibold">
                  Preset: {PRESETS.find((p) => p.id === selectedPresetId)?.name}
                </span>
              )}
            </div>

            {/* Sidebar Subtabs inside Frosted Section */}
            <div className="grid grid-cols-4 bg-white/5 rounded-lg p-0.5 mb-3.5 border border-white/5" id="dna-subtabs">
              {(["adjust", "palette", "recipe", "strategy"] as ActiveTab[]).map((tab) => (
                <button
                  id={`dna-tab-btn-${tab}`}
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-1 rounded text-[9px] font-bold uppercase transition-all tracking-wider ${
                    activeTab === tab
                      ? "bg-white/10 text-white shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab view area */}
            <div className="flex-1 overflow-y-auto space-y-4 max-h-[320px] scrollbar-thin scrollbar-thumb-white/10" id="dna-tab-content">
              {activeTab === "adjust" && (
                <div className="space-y-4" id="dna-adjust-tab">
                  {/* Color Temperature */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono flex items-center gap-1">Color Temperature</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.temperature > 0 ? `+${styleProfile.temperature}` : styleProfile.temperature}°K</span>
                    </div>
                    <input
                      id="input-temperature"
                      type="range"
                      min="-100"
                      max="100"
                      value={styleProfile.temperature}
                      onChange={(e) => updateProfileValue("temperature", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>

                  {/* Tint */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono">Saturation Tint</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.tint > 0 ? `+${styleProfile.tint}` : styleProfile.tint}</span>
                    </div>
                    <input
                      id="input-tint"
                      type="range"
                      min="-100"
                      max="100"
                      value={styleProfile.tint}
                      onChange={(e) => updateProfileValue("tint", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                    />
                  </div>

                  {/* Contrast */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono">Contrast Level</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.contrast > 0 ? `+${styleProfile.contrast}` : styleProfile.contrast}%</span>
                    </div>
                    <input
                      id="input-contrast"
                      type="range"
                      min="-100"
                      max="100"
                      value={styleProfile.contrast}
                      onChange={(e) => updateProfileValue("contrast", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>

                  {/* Saturation */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono">Vibrancy Saturation</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.saturation > 0 ? `+${styleProfile.saturation}` : styleProfile.saturation}%</span>
                    </div>
                    <input
                      id="input-saturation"
                      type="range"
                      min="-100"
                      max="100"
                      value={styleProfile.saturation}
                      onChange={(e) => updateProfileValue("saturation", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>

                  {/* Highlights */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono">Highlights Restrain</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.highlights > 0 ? `+${styleProfile.highlights}` : styleProfile.highlights}</span>
                    </div>
                    <input
                      id="input-highlights"
                      type="range"
                      min="-100"
                      max="100"
                      value={styleProfile.highlights}
                      onChange={(e) => updateProfileValue("highlights", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                    />
                  </div>

                  {/* Shadows */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono">Shadow Lift</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.shadows > 0 ? `+${styleProfile.shadows}` : styleProfile.shadows}</span>
                    </div>
                    <input
                      id="input-shadows"
                      type="range"
                      min="-100"
                      max="100"
                      value={styleProfile.shadows}
                      onChange={(e) => updateProfileValue("shadows", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>

                  {/* Grain */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono">Film Grain Organic</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.grain}%</span>
                    </div>
                    <input
                      id="input-grain"
                      type="range"
                      min="0"
                      max="100"
                      value={styleProfile.grain}
                      onChange={(e) => updateProfileValue("grain", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                    />
                  </div>

                  {/* Vignette */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span className="uppercase font-mono">Radial Vignette</span>
                      <span className="font-semibold text-emerald-400">{styleProfile.vignette}%</span>
                    </div>
                    <input
                      id="input-vignette"
                      type="range"
                      min="0"
                      max="100"
                      value={styleProfile.vignette}
                      onChange={(e) => updateProfileValue("vignette", parseInt(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>
                </div>
              )}

              {activeTab === "palette" && (
                <div className="space-y-4" id="dna-palette-tab">
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest leading-normal">
                    Dominant palette extracted from style reference.
                  </p>
                  
                  <div className="grid grid-cols-1 gap-2.5" id="color-palette-interactive">
                    {styleProfile.color_palette.map((color, idx) => (
                      <div
                        id={`palette-item-${idx}`}
                        key={idx}
                        className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/10 hover:border-white/20 transition-colors"
                      >
                        <div
                          className="w-8 h-8 rounded-lg shadow border border-white/20"
                          style={{ backgroundColor: color }}
                        ></div>
                        <div className="flex-1">
                          <p className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                            {color}
                          </p>
                          <p className="text-[9px] text-slate-400 uppercase font-medium">
                            Dominant Color Swatch #{idx + 1}
                          </p>
                        </div>
                        <button
                          id={`copy-color-${idx}`}
                          onClick={() => {
                            navigator.clipboard.writeText(color);
                          }}
                          className="p-1 px-2 border border-white/10 bg-white/5 rounded text-[9px] hover:bg-white/10 font-mono active:scale-95"
                          title="Click to Copy HEX Code"
                        >
                          COPY
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Split Toning Visualizer */}
                  <div className="bg-white/2 rounded-xl p-3 border border-white/5 space-y-2 mt-4">
                    <p className="text-[10px] uppercase font-bold text-indigo-300 tracking-wider">Split Toning Settings</p>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div className="bg-black/30 p-2 rounded border border-white/5 space-y-1.5">
                        <p className="text-slate-400 uppercase font-mono">Highlights</p>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/15 inline-block"
                            style={{ backgroundColor: styleProfile.split_toning.highlights_color || "transparent" }}
                          ></span>
                          <span className="font-mono text-white text-[9px]">{styleProfile.split_toning.highlights_color || "None"}</span>
                        </div>
                      </div>
                      <div className="bg-black/30 p-2 rounded border border-white/5 space-y-1.5">
                        <p className="text-slate-400 uppercase font-mono">Shadows</p>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/15 inline-block"
                            style={{ backgroundColor: styleProfile.split_toning.shadows_color || "transparent" }}
                          ></span>
                          <span className="font-mono text-white text-[9px]">{styleProfile.split_toning.shadows_color || "None"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "recipe" && (
                <div className="space-y-3.5 text-xs" id="dna-recipe-tab">
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest leading-normal mb-1">
                    Advanced Color Channel adjustments (HSL color grading):
                  </p>
                  
                  {Object.entries(styleProfile.color_grading_recipe || {}).map(([key, value]) => {
                    const val = value as any;
                    return (
                      <div key={key} className="space-y-1 bg-white/3 p-2.5 rounded-xl border border-white/5 hover:border-emerald-400/10 transition-colors">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="uppercase text-emerald-300 font-mono flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full`} style={{ backgroundColor: key }} />
                            {key} Channel
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono uppercase">
                            Hue: {val.hue} | Sat: {val.sat} | Lum: {val.lum}
                          </span>
                        </div>
                        
                        {/* Sub sliders for fine tuning HSL Channels manually */}
                        <div className="grid grid-cols-3 gap-2 mt-1 mx-1">
                          <div>
                            <label className="text-[9px] text-slate-500 uppercase font-mono tracking-widest">HueShift</label>
                            <input
                              id={`hsl-${key}-hue`}
                              type="range"
                              min="-50"
                              max="50"
                              value={val.hue}
                              onChange={(e) => updateRecipeValue(key as any, "hue", parseInt(e.target.value))}
                              className="w-full accent-emerald-400 h-0.5 "
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-slate-500 uppercase font-mono tracking-widest">Saturate</label>
                            <input
                              id={`hsl-${key}-sat`}
                              type="range"
                              min="-50"
                              max="50"
                              value={val.sat}
                              onChange={(e) => updateRecipeValue(key as any, "sat", parseInt(e.target.value))}
                              className="w-full accent-indigo-400 h-0.5"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-slate-500 uppercase font-mono tracking-widest">LumShift</label>
                            <input
                              id={`hsl-${key}-lum`}
                              type="range"
                              min="-50"
                              max="50"
                              value={val.lum}
                              onChange={(e) => updateRecipeValue(key as any, "lum", parseInt(e.target.value))}
                              className="w-full accent-emerald-400 h-0.5"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "strategy" && (
                <div className="space-y-4" id="dna-strategy-tab">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-extrabold mb-1 flex items-center gap-1.5 font-mono">
                      <Sparkles className="w-3.5 h-3.5" />
                      Gemini Vision Strategy
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed italic">
                      "{styleProfile.editing_strategy || "Extract style reference parameters fully using Gemini Vision model outputs."}"
                    </p>
                  </div>

                  <div className="space-y-2 bg-white/2 p-3 rounded-xl border border-white/5 text-[10px]">
                    <p className="uppercase text-indigo-300 font-bold tracking-widest font-mono">Calculated Tone Signals</p>
                    <div className="flex justify-between py-1 border-b border-white/5 text-slate-400">
                      <span>LUMINANCE FOCUS</span>
                      <span className="font-semibold text-white">Soft diffused</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5 text-slate-400">
                      <span>BACKGROUND TREATMENT</span>
                      <span className="font-semibold text-white">Preserved outline depth</span>
                    </div>
                    <div className="flex justify-between py-1 text-slate-400">
                      <span>ESTIMATED SAT LEVEL</span>
                      <span className="font-semibold text-white">Classic calibrated</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick action tools & Reset */}
            <div className="pt-3.5 mt-auto border-t border-white/10 flex items-center justify-between" id="side-actions-bottom">
              <button
                id="reset-filters-btn"
                onClick={handleResetFilters}
                className="text-[9px] text-slate-400 uppercase tracking-widest font-bold hover:text-white hover:underline cursor-pointer min-h-[44px]"
                title="Reset manual changes back to Preset"
              >
                Reset Details
              </button>
              
              <div className="bg-white/5 px-2.5 py-1.5 rounded-lg flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
                <span className="text-[9px] text-slate-400 uppercase font-mono tracking-wider">AI Synced</span>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Interactive Working Studio Stage */}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden" id="workspace-stage">
          
          {/* Main Stage Grid Container */}
          <div className="flex-1 bg-white/4 backdrop-blur-xl border border-white/10 rounded-2xl relative overflow-hidden group flex flex-col items-center justify-center min-h-[360px]" id="stage-frame">
            
            {/* View Mode selection slider top buttons */}
            {rawBase64 && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex bg-black/65 backdrop-blur-md rounded-full p-1 border border-white/10" id="view-mode-selector">
                <button
                  id="viewmode-split-btn"
                  onClick={() => { setViewMode("split"); setUseGenerativeModel(false); }}
                  className={`px-3 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-widest transition-all ${
                    viewMode === "split"
                      ? "bg-emerald-400 text-black shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Split Slider
                </button>
                <button
                  id="viewmode-side-btn"
                  onClick={() => { setViewMode("side-by-side"); setUseGenerativeModel(false); }}
                  className={`px-3 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-widest transition-all ${
                    viewMode === "side-by-side"
                      ? "bg-emerald-400 text-black shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Side-By-Side
                </button>
                <button
                  id="viewmode-toggle-btn"
                  onClick={() => { setViewMode("toggle"); setUseGenerativeModel(false); }}
                  className={`px-3 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-widest transition-all ${
                    viewMode === "toggle"
                      ? "bg-emerald-400 text-black shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  On Click Hold
                </button>
              </div>
            )}

            {/* Error Notifications Panel Banner */}
            <AnimatePresence>
              {apiError && (
                <motion.div
                  id="api-error-card"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-16 left-6 right-6 z-30 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex gap-3 text-xs backdrop-blur-lg"
                >
                  <Info className="w-5 h-5 text-rose-500 shrink-0" />
                  <div className="flex-1">
                    <h4 className="font-bold text-white uppercase tracking-wider text-[10px]">{apiError.title}</h4>
                    <p className="text-slate-300 text-[11px] mt-0.5">{apiError.message}</p>
                  </div>
                  <button
                    id="close-error-btn"
                    onClick={() => setApiError(null)}
                    className="text-slate-400 hover:text-white h-6 w-6 rounded flex items-center justify-center bg-white/5 active:scale-95"
                  >
                    ×
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Target Raw Photo Input Slot */}
            {!rawBase64 ? (
              <div className="w-[85%] max-w-[420px]" id="main-drag-area">
                <ImageUploader
                  id="raw-img"
                  label="1. Load Target/Raw Photo"
                  description="Upload the raw picture to stylize and match"
                  imageSrc={rawBase64}
                  onImageSelected={(base64, mimeType, filename) => {
                    setRawBase64(base64);
                    setRawMimeType(mimeType);
                    setRawFilename(filename);
                    setIsRawImageLoaded(false);
                    setGenerativeOutput(null);
                    setUseGenerativeModel(false);
                  }}
                  onClear={() => {
                    setRawBase64(null);
                    setRawMimeType(null);
                    setRawFilename(null);
                    setStyledOutput(null);
                    setGenerativeOutput(null);
                    setUseGenerativeModel(false);
                    setIsRawImageLoaded(false);
                  }}
                />
              </div>
            ) : (
              <div className="w-full h-full relative" id="loaded-active-stage">
                
                {/* Embedded HTML Image for offline Canvas processor logic */}
                <img
                  id="html-raw-engine-img"
                  ref={rawImageRef}
                  src={`data:${rawMimeType || "image/png"};base64,${rawBase64}`}
                  className="hidden"
                  onLoad={() => setIsRawImageLoaded(true)}
                  alt="Raw hidden input source"
                />

                {/* Viewmode: Split slide comparison component */}
                {viewMode === "split" && (
                  <div
                    ref={splitContainerRef}
                    className="w-full h-full relative select-none overflow-hidden"
                    id="split-com-pane"
                  >
                    {/* Styled styled image layer */}
                    <div className="absolute inset-0 bg-neutral-950 flex items-center justify-center">
                      <img
                        id="split-after-layer"
                        src={currentAfterImage || currentBeforeImage!}
                        className="w-full h-full object-contain pointer-events-none"
                        alt="Styled Match Result"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-4 right-4 bg-black/60 px-2.5 py-1 rounded text-[10px] font-mono tracking-wider uppercase text-emerald-400 border border-white/5">
                        {useGenerativeModel ? "Generative AI Engine" : "Aesthetic Matched"}
                      </div>
                    </div>

                    {/* Raw Before image layer (clipped dynamically through slider state) */}
                    <div
                      className="absolute inset-y-0 left-0 overflow-hidden bg-neutral-950"
                      style={{ width: `${dragProgress}%` }}
                    >
                      <div className="absolute inset-0 w-full h-full flex items-center justify-center" style={{ width: splitContainerRef.current?.getBoundingClientRect().width }}>
                        <img
                          id="split-before-layer"
                          src={currentBeforeImage!}
                          className="w-full h-full object-contain pointer-events-none"
                          alt="Raw Original"
                        />
                        <div className="absolute top-4 left-4 bg-black/60 px-2.5 py-1 rounded text-[10px] font-mono tracking-wider uppercase text-white/70 border border-white/5">
                          Raw Original
                        </div>
                      </div>
                    </div>

                    {/* Split sliding bar handle */}
                    <div
                      className="absolute inset-y-0 w-1.5 bg-emerald-400/80 cursor-col-resize flex items-center justify-center hover:bg-emerald-400 active:bg-emerald-300 transition-colors z-10 shadow-lg shadow-emerald-400/30"
                      style={{ left: `calc(${dragProgress}% - 3px)` }}
                      onMouseDown={handleSplitDown}
                      onTouchStart={handleSplitDown}
                    >
                      <div className="w-5 h-5 rounded-full bg-emerald-400 flex items-center justify-center pointer-events-none text-black font-extrabold text-[10px]">
                        ↕
                      </div>
                    </div>
                  </div>
                )}

                {/* Viewmode: Side-by-Side comparison columns */}
                {viewMode === "side-by-side" && (
                  <div className="w-full h-full grid grid-cols-2 bg-neutral-950" id="side-by-side-pane">
                    {/* Left Column: Input Raw */}
                    <div className="relative border-r border-white/10 h-full flex items-center justify-center overflow-hidden">
                      <img
                        id="col-before-preview"
                        src={currentBeforeImage!}
                        className="w-full h-full object-contain"
                        alt="Target Raw Input"
                      />
                      <div className="absolute top-4 left-4 bg-black/60 px-2.5 py-1 rounded text-[10px] font-mono tracking-wider uppercase text-white/70">
                        Raw Input
                      </div>
                    </div>

                    {/* Right Column: Styled Result */}
                    <div className="relative h-full flex items-center justify-center overflow-hidden">
                      <img
                        id="col-after-preview"
                        src={currentAfterImage || currentBeforeImage!}
                        className="w-full h-full object-contain"
                        alt="Result Render"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-4 right-4 bg-black/60 px-2.5 py-1 rounded text-[10px] font-mono tracking-wider uppercase text-emerald-400">
                        {useGenerativeModel ? "Generative AI" : "Local Matched"}
                      </div>
                    </div>
                  </div>
                )}

                {/* Viewmode: Click & hold Toggle view */}
                {viewMode === "toggle" && (
                  <div className="w-full h-full relative bg-neutral-950 flex items-center justify-center overflow-hidden" id="toggle-hold-pane">
                    <img
                      id="toggle-canvas-img"
                      src={isComparingPressed ? currentBeforeImage! : (currentAfterImage || currentBeforeImage!)}
                      className="w-full h-full object-contain"
                      alt="Toggle preview block"
                      referrerPolicy="no-referrer"
                    />

                    {/* Interactive center trigger overlay prompt */}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1">
                      <button
                        id="hold-compare-trigger"
                        onMouseDown={() => setIsComparingPressed(true)}
                        onMouseUp={() => setIsComparingPressed(false)}
                        onMouseLeave={() => setIsComparingPressed(false)}
                        onTouchStart={() => setIsComparingPressed(true)}
                        onTouchEnd={() => setIsComparingPressed(false)}
                        className="px-5 py-2.5 bg-black/85 text-white border border-white/15 rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-xl cursor-all-scroll active:bg-neutral-900 select-none min-h-[44px]"
                      >
                        {isComparingPressed ? "RELEASING TO VIEW STYLED" : "CLICK & HOLD TO VIEW RAW BEFORE"}
                      </button>
                    </div>

                    <div className="absolute top-4 right-4 bg-black/60 px-2.5 py-1 rounded text-[10px] font-mono tracking-wider uppercase">
                      {isComparingPressed ? "Before Image" : "Dynamic Render View"}
                    </div>
                  </div>
                )}
                
                {/* Secondary controls overlay for active stage */}
                <div className="absolute bottom-4 right-4 z-20 flex gap-2" id="controls-canvas-overlay">
                  <button
                    id="overlay-clear-btn"
                    onClick={() => {
                      setRawBase64(null);
                      setRawMimeType(null);
                      setRawFilename(null);
                      setStyledOutput(null);
                      setGenerativeOutput(null);
                      setUseGenerativeModel(false);
                      setIsRawImageLoaded(false);
                    }}
                    className="p-1.5 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 hover:bg-black/90 text-rose-400 hover:text-rose-300 transition-colors min-h-[44px] inline-flex items-center gap-1 px-3 text-xs uppercase tracking-wider font-semibold"
                    title="Upload different Raw Image"
                  >
                    <X className="w-4 h-4" /> Clear Frame
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Controls bar at bottom of working grid: Match Intensity, Generative action prompts */}
          <div className="h-40 bg-white/4 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-6" id="bottom-intensity-actions">
            
            {/* Match intensity range slider widget */}
            <div className="flex-1" id="match-intensity-widget">
              <div className="flex justify-between items-center mb-3">
                <label className="text-[10px] uppercase font-mono font-black tracking-widest text-emerald-400">
                  Style Match Intensity
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold bg-white/10 px-2.5 py-1 rounded-lg border border-white/5">
                    {intensity}%
                  </span>
                </div>
              </div>
              
              {/* Range scale */}
              <div className="relative flex items-center" id="intensity-input-slider">
                <input
                  id="intensity-range-slider"
                  type="range"
                  min="0"
                  max="100"
                  value={intensity}
                  onChange={(e) => setIntensity(parseInt(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer"
                />
              </div>

              {/* Slider scale notches */}
              <div className="flex justify-between mt-2.5 text-[9px] text-slate-400 uppercase tracking-widest font-mono">
                <span>0% Subtle Match</span>
                <span className={intensity > 35 && intensity < 65 ? "text-emerald-400 font-bold" : ""}>50% Balanced</span>
                <span>100% Extreme Match</span>
              </div>
            </div>

            {/* Editing Action commands bar */}
            <div className="flex flex-col gap-2.5 w-56 shrink-0" id="main-actions-panel">
              
              {/* Primary Generative style transfer button */}
              <button
                id="generate-ai-edit-btn"
                onClick={triggerGenerativeAIEdit}
                disabled={!rawBase64 || isTransferring}
                className={`w-full h-11 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-md transition-all flex items-center justify-center gap-1.5 ${
                  !rawBase64
                    ? "bg-white/15 text-slate-500 cursor-not-allowed border border-white/5"
                    : isTransferring
                    ? "bg-indigo-600/50 text-white border border-indigo-400/20"
                    : "bg-white text-black hover:bg-emerald-400 hover:text-black shadow-lg hover:scale-[1.01] active:scale-[0.99]"
                }`}
                title="Use Gemini 2.5 Pro Model payload style modifier"
              >
                {isTransferring ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 group-hover:text-black" />
                    Generative AI Edit
                  </>
                )}
              </button>

              {/* Image selection outputs (Generative mode vs local fast renderer toggle) */}
              {generativeOutput && (
                <div className="flex gap-1.5 bg-black/40 p-0.5 rounded-lg border border-white/5" id="engine-output-selector">
                  <button
                    id="select-local-engine"
                    className={`flex-1 py-1 text-[9px] uppercase tracking-wider font-bold rounded ${
                      !useGenerativeModel
                        ? "bg-white/10 text-emerald-400"
                        : "text-slate-400 hover:text-white"
                    }`}
                    onClick={() => setUseGenerativeModel(false)}
                  >
                    Local
                  </button>
                  <button
                    id="select-genai-engine"
                    className={`flex-1 py-1 text-[9px] uppercase tracking-wider font-bold rounded ${
                      useGenerativeModel
                        ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/20"
                        : "text-slate-400 hover:text-white"
                    }`}
                    onClick={() => setUseGenerativeModel(true)}
                  >
                    AI Edit ✦
                  </button>
                </div>
              )}

              {/* Utility Download actions row */}
              <div className="flex gap-2" id="export-actions-row">
                <button
                  id="export-png-btn"
                  disabled={!rawBase64 || !currentAfterImage}
                  onClick={() => handleExport("png")}
                  className="flex-1 h-9 border border-white/10 rounded-lg bg-white/2 hover:bg-white/6 flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed hover:border-white/20 active:scale-95 transition-all"
                  title="Export styled image as high quality portable network graphic"
                >
                  <Download className="w-3.5 h-3.5" />
                  PNG
                </button>
                <button
                  id="export-jpg-btn"
                  disabled={!rawBase64 || !currentAfterImage}
                  onClick={() => handleExport("jpg")}
                  className="flex-1 h-9 border border-white/10 rounded-lg bg-white/2 hover:bg-white/6 flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed hover:border-white/20 active:scale-95 transition-all"
                  title="Export style-rendered photo in highly optimized JPEG standard format"
                >
                  <Download className="w-3.5 h-3.5" />
                  JPG
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Global Status Footer */}
      <footer className="h-10 bg-black/45 backdrop-blur-md border-t border-white/5 px-8 flex items-center justify-between text-[9px] text-slate-500 font-mono tracking-widest uppercase" id="app-footer-system">
        <div className="flex gap-6" id="footer-system-stats">
          <span>GPU Pipeline: Calibrated</span>
          <span>Engine: Gemini 3.5 + Imagen v3</span>
          <span className="hidden md:inline text-indigo-400/80 font-bold">Model active: {useGenerativeModel ? "gemini-2.5-flash-image" : "Direct Canvas Core"}</span>
        </div>
        <div className="flex gap-6" id="footer-session-info">
          <span>Session Signature: AM-7601-D</span>
          <a
            href="https://ai.studio/build"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400/80 hover:text-emerald-300 underline"
            id="raw-metadata-anchor"
          >
            Aesthetic Metadata
          </a>
        </div>
      </footer>
    </div>
  );
}
