"use client";

import { lazy, Suspense, useState, type PropsWithChildren } from "react";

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
import { useIntlayer } from "react-intlayer";
import { LoaderCircle } from "lucide-react";

const loadContent = () => import("@/components/more-drawer-content");
const MoreDrawerContent = lazy(loadContent);

/** Start fetching the content chunk as soon as the user aims at the trigger. */
const prefetchContent = () => {
  void loadContent();
};

function ContentFallback() {
  return (
    <div className="flex w-full h-full min-h-40 items-center justify-center">
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}

function LazyContent() {
  return (
    <Suspense fallback={<ContentFallback />}>
      <MoreDrawerContent />
    </Suspense>
  );
}

interface TankDrawerProps {
  values?: any;
}

export default function MoreDrawer({
  values,
  children,
}: PropsWithChildren<TankDrawerProps>) {
  const [open, setOpen] = useState(false);
  const isDesktop = !useIsMobile();
  const { dockMoreLabel } = useIntlayer("navigation-dock");
  const { CloseButton } = useIntlayer("common");

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          onClick={() => setOpen(true)}
          onPointerEnter={prefetchContent}
          onFocus={prefetchContent}
          className="flex items-center justify-center h-full w-full"
        >
          {children}
        </DialogTrigger>
        <DialogContent
          className="sm:max-w-200 sm:h-2/3"
          aria-describedby={undefined}
        >
          <DialogHeader className="p-0 m-0 hidden">
            <DialogTitle className="sr-only">{dockMoreLabel}</DialogTitle>
          </DialogHeader>
          <LazyContent />
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        onClick={() => setOpen(true)}
        onPointerDown={prefetchContent}
        onFocus={prefetchContent}
        className="flex items-center justify-center h-full w-full"
      >
        {children}
      </DrawerTrigger>
      <DrawerContent className="px-2" aria-describedby={undefined}>
        <DrawerHeader className="p-0 m-0">
          <DrawerTitle className="sr-only">{dockMoreLabel}</DrawerTitle>
        </DrawerHeader>
        <LazyContent />
        <DrawerFooter className="pt-2">
          <DrawerClose asChild>
            <Button variant="outline">{CloseButton}</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
