"use client";

import { useState, useRef } from "react";
import { Upload, FileJson, FileArchive, FolderOpen } from "lucide-react";
import { reportError } from "@/lib/store/workspace";
import { exportVaultJson, exportVaultZip, importBackupJson } from "@/lib/utils/file-helpers";

export function ExportImport() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportJson = async () => {
    await exportVaultJson().catch(() => reportError("Could not back up your notes."));
  };

  const handleExportZip = async () => {
    await exportVaultZip().catch(() => reportError("Could not export the Markdown files."));
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      if (!window.confirm("Restore this backup? Notes with matching IDs will be replaced.")) return;
      await importBackupJson(file);
      alert("Import successful! Your notes have been restored.");
    } catch (error) {
      console.error("Import failed:", error);
      alert("Import failed. Please make sure you selected a valid EzNotes backup file.");
    } finally {
      setImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="mt-3 border-t border-border pt-3">
      <button
        className="flex items-center gap-2 w-full px-1 py-1 text-xs font-semibold uppercase tracking-wider text-textSecondary hover:text-textPrimary transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <FolderOpen size={14} />
        Export / Import
      </button>

      {isExpanded && (
        <div className="mt-2 space-y-1">
          <div className="text-xs font-medium text-textSecondary px-1 mb-1">Export</div>
          <button
            className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-textPrimary transition-colors hover:bg-bgTertiary"
            onClick={handleExportJson}
          >
            <FileJson size={15} className="text-textSecondary group-hover:text-accent shrink-0 transition-colors" />
            <span className="truncate text-left">JSON Backup</span>
          </button>
          <button
            className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-textPrimary transition-colors hover:bg-bgTertiary"
            onClick={handleExportZip}
          >
            <FileArchive size={15} className="text-textSecondary group-hover:text-accent shrink-0 transition-colors" />
            <span className="truncate text-left">Markdown ZIP</span>
          </button>

          <div className="mt-4 mb-1 px-1 text-xs font-medium text-textSecondary">Import</div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-textPrimary transition-colors hover:bg-bgTertiary disabled:opacity-50"
            onClick={handleImportClick}
            disabled={importing}
          >
            <Upload size={15} className="text-textSecondary group-hover:text-accent shrink-0 transition-colors" />
            <span className="truncate text-left">{importing ? "Importing..." : "Restore JSON"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
