import { createServerFn } from "@tanstack/react-start";
import { z } from "@/lib/zod";
import { fetchApi, readApiJson } from "@/server/api.server";

export const getCurrentTanks = createServerFn().handler(() => readApiJson("/api/current"));

export const getTanks = createServerFn().handler(async () => {
  try {
    return await readApiJson("/api/tanks");
  } catch (error) {
    console.error(`Error loading /api/tanks: ${error}`);
    return [];
  }
});

export const getTankContent = createServerFn().handler(() => readApiJson("/api/tanksContentInfo"));

const journalRange = { tank: z.string(), start: z.string(), end: z.string() };

export const getJournalCount = createServerFn()
  .validator(z.object(journalRange))
  .handler(({ data }) => readApiJson("/api/tankDataCount", data));

export const getJournalRows = createServerFn()
  .validator(z.object({ ...journalRange, limit: z.string(), offset: z.string() }))
  .handler(({ data }) => readApiJson("/api/tankData", data));

export const getParameterRows = createServerFn()
  .validator(z.object({ ...journalRange, parameter: z.string() }))
  .handler(({ data }) => readApiJson("/api/tankDataByParameter", data));

export const getTankSnapshot = createServerFn()
  .validator(z.string())
  .handler(({ data }) => readApiJson("/api/report/nearestTankData", { date: data }));

export const saveTankSettings = createServerFn({ method: "POST" })
  .validator(z.record(z.string(), z.string()))
  .handler(async ({ data }) => (await fetchApi("/api/tankSettings", "POST", data)).ok);

export const writeDensity = createServerFn({ method: "POST" })
  .validator(z.record(z.string(), z.string()))
  .handler(async ({ data }) => (await fetchApi("/api/writeDensityWithMolar", "POST", data)).ok);
