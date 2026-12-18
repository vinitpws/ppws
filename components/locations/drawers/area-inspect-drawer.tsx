import React from "react";
import { Navigation, Building2, CheckCircle2, Compass } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IdCopyBadge, CoordinatesBadge } from "../";
import { useAreaQuery, useAreaBySlugQuery } from "@/queries/location/location.queries";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Area, City, Pincode } from "@/types/location";

interface AreaInspectDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  area: Area | null;
  cityMap: Map<string, City>;
  pincodeMap: Map<string, Pincode>;
  onResolveStore: (areaId: string) => void;
}

export function AreaInspectDrawer({
  open,
  onOpenChange,
  area,
  cityMap,
  pincodeMap,
  onResolveStore,
}: AreaInspectDrawerProps) {
  const { data: areaByIdData, isLoading: isAreaByIdLoading } = useAreaQuery(
    area?.id,
    { enabled: Boolean(area?.id) }
  );

  const { data: areaBySlugData, isLoading: isAreaBySlugLoading } =
    useAreaBySlugQuery(area?.slug, {
      enabled: Boolean(area?.slug),
    });

  if (!area) return null;

  const active =
    areaByIdData?.is_active ??
    areaByIdData?.isActive ??
    area.is_active ??
    area.isActive ??
    true;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent size="lg">
        <DrawerHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <DrawerTitle>{area.name} &bull; Area Inspector</DrawerTitle>
              <DrawerDescription>
                Verified lookup via ID and SEO-friendly slug routes.
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <DrawerBody className="space-y-4">
          {/* Endpoint Verifications */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>GET /areas/:id</span>
              </div>
              <div className="mt-1 truncate font-mono text-[10px] text-[var(--text-muted)]">
                {isAreaByIdLoading ? "Fetching..." : areaByIdData?.id || area.id}
              </div>
            </div>

            <div className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>GET /areas/slug/:slug</span>
              </div>
              <div className="mt-1 truncate font-mono text-[10px] text-[var(--text-muted)]">
                {isAreaBySlugLoading
                  ? "Fetching..."
                  : `/${areaBySlugData?.slug || area.slug}`}
              </div>
            </div>
          </div>

          {/* General Info Card */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/30 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Area Name</span>
              <span className="font-bold text-[var(--text-primary)]">
                {areaByIdData?.name || area.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">URL Slug</span>
              <code className="rounded bg-[var(--surface-secondary)] px-1.5 py-0.5 font-mono text-xs text-[var(--primary)]">
                /{areaBySlugData?.slug || area.slug}
              </code>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Area UUID</span>
              <IdCopyBadge id={area.id} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Status</span>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  active
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                    : "border-red-500/30 bg-red-500/10 text-red-600"
                )}
              >
                {active ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>

          {/* Geographic Context */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/30 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 border-b border-[var(--border)] pb-1 font-semibold text-[var(--text-primary)]">
              <Building2 className="h-3.5 w-3.5 text-indigo-500" />
              <span>Geographic Hierarchy</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">City</span>
              <span className="font-medium text-[var(--text-primary)]">
                {cityMap.get(area.city_id)?.name || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Pincode</span>
              <span className="font-mono font-medium text-[var(--text-primary)]">
                {pincodeMap.get(area.pincode_id)?.code || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">
                Coordinates (Centroid)
              </span>
              <CoordinatesBadge
                latitude={areaByIdData?.latitude || area.latitude}
                longitude={areaByIdData?.longitude || area.longitude}
              />
            </div>
          </div>

          {/* Timestamps */}
          <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--text-muted)]">
            <span>
              Created:{" "}
              {area.created_at ? formatDate(area.created_at, "short") : "—"}
            </span>
            <span>
              Updated:{" "}
              {area.updated_at ? formatDate(area.updated_at, "short") : "—"}
            </span>
          </div>
        </DrawerBody>

        <DrawerFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="cursor-pointer text-xs"
          >
            Close
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              const id = area.id;
              onOpenChange(false);
              onResolveStore(id);
            }}
            className="cursor-pointer bg-cyan-600 text-xs font-semibold text-white hover:bg-cyan-700"
          >
            <Compass className="mr-1.5 h-3.5 w-3.5" />
            Resolve Store Serviceability
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
