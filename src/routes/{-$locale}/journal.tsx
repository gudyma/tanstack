import { createFileRoute } from "@tanstack/react-router";
import { getIntlayer } from "intlayer";
import { useIntlayer, useLocale } from "react-intlayer";

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import MultipleSelector, {
  type Option,
} from "@/components/ui/multiple-selector";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateTimeRangePicker } from "@/components/ui/date-time-range-picker";
import { Label } from "@/components/ui/label";
import HooksApp from "@/components/uplot/uplot-react-example";
import JournalTable from "@/components/journal-table";
import type { Tank, TankParameterData } from "@/components/tank.types";
import {
  JOURNAL_FILTERS_STORAGE_KEY,
  parseJournalFilters,
  type JournalFilters,
} from "@/lib/journal-filters";
import {
  getJournalAxisOptions,
  loadJournalGraphData,
  setJournalAxisParameters,
  type JournalAxisParameters,
  type JournalGraphParameter,
} from "@/lib/journal-graph";

/** Graph parameters; labels come from the journal dictionary (GraphParameters). */
const PARAMETER_OPTIONS: { key: GraphParameterKey; value: string }[] = [
  { key: "productLevel", value: "product_level" },
  { key: "sedimentLevel", value: "sediment_level" },
  { key: "productTemperature", value: "product_temperature" },
  { key: "vaporTemperature", value: "free_temperature" },
  { key: "pressure", value: "pressure" },
  { key: "speed", value: "product_speed" },
  { key: "totalVolume", value: "total_observed_volume" },
  { key: "productVolume", value: "gross_observed_volume" },
  { key: "vaporVolume", value: "vapor_gross_observed_volume" },
  { key: "sedimentVolume", value: "sediment_volume" },
  { key: "volume15", value: "standard_gross_volume_at15c" },
  { key: "density", value: "observed_density" },
  { key: "density15", value: "round(standard_gross_mass_in_vacuume/standard_gross_volume_at15c, 4)" },
  { key: "productMassVacuum", value: "standard_gross_mass_in_vacuume" },
  { key: "productMass", value: "product_mass" },
  { key: "vaporMassVacuum", value: "vapor_gross_mass_in_vacuume" },
  { key: "vaporMass", value: "vapor_gross_mass" },
  { key: "totalMass", value: "gas_product_mass" },
];

/** Temperature sensors: the label is the same in every language. */
const SENSOR_OPTIONS: Option[] = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  label: `Т${n}`,
  value: `t${n}`,
}));

/** Selected parameters keep the label of the language they were picked in. */
function relabelParameters<T extends { value: string; label: string }>(
  selected: T[],
  options: Option[],
): T[] {
  return selected.map((parameter) => ({
    ...parameter,
    label:
      options.find((option) => option.value === parameter.value)?.label ??
      parameter.label,
  }));
}

type GraphParameterKey =
  | "productLevel"
  | "sedimentLevel"
  | "productTemperature"
  | "vaporTemperature"
  | "pressure"
  | "speed"
  | "totalVolume"
  | "productVolume"
  | "vaporVolume"
  | "sedimentVolume"
  | "volume15"
  | "density"
  | "density15"
  | "productMassVacuum"
  | "productMass"
  | "vaporMassVacuum"
  | "vaporMass"
  | "totalMass";
import { getTanks } from "@/lib/serverFunctions";

export const Route = createFileRoute("/{-$locale}/journal")({
  component: RouteComponent,
  loader: () => getTanks(),
  head: ({ params }) => {
    const { locale } = params;
    const metaContent = getIntlayer("journalContent", locale);

    return {
      meta: [
        { title: metaContent.title },
        { content: metaContent.meta.description, name: "description" },
      ],
    };
  },
});

function RouteComponent() {
  const loaderData: Tank[] = Route.useLoaderData();

  const content = useIntlayer("journalContent");
  const { locale } = useLocale();

  const parameterOptions = useMemo<Option[]>(
    () => [
      ...PARAMETER_OPTIONS.map(({ key, value }) => ({
        value,
        label: content.GraphParameters[key].value,
      })),
      ...SENSOR_OPTIONS,
    ],
    [content],
  );
  const localizeParameters = useCallback(
    <T extends { value: string; label: string }>(selected: T[]) =>
      relabelParameters(selected, parameterOptions),
    [parameterOptions],
  );

  const [endDate, setEndDate] = useState(() => new Date());
  const [startDate, setStartDate] = useState(
    () => new Date(endDate.getTime() - 60 * 60 * 1000),
  );
  const [tank, setTank] = useState("");
  const [filtersRestored, setFiltersRestored] = useState(false);
  // Requests use the snapshot confirmed by Apply or Update data.
  const [appliedFilters, setAppliedFilters] = useState<JournalFilters | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });
  const [tableLoading, setTableLoading] = useState(false);
  const [graphLoading, setGraphLoading] = useState(false);
  const validRange =
    Number.isFinite(startDate.getTime()) &&
    Number.isFinite(endDate.getTime()) &&
    startDate <= endDate;

  useEffect(() => {
    try {
      const saved = parseJournalFilters(
        localStorage.getItem(JOURNAL_FILTERS_STORAGE_KEY),
      );
      if (saved) {
        setStartDate(new Date(saved.startDate));
        setEndDate(new Date(saved.endDate));
        if (loaderData.some((item) => item.value === saved.tank)) {
          setTank(saved.tank);
          setAppliedFilters(saved);
        }
      }
    } catch (error) {
      console.warn("Could not restore journal filters:", error);
    }
    setFiltersRestored(true);
  }, []);

  useEffect(() => {
    if (!filtersRestored || !validRange) return;

    try {
      localStorage.setItem(
        JOURNAL_FILTERS_STORAGE_KEY,
        JSON.stringify({
          tank,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        } satisfies JournalFilters),
      );
    } catch (error) {
      console.warn("Could not save journal filters:", error);
    }
  }, [filtersRestored, tank, startDate, endDate, validRange]);

  function updateData(from = startDate, to = endDate) {
    if (
      !filtersRestored ||
      !tank ||
      !Number.isFinite(from.getTime()) ||
      !Number.isFinite(to.getTime()) ||
      from > to
    ) return;

    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    // A new snapshot also refreshes requests when the values have not changed.
    setAppliedFilters({
      tank,
      startDate: from.toISOString(),
      endDate: to.toISOString(),
    });
  }

  const [axisParameters, setAxisParameters] = useState<JournalAxisParameters>({
    left: [],
    right: [],
  });
  const parameters = useMemo<JournalGraphParameter[]>(() => [
    ...axisParameters.left.map((parameter) => ({
      ...parameter,
      axis: "left" as const,
    })),
    ...axisParameters.right.map((parameter) => ({
      ...parameter,
      axis: "right" as const,
    })),
  ], [axisParameters]);
  const [parameterData, setParameterData] = useState<
    Record<string, TankParameterData[]>
  >({});
  const graphSeries = useMemo(
    () =>
      localizeParameters(parameters).map((parameter) => ({
        ...parameter,
        data: parameterData[parameter.value] ?? [],
      })),
    [localizeParameters, parameters, parameterData],
  );
  const baseURL = process.env.API_URL || "http://localhost:5000";
  const dataLoadError = content.DataLoadError.value;
  const parameterLoadError = content.ParameterDataLoadError.value;

  useEffect(() => {
    setParameterData({});
    if (!appliedFilters || parameters.length === 0) {
      setGraphLoading(false);
      return;
    }

    const filters = appliedFilters;
    const controller = new AbortController();
    setGraphLoading(true);

    async function loadGraphData() {
      try {
        const { data, failures } = await loadJournalGraphData(
          baseURL,
          filters,
          parameters,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setParameterData(data);
          if (failures.length > 0) {
            failures.forEach(({ parameter, error }) => {
              console.error(`Error loading ${parameter.value}:`, error);
            });
            toast.error(parameterLoadError, {
              description: localizeParameters(failures.map(({ parameter }) => parameter))
                .map((parameter) => parameter.label)
                .join(", "),
            });
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Error loading parameter data:", error);
          toast.error(dataLoadError);
        }
      } finally {
        if (!controller.signal.aborted) setGraphLoading(false);
      }
    }

    void loadGraphData();
    return () => controller.abort();
  }, [appliedFilters, parameters, baseURL, dataLoadError, parameterLoadError]);

  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const updateSize = () => {
      const { width, height } = box.getBoundingClientRect();
      setWidth(width);
      setHeight(Math.max(0, height - 50));
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative my-1 h-full w-full overflow-auto md:mb-0">
      <div className="sticky top-0 z-50 w-full items-center justify-center border-x border-b bg-muted/60 backdrop-blur-sm">
        <div className="flex flex-row flex-wrap items-center justify-center gap-2 px-2 py-2 md:px-4">
          <div className="flex w-full flex-row sm:w-auto">
            <Label className="mr-2" htmlFor="tankSelect">
              {content.TankSelectHeader}
            </Label>
            <Select name="Tank name" value={tank} onValueChange={setTank}>
              <SelectTrigger className="w-full" id="tankSelect">
                <SelectValue placeholder={content.SelectTankPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {loaderData?.map((tank, index) => {
                  return (
                    <SelectItem key={index} value={tank?.value}>
                      {tank?.label}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <DateTimeRangePicker
            value={{ from: startDate, to: endDate }}
            disabled={!filtersRestored}
            onChange={({ from, to }) => {
              setStartDate(from);
              setEndDate(to);
              updateData(from, to);
            }}
          />
          <Button
            type="button"
            onClick={() => updateData()}
            disabled={
              !filtersRestored ||
              !tank ||
              !validRange ||
              tableLoading ||
              graphLoading
            }
            aria-busy={tableLoading || graphLoading}
          >
            <RefreshCw
              aria-hidden="true"
              className={tableLoading || graphLoading ? "animate-spin" : undefined}
            />
            {tableLoading || graphLoading
              ? content.UpdatingData
              : content.UpdateData}
          </Button>
          {!validRange && (
            <p role="alert" className="w-full text-center text-sm text-destructive">
              {content.InvalidDateRange}
            </p>
          )}
        </div>
      </div>
      <div className="w-full px-2 pt-2">
        <JournalTable
          lang={locale}
          filters={appliedFilters}
          pagination={pagination}
          onPaginationChange={setPagination}
          onLoadingChange={setTableLoading}
        />
      </div>
      <div className="mt-4 mb-18 w-full px-1">
        <Tabs defaultValue="main" className="w-full px-1 md:px-2">
          <TabsList className="grid w-full grid-cols-1 ">
            <TabsTrigger value="main">{content.GraphTab}</TabsTrigger>
          </TabsList>
          <TabsContent value="main">
            <Card className="h-[80vh] p-0">
              <CardHeader />
              <CardContent className="m-0 flex h-full min-h-0 w-full flex-col">
                <div className="grid w-full shrink-0 grid-cols-1 gap-4 px-4 md:grid-cols-2">
                  {(["left", "right"] as const).map((axis) => (
                    <div key={axis} className="min-w-0 space-y-2">
                      <Label htmlFor={`journal-${axis}-parameters`}>
                        {axis === "left" ? content.LeftYAxis : content.RightYAxis}
                      </Label>
                      <MultipleSelector
                        maxSelected={2}
                        onMaxSelected={() => {
                          toast.warning(content.MaxAxisParameters.value);
                        }}
                        value={localizeParameters(axisParameters[axis])}
                        onChange={(value) => {
                          setAxisParameters((current) =>
                            setJournalAxisParameters(current, axis, value),
                          );
                        }}
                        options={getJournalAxisOptions(
                          parameterOptions,
                          axisParameters[axis === "left" ? "right" : "left"],
                        )}
                        inputProps={{ id: `journal-${axis}-parameters` }}
                        placeholder={content.SelectGraphParameters.value}
                        emptyIndicator={
                          <p className="py-2 text-center text-sm text-muted-foreground">
                            {content.NoParametersFound}
                          </p>
                        }
                      />
                    </div>
                  ))}
                </div>
                <div ref={boxRef} className="flex min-h-0 w-full flex-1 touch-none">
                  {width > 0 && height > 0 && (
                    <HooksApp
                      width={width}
                      height={height}
                      series={graphSeries}
                      leftAxisLabel={localizeParameters(axisParameters.left)
                        .map((parameter) => parameter.label)
                        .join(" / ")}
                      rightAxisLabel={localizeParameters(axisParameters.right)
                        .map((parameter) => parameter.label)
                        .join(" / ")}
                    />
                  )}
                </div>
              </CardContent>

              <CardFooter />
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
