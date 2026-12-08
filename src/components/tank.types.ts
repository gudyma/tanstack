export interface TankSettingsForm {
  max_allowed_level: number | null;
  min_allowed_level: number | null;
  volume_threshold: number | null;
  mass_threshold: number | null;
}

export interface Tank {
  park: string;
  park_id: string;
  value: string;
  label: string;
  /** 1-based grid row of the tank on the tank view page. */
  row?: number | null;
  /** 1-based grid column of the tank on the tank view page. */
  column?: number | null;
}

export interface TankParameterData {
  parameter: string | number | null;
  timestamp: Date | string;
}

export interface TankMeasurement extends Tank {
  id: string;
  name?: string | null;
  product?: string | null;
  product_id?: string | number | null;
  enabled?: boolean | null;
  description?: string | null;
  company_owner_id?: string | null;

  max_graduration_level?: number;
  min_graduration_level?: number | null;
  max_allowed_level?: number | null;
  min_allowed_level?: number | null;
  max_graduration_volume?: number | null;
  min_graduration_volume?: number | null;

  level_sensor_id?: string | null;
  saved_volume?: number | null;
  volume_threshold?: number | null;
  saved_mass?: number | null;
  mass_threshold?: number | null;

  group?: string | null;
  subgroup?: string | null;
  standard?: string | null;
  color?: string | null;
  sediment_color?: string | null;
  default_density?: number | null;

  timestamp?: string | null;

  product_level?: number | null;
  sediment_level?: number | null;
  product_temperature?: number | null;
  free_temperature?: number | null;
  pressure?: number | null;
  product_speed?: number | null;

  total_observed_volume?: number | null;
  gross_observed_volume?: number | null;
  vapor_gross_observed_volume?: number | null;
  sediment_volume?: number | null;

  standard_gross_volume_at15_c?: number | null;
  standard_gross_volume_at20_c?: number | null;
  gost_standard_gross_volume_at15_c?: number | null;
  gost_standard_gross_volume_at20_C?: number | null;

  observed_density?: number | null;
  product_standard_density?: number | null;
  gost_observed_density?: number | null;

  standard_gross_mass_in_vacuume?: number | null;
  gost_gross_mass_in_vacuume?: number | null;
  product_mass?: number | null;
  gost_product_mass?: number | null;

  vapor_gross_mass_in_vacuume?: number | null;
  vapor_gross_mass?: number | null;

  gas_product_mass?: number | null;
  molar_mass?: number | null;

  t1?: number | null;
  t2?: number | null;
  t3?: number | null;
  t4?: number | null;
  t5?: number | null;
  t6?: number | null;
  t7?: number | null;

  th1?: number | null;
  th2?: number | null;
  th3?: number | null;
  th4?: number | null;
  th5?: number | null;
  th6?: number | null;
  th7?: number | null;

  level_percent?: number;
  volume_percent?: number;
  product_speed_volume?: number;
  product_speed_mass?: number;
  time_left?: string;

  is_error?: boolean | null;
  is_warning?: boolean | null;
}

export function checkTankMeasurements(measurements: TankMeasurement[]): {
  is_error: boolean;
  is_warning: boolean;
} {
  const is_error = measurements.some((m) => m.is_error === true);
  const is_warning = measurements.some((m) => m.is_warning === true);

  return { is_error, is_warning };
}


/** Default layout when tanks have no position: 2 rows, tanks split over them. */
const DEFAULT_TANK_GRID_ROWS = 2;

export interface TankGridLayout {
  rows: number;
  cols: number;
  /** True when every tank is drawn in its own row/column cell. */
  positioned: boolean;
}

/** Row/column must be a positive integer (numeric strings are accepted). */
function isGridIndex(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1;
}

/** Tank row/column when both are set to positive integers, else null. */
export function getTankGridPosition(
  tank: Tank,
): { row: number; column: number } | null {
  if (!isGridIndex(tank?.row) || !isGridIndex(tank?.column)) return null;
  return { row: Number(tank.row), column: Number(tank.column) };
}

/**
 * Grid size of the tank view. If every tank has a row and a column, the grid
 * is as large as the biggest row and column. Otherwise it falls back to 2 rows
 * with half of the tanks per row.
 */
export function getTankGridLayout(tanks: Tank[] | undefined): TankGridLayout {
  const list = tanks ?? [];
  const positions = list.map(getTankGridPosition);

  if (list.length > 0 && positions.every((p) => p !== null)) {
    return {
      rows: Math.max(...positions.map((p) => p!.row)),
      cols: Math.max(...positions.map((p) => p!.column)),
      positioned: true,
    };
  }

  return {
    rows: DEFAULT_TANK_GRID_ROWS,
    cols: Math.max(1, Math.ceil(list.length / DEFAULT_TANK_GRID_ROWS)),
    positioned: false,
  };
}
