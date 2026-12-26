"use client";

import { Check, Sun, Moon } from "lucide-react";
import { useAppStore } from "@/lib/store/app-store";

const colors = [
  ["Pine", "#21634f"], ["Lake", "#195b86"], ["Ink", "#49529b"], ["Heather", "#765182"],
  ["Brick", "#9d4638"], ["Copper", "#925321"], ["Olive", "#566428"], ["Graphite", "#46535a"],
];

export function ThemePicker() {
  const { theme, accent } = useAppStore((s) => s.settings);
  const patch = useAppStore((s) => s.patchSettings);
  return (
    <div className="theme-picker">
      <div className="modes" role="group" aria-label="Theme">
        <button aria-pressed={theme === "light"} onClick={() => patch({ theme: "light" })}><Sun size={16} />Light</button>
        <button aria-pressed={theme === "dark"} onClick={() => patch({ theme: "dark" })}><Moon size={16} />Dark</button>
      </div>
      <div className="colors" role="group" aria-label="Accent color">
        {colors.map(([name, value]) => (
          <button key={value} style={{ backgroundColor: value }} aria-pressed={accent === value}
            title={name} aria-label={name} onClick={() => patch({ accent: value })}>
            {accent === value && <Check size={16} />}
          </button>
        ))}
      </div>
    </div>
  );
}
