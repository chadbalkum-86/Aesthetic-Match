import React, { useState, useRef } from "react";
import { Upload, X, Image as ImageIcon, Camera } from "lucide-react";
import { motion } from "motion/react";

interface ImageUploaderProps {
  id: string;
  label: string;
  description: string;
  imageSrc: string | null;
  onImageSelected: (base64: string, mimeType: string, filename: string) => void;
  onClear: () => void;
}

export default function ImageUploader({
  id,
  label,
  description,
  imageSrc,
  onImageSelected,
  onClear,
}: ImageUploaderProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image file (JPG or PNG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        // Extract base64 payload and mimeType
        const commaIdx = result.indexOf(",");
        const base64Data = result.substring(commaIdx + 1);
        onImageSelected(base64Data, file.type, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col h-full justify-between" id={`${id}-container`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2" id={`${id}-label`}>
          <Camera className="w-4 h-4 text-slate-500" />
          {label}
        </h3>
        {imageSrc && (
          <button
            id={`${id}-clear-btn`}
            type="button"
            onClick={onClear}
            className="text-xs text-rose-500 hover:text-rose-700 hover:bg-rose-50 font-medium px-2 py-1 rounded transition-colors flex items-center gap-1 min-h-[44px]"
            title="Remove Photo"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {imageSrc ? (
        <div className="relative group rounded-xl overflow-hidden shadow-md flex-1 bg-neutral-900 flex items-center justify-center min-h-[220px]" id={`${id}-preview-outer`}>
          <img
            id={`${id}-preview-img`}
            src={imageSrc.startsWith("data:") ? imageSrc : `data:image/png;base64,${imageSrc}`}
            alt={label}
            className="max-h-[260px] max-w-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-102"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              id={`${id}-change-btn`}
              onClick={triggerUpload}
              className="px-4 py-2 bg-white text-gray-900 rounded-lg text-xs font-semibold shadow hover:bg-neutral-100 transition-transform active:scale-95 inline-flex items-center gap-1.5 min-h-[44px]"
            >
              <Upload className="w-3.5 h-3.5" />
              Replace Image
            </button>
          </div>
        </div>
      ) : (
        <motion.div
          id={`${id}-upload-dropzone`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerUpload}
          whileHover={{ scale: 0.995 }}
          className={`flex-1 border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors min-h-[220px] ${
            isDragActive
              ? "border-amber-500 bg-amber-50/50"
              : "border-slate-200 hover:border-slate-300 bg-slate-50/30 hover:bg-slate-50/70"
          }`}
        >
          <div className="p-4 bg-white shadow-sm rounded-full mb-3 text-slate-500">
            <Upload className={`w-6 h-6 transition-transform duration-300 ${isDragActive ? "scale-110 -translate-y-1" : ""}`} />
          </div>
          <p className="text-xs font-semibold text-gray-800 mb-1">
            Drag & drop or <span className="text-amber-600 hover:underline">browse</span>
          </p>
          <p className="text-[11px] text-gray-500 max-w-[200px]">
            {description}
          </p>
          <p className="text-[10px] text-gray-400 mt-2 font-mono">JPG, PNG up to 10MB</p>
        </motion.div>
      )}

      <input
        id={`${id}-file-input`}
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg"
        onChange={handleInputChange}
        className="hidden"
      />
    </div>
  );
}
