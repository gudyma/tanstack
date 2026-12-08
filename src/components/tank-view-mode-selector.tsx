import { CheckIcon } from "lucide-react";
import { useIntlayer } from "react-intlayer";

import { cn } from "@/lib/utils";
import {
  TANK_VIEW_MODES,
  setTankViewMode,
  useTankViewMode,
  type TankViewMode,
} from "@/lib/tank-view-mode";

/** Picks how the tank component shows its parameters (see tank-view-mode.ts). */
export function TankViewModeSelector() {
  const content = useIntlayer("more-drawer");
  const mode = useTankViewMode();

  const labels: Record<TankViewMode, string> = {
    "gas-compact": content.TankViewGasCompact.value,
    "gas-extended": content.TankViewGasExtended.value,
    "oil-compact": content.TankViewOilCompact.value,
    "oil-extended": content.TankViewOilExtended.value,
    "general-liquid": content.TankViewGeneralLiquid.value,
  };

  return (
    <ol
      aria-label={content.TankViewLabel.value}
      className="divide-text/20 divide-y divide-dashed rounded-2xl overflow-y-auto p-1"
    >
      {TANK_VIEW_MODES.map((value) => (
        <li className="py-1" key={value}>
          <button
            type="button"
            aria-pressed={mode === value}
            onClick={() => setTankViewMode(value)}
            className={cn(
              "flex w-full flex-row items-center hover:bg-muted rounded-md gap-3 px-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              mode === value ? "border" : "",
            )}
          >
            <span className="flex flex-row items-center text-nowrap">
              {mode === value ? (
                <CheckIcon size={20} className="mr-2" aria-hidden="true" />
              ) : null}
              {labels[value]}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
