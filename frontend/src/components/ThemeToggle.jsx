import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

export default function ThemeToggle({ compact = false }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      data-testid="theme-toggle"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex items-center gap-2 rounded-full border border-[#E1D9C6] bg-white px-3 py-2 font-head text-xs font-bold uppercase shadow-soft transition hover:border-[#2E7D6B] ${compact ? "" : "sm:px-4 sm:py-2.5"}`}
    >
      <span className={`grid h-6 w-6 place-items-center rounded-full ${isDark ? "bg-[#1A2530] text-[#F7E7B0]" : "bg-[#FDECDC] text-[#E58A4C]"}`}>
        {isDark ? <Moon size={13} /> : <Sun size={13} />}
      </span>
      <span className="hidden sm:inline">{isDark ? "Night" : "Day"}</span>
    </button>
  );
}
