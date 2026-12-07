import { cn } from "@/lib/utils";
import { useEffect, useState, type ReactNode } from "react";
import type { TankMeasurement } from "@/components/tank.types";
import { TriangleAlertIcon, CircleAlertIcon } from "lucide-react";

const SPEED_ARROW_PATH =
  "M288.662 352H31.338c-17.818 0-26.741-21.543-14.142-34.142l128.662-128.662c7.81-7.81 20.474-7.81 28.284 0l128.662 128.662c12.6 12.599 3.676 34.142-14.142 34.142z";
// Exact bounds of SPEED_ARROW_PATH, so the arrow fills its box with no empty space.
const SPEED_ARROW_VIEWBOX = "11.3 183.34 297.4 168.66";
// The same arrow as a CSS mask: cuts the frosted-glass layer into the arrow shape.
const SPEED_ARROW_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${SPEED_ARROW_VIEWBOX}' preserveAspectRatio='none'><path d='${SPEED_ARROW_PATH}'/></svg>`,
)}")`;

export default function TankComponent({
  values,
  visibility,
  temperatureHangerVisible = false,
}: {
  values: TankMeasurement;
  visibility?: boolean;
  temperatureHangerVisible?: boolean;
}) {
  const productColor: string = values?.color ? values.color : "bg-product";
  const sedimentColor: string = values?.sediment_color
    ? values.sediment_color
    : "bg-sediment";

  const [animate, setAnimate] = useState(false);

  const baseHeight: number = Number(
    values?.max_graduration_level ? values.max_graduration_level : 1,
  );

  const maxLevel: number = Number(values?.max_allowed_level ?? 0);
  const minLevel: number = Number(values?.min_allowed_level ?? 0);
  const level: number = Number(values?.product_level ?? 0);
  const sedimentLevel: number = Number(values?.sediment_level ?? 0);

  const productLevelPercent = ((level / baseHeight) * 100).toFixed(2);
  const sedimentLevelPercent = ((sedimentLevel / baseHeight) * 100).toFixed(2);
  const maxLevelPercent = ((maxLevel / baseHeight) * 100).toFixed(2);
  const minLevelPercent = ((minLevel / baseHeight) * 100).toFixed(2);

  const topValues: ReactNode[] = [
    values?.name ?? values?.label,
    values?.product_level
      ? "L : "+ (Number(values?.product_level) / 1000.0).toFixed(3) + " м"
      : "-",
    values?.pressure || values?.pressure === 0
      ? "Р : "+ Number(values.pressure).toFixed(3) + " bar"
      : "-",
    values?.molar_mass
          ? "Molar : " +Number(values?.molar_mass).toFixed(3)
          : "-",
    values?.free_temperature
        ?  (
          <>
            T<sub>ПФ</sub> : {Number(values?.free_temperature).toFixed(2)} °C
          </>
        ) : (
          "-"
        ),
    values?.vapor_gross_observed_volume ? (
      <>
        V<sub>ПФ</sub> : {Number(values.vapor_gross_observed_volume).toFixed(3)} м³
      </>
    ) : (
      "-"
    ),
    values?.vapor_gross_mass_in_vacuume
        ? (
          <>
            M<sub>ПФ вак.</sub> : {Number(values?.vapor_gross_mass_in_vacuume).toFixed(3)} т
          </>
        ) : (
          "-"
        ),

  ];
  const bottomValues: ReactNode[] = [

    values?.product_temperature
    ?  (
      <>
        T<sub>РФ</sub> : {Number(values?.product_temperature).toFixed(2)} °C
      </>
    ) : (
      "-"
    ),
    values?.total_observed_volume
      ? "V : " + Number(values?.total_observed_volume).toFixed(3) + " м³"
      : "-",
    values?.standard_gross_volume_at15_c
      ?  (
        <>
          V<sub>15</sub> : {(values?.standard_gross_volume_at15_c).toFixed(3)} м³
        </>
      ) : (
        "-"
      ),
    values?.product_standard_density
        ?  (
                  <>
                   ρ<sub>15</sub> : {(values?.product_standard_density / 1000.0).toFixed(4)}  kg/м³
                  </>
                ) : (
                  "-")
                ,
    values?.standard_gross_mass_in_vacuume ?  (
              <>
               M<sub>РФ вак.</sub> : {Number(values?.standard_gross_mass_in_vacuume).toFixed(3) } т
              </>
            ) : (
              "-"
    ),
    values?.vapor_gross_mass_in_vacuume && values?.standard_gross_mass_in_vacuume
      ?  (
                <>
                  M<sub>Σ вак.</sub> : {Number(values?.vapor_gross_mass_in_vacuume + values?.standard_gross_mass_in_vacuume).toFixed(3)} т
                </>
              ) : (
                "-"
              ),
    values?.gas_product_mass
      ?  (
                <>
                  M<sub>Σ пов.</sub> : {Number(values?.gas_product_mass).toFixed(3)} т
                </>
              ) : (
                "-"
              ),
  ];

  const temperatureMarkers = [
    { temp: values?.t1, height: values?.th1 },
    { temp: values?.t2, height: values?.th2 },
    { temp: values?.t3, height: values?.th3 },
    { temp: values?.t4, height: values?.th4 },
    { temp: values?.t5, height: values?.th5 },
  ].reduce((acc: any[], marker) => {
    const numericTemp = Number(marker.temp);
    const numericHeight = Number(marker.height);

    if (
      baseHeight <= 0 ||
      !Number.isFinite(numericHeight) ||
      !Number.isFinite(numericTemp)
    ) {
      return acc;
    }

    const percent = Math.min(
      100,
      Math.max(0, (numericHeight / baseHeight) * 100),
    );


    acc.push({
      value: `${numericTemp.toFixed(1)} °C`,
      percent,
    });

    return acc;
  }, []);

  const speed = values?.product_speed;
  const hasSpeed = speed !== undefined && speed !== null && speed !== 0;
  const isFalling = hasSpeed && speed < 0;

  useEffect(() => {
    setAnimate(!animate);
  }, [values]);

  return (
    <div className="static flex h-full w-full">
      <div
        id={values?.id}
        className={cn(
          "relative h-full w-full items-end rounded-[6px] bg-linear-to-t from-primary/7 to-card font-semibold text-foreground/90 text-xs md:text-base",
          animate
            ? "border animate-borderFade"
            : "border animate-borderFadeOut",
          visibility ? "block" : "hidden",
        )}
      >
        <div
          id="mainLevel"
          style={{ height: `${productLevelPercent}%` }}
          className={`absolute inset-x-0 bottom-0 w-full rounded-sm ${productColor}`}
        />
        <div
          id="sedimentLevel"
          style={{ height: `${sedimentLevelPercent}%` }}
          className={`absolute inset-x-0 bottom-0 w-full ${sedimentColor}`}
        />
        {maxLevel > 0 ? (
          <div
            id="maxLevel"
            style={{ height: `${maxLevelPercent}%` }}
            className={
              "absolute inset-x-0 bottom-0 w-full border-red-600 border-t-2 border-dashed flex justify-end"
            }
          >
            <TriangleAlertIcon
              size="40"
              className={cn(
                "m-2",
                values.is_error || values.is_warning ? "visible" : "hidden",
                values.is_warning ? "text-amber-500" : "",
                values.is_error ? "text-red-400" : "",
              )}
            />
          </div>
        ) : (
          ""
        )}
        {minLevel > 0 ? (
          <div
            id="minLevel"
            style={{ height: `${minLevelPercent}%` }}
            className={
              "absolute inset-x-0 bottom-0 w-full border-red-600 border-t-2 border-dashed"
            }
          />
        ) : (
          ""
        )}
        {!temperatureHangerVisible ? (
          <div
            id="topParameters"
            className="absolute inset-x-0 top-0 h-16 w-full"
          >
            {topValues.map((value, index) => {
              return (
                <div key={`T${index}`} className="w-full text-center font-bold">
                  {value}
                </div>
              );
            })}
          </div>
        ) : null}
        {!temperatureHangerVisible ? (
          <div
            id="bottomParameters"
            className="absolute inset-x-0 bottom-0 h-auto w-full"
          >
            {bottomValues.map((value, index) => {
              return (
                <div key={`B${index}`} className="w-full text-center font-bold">
                  {value}
                </div>
              );
            })}
          </div>
        ) : null}
        {temperatureHangerVisible
          ? temperatureMarkers.map((marker: any, index: number) => (
            <div
              key={`temperature-${index}`}
              style={{ bottom: `${marker.percent < 95 ? marker.percent : 97}%` }}
              className=
              {cn(
                "pointer-events-none absolute left-full -translate-x-full translate-y-1/2 whitespace-nowrap text-[10px] font-semibold  drop-shadow-md md:text-xs border p-0.5",
                (marker.value >= 38) || (marker.value <= -8) ? "bg-yellow-70" : (marker.value >= 40) || (marker.value <= -10) ? "bg-red-80" : "bg-muted",
              )}
            >
              {marker.value}
            </div>
          ))
          : null}
        {!temperatureHangerVisible && hasSpeed ? (
          <div
            id="speed"
            className="pointer-events-none absolute top-1/2 left-1/2 z-10 aspect-[297/169] w-32 max-w-full -translate-x-1/2 -translate-y-1/2 md:w-40"
          >
            {/* Frosted-glass arrow; only this layer turns for a falling level. */}
            <div className={cn("absolute inset-0", isFalling && "rotate-180")} aria-hidden="true">
              <div
                className="absolute inset-0 bg-linear-to-br from-white/60 via-white/25 to-white/10 backdrop-blur-md backdrop-saturate-150 dark:from-white/30 dark:via-white/10 dark:to-white/5"
                style={{
                  maskImage: SPEED_ARROW_MASK,
                  maskSize: "100% 100%",
                  maskRepeat: "no-repeat",
                }}
              />
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox={SPEED_ARROW_VIEWBOX}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full overflow-visible fill-none stroke-white/70 dark:stroke-white/40"
              >
                <path
                  d={SPEED_ARROW_PATH}
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
            {/* Speed text sits on the wide side of the arrow and never rotates. */}
            <div
              id="speedValue"
              className={cn(
                "relative flex h-full flex-col items-center text-center text-[11px] leading-tight font-bold whitespace-nowrap text-foreground md:text-sm",
                isFalling ? "justify-start pt-1.5" : "justify-end pb-1.5",
              )}
            >
              <div>{values?.product_speed_volume?.toFixed(1) ?? "-"} м³/г</div>
              <div>{values?.product_speed_mass?.toFixed(1) ?? "-"} т/г</div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
