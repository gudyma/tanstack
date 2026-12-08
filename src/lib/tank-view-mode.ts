import { useSyncExternalStore } from "react";

/**
 * How the tank component shows its top / bottom parameters.
 * The choice is stored in localStorage and shared by every tank on the page.
 */
export const TANK_VIEW_MODES = [
  "gas-compact",
  "gas-extended",
  "oil-compact",
  "oil-extended",
  "general-liquid",
] as const;

export type TankViewMode = (typeof TANK_VIEW_MODES)[number];

/** Parameters the tank component can show; a mode may hide some of them. */
export type TankParameterKey =
  | "level"
  | "pressure"
  | "molarMass"
  | "vaporTemperature"
  | "vaporVolume"
  | "vaporMassVacuum"
  | "productTemperature"
  | "totalVolume"
  | "volume15"
  | "density15"
  | "productMassVacuum"
  | "totalMassVacuum"
  | "totalMassAir";

export interface TankViewModeConfig {
  /** Show the short text (L, P, V…) before each numerical value. */
  showLabels: boolean;
  hidden: ReadonlySet<TankParameterKey>;
}

const OIL_HIDDEN: TankParameterKey[] = [
  "molarMass",
  "density15",
  "totalMassVacuum",
  "pressure",
];

export const TANK_VIEW_MODE_CONFIG: Record<TankViewMode, TankViewModeConfig> = {
  "gas-compact": {
    showLabels: false,
    hidden: new Set<TankParameterKey>([
      "molarMass",
      "density15",
      "totalMassVacuum",
      "vaporMassVacuum",
    ]),
  },
  "gas-extended": { showLabels: true, hidden: new Set() },
  "oil-compact": { showLabels: false, hidden: new Set(OIL_HIDDEN) },
  "oil-extended": { showLabels: true, hidden: new Set(OIL_HIDDEN) },
  "general-liquid": {
    showLabels: false,
    hidden: new Set<TankParameterKey>([...OIL_HIDDEN, "volume15"]),
  },
};

export const DEFAULT_TANK_VIEW_MODE: TankViewMode = "gas-extended";

const STORAGE_KEY = "tank-view-mode";
const listeners = new Set<() => void>();
let memoryMode: TankViewMode | null = null;

function isTankViewMode(value: unknown): value is TankViewMode {
  return TANK_VIEW_MODES.includes(value as TankViewMode);
}

function readMode(): TankViewMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isTankViewMode(stored) ? stored : DEFAULT_TANK_VIEW_MODE;
  } catch {
    return DEFAULT_TANK_VIEW_MODE;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setTankViewMode(mode: TankViewMode) {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
    memoryMode = null;
  } catch {
    // Storage unavailable (private mode…): the choice lasts for this page only.
    memoryMode = mode;
  }
  listeners.forEach((listener) => listener());
}

export function useTankViewMode(): TankViewMode {
  return useSyncExternalStore(
    subscribe,
    () => memoryMode ?? readMode(),
    () => DEFAULT_TANK_VIEW_MODE,
  );
}
