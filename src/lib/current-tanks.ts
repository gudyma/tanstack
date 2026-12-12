import { getCurrentTanks } from "@/lib/serverFunctions";
import { useQuery } from "@tanstack/react-query";
import type { TankMeasurement } from "@/components/tank.types";

export function extendTankData(tankData: any[]): TankMeasurement[] {
  return tankData.map((item: any) => {
    const maxLevel = item.max_graduration_level ?? 0;
    const maxVolume = item.max_graduration_volume ?? 0;
    const productLevel = item.product_level ?? 0;
    const productSpeed = item.product_speed ?? 0;
    const observedDensity = item.observed_density ?? 0;
    const maxAllowed = item.max_allowed_level;
    const minAllowed = item.min_allowed_level;

    return {
      ...item,
      level_percent:
        productLevel && maxLevel !== 0
          ? (productLevel / maxLevel) * 100
          : 0,
      volume_percent:
        item.total_observed_volume && maxVolume && maxVolume !== 0
          ? (item.total_observed_volume / maxVolume) * 100
          : 0,
      product_speed_volume:
        productSpeed && maxVolume && maxLevel && maxLevel !== 0
          ? (productSpeed * maxVolume) / maxLevel
          : 0,
      product_speed_mass:
        productSpeed &&
        maxVolume &&
        observedDensity &&
        maxLevel &&
        maxLevel !== 0
          ? ((productSpeed * maxVolume) / maxLevel) * observedDensity
          : 0,
      time_left:
        productLevel &&
        productSpeed &&
        maxAllowed !== undefined &&
        maxAllowed !== null &&
        minAllowed !== undefined &&
        minAllowed !== null &&
        productSpeed !== 0
          ? productSpeed > 0
            ? `${Math.floor((maxAllowed - productLevel) / productSpeed / 60).toFixed(0)}г:${((Math.floor(maxAllowed - productLevel) / productSpeed) % 60).toFixed(0)}хв`
            : `${Math.floor((productLevel - minAllowed) / Math.abs(productSpeed) / 60).toFixed(0)}г:${((Math.floor(productLevel - minAllowed) / Math.abs(productSpeed)) % 60).toFixed(0)}хв`
          : "-",
      is_error:
        item?.product_level > item?.max_allowed_level ||
        item?.product_level < item?.min_allowed_level ||
        (item?.sediment_level > 0 &&
          item?.sediment_level > item?.max_allowed_level),

      is_warning:
        item?.mass_threshold && item?.saved_mass
          ? Math.abs(
              Number(item?.saved_mass ?? 0) -
                Number(item?.product_mass ?? 0),
            ) > Number(item?.mass_threshold ?? 0)
          : false || (item?.volume_threshold && item?.saved_volume)
            ? Math.abs(
                Number(item?.saved_volume ?? 0) -
                  Number(item?.total_observed_volume ?? 0),
              ) > Number(item?.volume_threshold ?? 0)
            : false,
    };
  });
}

const emptyTanks: TankMeasurement[] = [];

export function useCurrentTanks() {
  const query = useQuery({
    queryKey: ["tanks", "current"],
    queryFn: async ({ signal }) => {
      const rows = await getCurrentTanks({ signal });
      if (!Array.isArray(rows)) throw new Error("Expected current tanks to be an array");
      return extendTankData(rows);
    },
    refetchInterval: 1000,
    refetchIntervalInBackground: true,
    retry: false,
  });
  return { tanks: query.data ?? emptyTanks, updatedAt: query.dataUpdatedAt };
}
