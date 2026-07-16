import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/**
 * Small semi-transparent info icon that opens an explanation popover.
 * Use next to any interactive element (except the main action on a screen).
 */
export default function InfoTip({ label, testid }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Info"
          data-testid={testid || "info-tip"}
          className="ml-2 inline-grid h-5 w-5 place-items-center rounded-full border border-[#E1D9C6]/30 bg-white/60 text-black/70 hover:bg-white"
        >
          <Info size={12} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="max-w-xs border border-[#E1D9C6] rounded-xl bg-white p-3 font-body text-sm text-black shadow-soft"
        sideOffset={8}
      >
        {label}
      </PopoverContent>
    </Popover>
  );
}
