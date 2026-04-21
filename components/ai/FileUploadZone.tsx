"use client";

interface FileUploadZoneProps {
  onFile: (file: File) => void;
}

export function FileUploadZone({ onFile }: FileUploadZoneProps) {
  return (
    <label className="surface block cursor-pointer rounded-lg border border-dashed border-border p-3 text-center text-xs text-textSecondary hover:border-accent">
      Upload image/audio/pdf
      <input
        type="file"
        className="hidden"
        accept="image/*,.pdf,audio/mpeg,audio/wav,audio/mp4,audio/webm,audio/ogg"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
        }}
      />
    </label>
  );
}
