"use client";

import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { z } from "@/lib/zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { type PropsWithChildren } from "react";
import TankComponent from "@/components/tank-component";
import type {
  TankMeasurement,
  TankSettingsForm,
} from "@/components/tank.types";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useIntlayer } from "react-intlayer";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";

interface TankDrawerProps {
  values: TankMeasurement;
}

function TankDrawerElements({ values }: TankDrawerProps) {
  const content = useIntlayer("tank-drawer");
  const formSchema = z.object({
    max_allowed_level: z.nullable(
      z.number().check(z.gte(0), z.lte(values.max_graduration_level ?? 20000)),
    ),

    min_allowed_level: z.nullable(
      z.number().check(z.gte(0), z.lte(values.max_graduration_level ?? 20000)),
    ),

    volume_threshold: z.nullable(
      z.number().check(z.gte(0), z.lte(values.max_graduration_volume ?? 10000)),
    ),

    mass_threshold: z.nullable(
      z.number().check(z.gte(0), z.lte(values.max_graduration_volume ?? 10000)),
    ),
  });

  const thresholdsForm = useForm({
    defaultValues: {
      max_allowed_level: values.max_allowed_level,
      min_allowed_level: values.min_allowed_level,
      volume_threshold: values.volume_threshold,
      mass_threshold: values.mass_threshold,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      const tankIdentifier = values.value ?? values.id;

      if (!tankIdentifier) {
        toast(content.UnknownTank.value);
        return;
      }

      const url = new URL("/api/tankSettings", API_BASE_URL);
      url.searchParams.set("tank", String(tankIdentifier));

      (
        [
          "max_allowed_level",
          "min_allowed_level",
          "volume_threshold",
          "mass_threshold",
        ] satisfies Array<keyof TankSettingsForm>
      ).forEach((field) => {
        const fieldValue = value[field];
        if (fieldValue !== null && fieldValue !== undefined) {
          url.searchParams.set(field, String(fieldValue));
        } else {
          url.searchParams.set(field, "0");
        }
      });

      const savedMass = values.product_mass;
      if (savedMass !== null && savedMass !== undefined) {
        url.searchParams.set("saved_mass", String(savedMass));
      }

      const savedVolume = values.gross_observed_volume;
      if (savedVolume !== null && savedVolume !== undefined) {
        url.searchParams.set("saved_volume", String(savedVolume));
      }
      try {
        const response = await fetch(url, { method: "POST" });
        if (!response.ok) {
          throw new Error("Failed to save tank settings");
        }

        toast.info(content.SaveSuccess.value);
      } catch (error) {
        toast.error(content.SaveError.value);
      }
    },
  });

  const [volumeThresholdEnabled, setVolumeThresholdEnabled] = useState(
    values.volume_threshold != null && values.volume_threshold > 0,
  );
  const [massThresholdEnabled, setMassThresholdEnabled] = useState(
    values.mass_threshold != null && values.mass_threshold > 0,
  );
  const handleVolumeToggle = (enabled: boolean) => {
    setVolumeThresholdEnabled(enabled);
    if (!enabled) {
      thresholdsForm.setFieldValue("volume_threshold", null);
    }
  };

  const handleMassToggle = (enabled: boolean) => {
    setMassThresholdEnabled(enabled);
    if (!enabled) {
      thresholdsForm.setFieldValue("mass_threshold", null);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row-reverse w-full h-96 items-center sm:items-start overflow-y-auto gap-4">
      <div className="flex flex-col w-full md:max-w-64 gap-y-1">
        <Card className="w-full sm:max-w-sm py-4">
          <CardContent className="">
            <form
              id="form"
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                void thresholdsForm.handleSubmit();
              }}
            >
              <FieldGroup className="gap-2.5">
                <thresholdsForm.Field
                  name="max_allowed_level"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          {content.MaxAllowedLevel}
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="number"
                          step="any"
                          value={Number(field.state.value)}
                          onBlur={field.handleBlur}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          aria-invalid={isInvalid}
                          inputMode="decimal"
                          autoComplete="off"
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                />
                <thresholdsForm.Field
                  name="min_allowed_level"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          {content.MinAllowedLevel}
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="number"
                          step="any"
                          value={Number(field.state.value)}
                          onBlur={field.handleBlur}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          aria-invalid={isInvalid}
                          autoComplete="off"
                          inputMode="decimal"
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                />
                <thresholdsForm.Field
                  name="volume_threshold"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <div className="flex items-center justify-between">
                          <FieldLabel htmlFor={field.name}>
                            {content.VolumeThreshold}
                          </FieldLabel>
                          <Switch
                            aria-label={content.EnableVolumeThreshold.value}
                            checked={volumeThresholdEnabled}
                            onCheckedChange={handleVolumeToggle}
                            aria-checked={volumeThresholdEnabled}
                          />
                        </div>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="number"
                          step="any"
                          value={Number(field.state.value)}
                          onBlur={field.handleBlur}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          aria-invalid={isInvalid}
                          autoComplete="off"
                          inputMode="decimal"
                          className={cn(
                            "w-full",
                            volumeThresholdEnabled ? "visible" : "hidden",
                          )}
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                />
                <thresholdsForm.Field
                  name="mass_threshold"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <div className="flex items-center justify-between">
                          <FieldLabel htmlFor={field.name}>
                            {content.MassThreshold}
                          </FieldLabel>
                          <Switch
                            aria-label={content.EnableMassThreshold.value}
                            checked={massThresholdEnabled}
                            onCheckedChange={handleMassToggle}
                            aria-checked={massThresholdEnabled}
                          />
                        </div>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="number"
                          step="any"
                          value={Number(field.state.value)}
                          onBlur={field.handleBlur}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          aria-invalid={isInvalid}
                          autoComplete="off"
                          inputMode="decimal"
                          className={cn(
                            "w-full",
                            massThresholdEnabled ? "visible" : "hidden",
                          )}
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                />
                <Button type="submit" form="form">
                  {content.Save}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="flex flex-row w-full">
        <div className="flex flex-col w-full px-4 min-h-96 gap-y-1">
          <Label className="font-bold">{content.Volume15}</Label>
          <Label className="mb-0.5">{`${values.standard_gross_volume_at15_c ?? "-"} м³`}</Label>
          <Separator />
          <Label className="font-bold">{content.ProductDensity}</Label>
          <Label className="mb-0.5">{`${values.observed_density ?? "-"} т/м³`}</Label>
          <Separator />
          <Label className="font-bold">{content.ProductMassVacuum}</Label>
          <Label className="mb-0.5">{`${values.standard_gross_mass_in_vacuume ?? "-"} т`}</Label>
          <Separator />
          <Label className="font-bold">{content.ProductMass}</Label>
          <Label className="mb-0.5">{`${values.product_mass ?? "-"} т`}</Label>
          <Separator />
          <Label className="font-bold">{content.VaporMassVacuum}</Label>
          <Label className="mb-0.5">{`${values.vapor_gross_mass_in_vacuume ?? "-"} т`}</Label>
          <Separator />
          <Label className="font-bold">{content.VaporMass}</Label>
          <Label className="mb-0.5">{`${values.vapor_gross_mass ?? "-"} т`}</Label>
          <Separator />
          <Label className="font-bold">{content.TotalProductMass}</Label>
          <Label className="mb-0.5">{`${values.gas_product_mass ?? "-"} т`}</Label>
          <Separator />
          <Label className="font-bold">{content.MolarMass}</Label>
          <Label className="mb-0.5">{`${values.molar_mass ?? "-"}`}</Label>
        </div>
        <div className="flex flex-col w-full px-4 min-h-96 gap-y-1">
          <Label className="font-bold">{content.ProductLevel}</Label>
          <Label className="">{`${values.product_level ?? "-"} мм`}</Label>
          <Separator />
          <Label className="font-bold">{content.SedimentLevel}</Label>
          <Label className="mb-0.5">{`${values.sediment_level ?? "-"} мм`}</Label>
          <Separator />
          <Label className="font-bold">{content.VaporTemperature}</Label>
          <Label className="mb-0.5">{`${values.free_temperature ?? "-"} C`}</Label>
          <Separator />
          <Label className="font-bold">{content.ProductTemperature}</Label>
          <Label className="mb-0.5">{`${values.product_temperature ?? "-"} C`}</Label>
          <Separator />
          <Label className="font-bold">{content.Pressure}</Label>
          <Label className="mb-0.5">{`${values.pressure ?? "-"} bar`}</Label>
          <Separator />
          <Label className="font-bold">{content.TotalObservedVolume}</Label>
          <Label className="mb-0.5">{`${values.total_observed_volume ?? "-"} м³`}</Label>
          <Separator />
          <Label className="font-bold">{content.GrossObservedVolume}</Label>
          <Label className="mb-0.5">{`${values.gross_observed_volume ?? "-"} м³`}</Label>
          <Separator />
          <Label className="font-bold">{content.FreeVolume}</Label>
          <Label className="mb-0.5">{`${values.vapor_gross_observed_volume ?? "-"} м³`}</Label>
          <Separator />
          <Label className="font-bold">{content.SedimentVolume}</Label>
          <Label className="mb-0.5">{`${values.sediment_volume ?? "-"} м³`}</Label>
        </div>
      </div>
      <div className="min-h-64 sm:min-h-96 w-full h-full max-w-28">
        <TankComponent
          values={values}
          temperatureHangerVisible={true}
          visibility={true}
        />
      </div>
    </div>
  );
}

export default function TankDrawer({
  values,
  children,
}: PropsWithChildren<TankDrawerProps>) {
  const [open, setOpen] = useState(false);
  const isDesktop = !useIsMobile();
  const content = useIntlayer("tank-drawer");

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          onClick={() => setOpen(true)}
          className="flex justify-end h-full w-full"
        >
          {children}
        </DialogTrigger>
        <DialogContent className="sm:max-w-[800px]" aria-describedby={undefined}>
          <DialogHeader className="">
            <DialogTitle>
              {content.TankTitle} {values?.label}
            </DialogTitle>
          </DialogHeader>
          <TankDrawerElements values={values} />
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        onClick={() => setOpen(true)}
        className="flex items-center justify-center h-full w-full"
      >
        {children}
      </DrawerTrigger>
      <DrawerContent aria-describedby={undefined}>
        <DrawerHeader className="px-2 py-0 text-left">
          <DrawerTitle>
            {content.TankTitle} {values?.label}
          </DrawerTitle>
        </DrawerHeader>
        <div className="px-4 w-full h-full">
          <TankDrawerElements values={values} />
        </div>
        <DrawerFooter className="pt-2">
          <DrawerClose asChild>
            <Button variant="outline">{content.Cancel}</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
