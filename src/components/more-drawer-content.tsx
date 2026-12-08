import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import EditableTable from "@/components/editable-table";
import { ModeToggle } from "@/components/mode-toggle";
import ReportsSelection from "@/components/report-selection";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { TankViewModeSelector } from "@/components/tank-view-mode-selector";
import { Label } from "@/components/ui/label";
import { useIntlayer } from "react-intlayer";
import GasMixtureMolarMassCalculator from "@/components/molar-mass-caluclator";

import { Cylinder, Book, Calculator, Ellipsis } from "lucide-react";

/**
 * Content of the "More" dialog / drawer. Loaded lazily by more-drawer.tsx,
 * so these sections (and zod, the date pickers, report code…) stay out of
 * the initial bundle of every page.
 */
export default function TankDrawerElements({ values }: { values?: any }) {
  const translation = useIntlayer("more-drawer");

  return (
    <div className="flex-col w-full h-full overflow-auto">
      <Accordion type="multiple" className="w-full" defaultValue={["density"]}>
        <AccordionItem value="density">
          <AccordionTrigger className="text-md">
            <div className="flex flex-row gap-4 px-2">
              <Cylinder />
              {translation.DensitySettingHeader}
            </div>
          </AccordionTrigger>
          <AccordionContent className="flex flex-col gap-4 text-balance">
            <EditableTable />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="report">
          <AccordionTrigger className="text-md">
            <div className="flex flex-row gap-4 px-2">
              <Book />
              {translation.ReportHeader}
            </div>
          </AccordionTrigger>
          <AccordionContent className="flex flex-col gap-4 text-balance">
            <ReportsSelection />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="molar">
          <AccordionTrigger className="text-md ">
            <div className="flex flex-row gap-4 px-2">
              <Calculator />
              {translation.MolarMassHeader}
            </div>
          </AccordionTrigger>

          <AccordionContent className="flex flex-col gap-4 text-balance">
            <GasMixtureMolarMassCalculator />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="other">
          <AccordionTrigger className="text-md">
            <div className="flex flex-row gap-4 px-2">
              <Ellipsis />
              {translation.AdvancedSettingHeader}
            </div>
          </AccordionTrigger>
          <AccordionContent className="flex flex-col gap-4 text-balance">
            <ModeToggle />
            <Label>{translation.TankViewLabel}</Label>
            <TankViewModeSelector />
            <Label>{translation.ChooseLanguageLabel}</Label>
            <LocaleSwitcher />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
