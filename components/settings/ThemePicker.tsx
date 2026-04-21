"use client";

import { useAppStore } from "@/lib/store/app-store";
import { Sun, Moon, Check } from "lucide-react";
import { motion } from "framer-motion";

const accentPalette = ["#3b5bfe", "#0ea5e9", "#22c55e", "#f97316", "#ef4444", "#eab308", "#14b8a6", "#6366f1"];

export function ThemePicker() {
  const settings = useAppStore((s) => s.settings);
  const patchSettings = useAppStore((s) => s.patchSettings);

  const isDark = settings.theme === "dark";

  const toggleTheme = () => {
    patchSettings({ theme: isDark ? "light" : "dark" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-textPrimary">Dark Theme</span>
          <span className="text-xs text-textSecondary">Switch between light and dark mode</span>
        </div>
        
        <button
          onClick={toggleTheme}
          className={`relative h-12 w-20 rounded-full p-1 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-accent ${
            isDark ? "bg-accent" : "bg-bgTertiary"
          }`}
          aria-label="Toggle theme"
        >
          <motion.div
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md text-slate-800"
            animate={{ x: isDark ? 32 : 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            {isDark ? <Moon size={18} fill="currentColor" /> : <Sun size={18} fill="currentColor" />}
          </motion.div>
          <div className="absolute inset-0 flex items-center justify-between px-3 pointer-events-none">
            <Sun size={14} className={`${isDark ? "opacity-40" : "opacity-0"} transition-opacity`} />
            <Moon size={14} className={`${!isDark ? "opacity-40" : "opacity-0"} transition-opacity`} />
          </div>
        </button>
      </div>

      <div className="pt-4 border-t border-border/10">
        <div className="text-xs font-medium uppercase tracking-wider text-textSecondary mb-3">Accent Color</div>
        <div className="flex flex-wrap gap-3">
          {accentPalette.map((color) => (
            <button
              key={color}
              className="group relative flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-110"
              style={{ backgroundColor: color }}
              onClick={() => patchSettings({ accent: color })}
              aria-label={`Set accent ${color}`}
            >
              {settings.accent === color && (
                <motion.div
                  layoutId="activeAccent"
                  className="flex items-center justify-center text-white"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                >
                  <Check size={20} strokeWidth={3} />
                </motion.div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
