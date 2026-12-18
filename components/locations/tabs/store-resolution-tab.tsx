import React, { useState, useMemo } from "react"
import {
  Store,
  Compass,
  RotateCw,
  Search,
  CheckCircle2,
  MapPinOff,
  MapPin,
  Layers,
  Plus,
  Pencil,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { IdCopyBadge, CoordinatesBadge } from "../"
import { filterAreas } from "../location.utils"
import { cn } from "@/lib/utils"
import type {
  Area,
  City,
  Pincode,
  ServiceArea,
  ResolveStoreResult,
} from "@/types/location"

interface StoreResolutionTabProps {
  areas: Area[]
  cityMap: Map<string, City>
  pincodeMap: Map<string, Pincode>
  selectedAreaId: string
  onSelectedAreaIdChange: (areaId: string) => void
  manualInput: string
  onManualInputChange: (val: string) => void
  resolutionResult: ResolveStoreResult | null
  resolvedAreaContext: Area | null
  isLoading: boolean
  onResolve: (targetId?: string) => Promise<void>
  onReset: () => void
  onAddZone: (area: Area) => void
  onEditZone: (sa: ServiceArea) => void
}

export function StoreResolutionTab({
  areas,
  cityMap,
  pincodeMap,
  selectedAreaId,
  onSelectedAreaIdChange,
  manualInput,
  onManualInputChange,
  resolutionResult,
  resolvedAreaContext,
  isLoading,
  onResolve,
  onReset,
  onAddZone,
  onEditZone,
}: StoreResolutionTabProps) {
  const [areaSearchFilter, setAreaSearchFilter] = useState("")

  const filteredResolutionAreas = useMemo(() => {
    return filterAreas(areas, areaSearchFilter, cityMap, pincodeMap)
  }, [areas, areaSearchFilter, cityMap, pincodeMap])

  return (
    <div className="mt-0 space-y-6">
      {/* Header / Intro Card */}
      <Card className="overflow-hidden rounded-xl border bg-[var(--surface)] shadow-xs">
        <CardHeader className="border-b border-[var(--border)] bg-transparent p-5 pb-3">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-primary)] shadow-2xs">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  Fulfillment & Store Serviceability Resolver
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-700 dark:text-[var(--text-secondary)]">
                  Live resolution and routing verification for delivery
                  territories (
                  <code className="rounded border border-[var(--border)] bg-[var(--surface-secondary)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-200">
                    customer_address.area_id &rarr; area &rarr; service_areas
                    &rarr; stores
                  </code>
                  ).
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs sm:self-auto dark:text-slate-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-500" />
              </span>
              Live Resolution Engine
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5">
          <div className="grid grid-cols-1 items-end gap-3.5 md:grid-cols-12">
            {/* Searchable Area Select */}
            <div className="space-y-1.5 md:col-span-5">
              <label className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                <span>Select Target Area</span>
                <span className="text-[11px] font-medium text-slate-600 dark:text-[var(--text-muted)]">
                  {areas.length} registered
                </span>
              </label>
              <Select
                value={selectedAreaId}
                onValueChange={(val) => {
                  onSelectedAreaIdChange(val)
                  onManualInputChange("")
                }}
              >
                <SelectTrigger
                  size="default"
                  aria-label="Select area to resolve"
                  className="font-medium text-slate-900 dark:text-[var(--text-primary)]"
                >
                  <SelectValue placeholder="Search or select an area..." />
                </SelectTrigger>
                <SelectContent className="max-h-80 w-[340px] overflow-hidden p-0 shadow-2xl sm:w-[460px]">
                  {/* Search Input inside Dropdown */}
                  <div className="sticky top-0 z-20 space-y-1.5 border-b border-[var(--border)] bg-[var(--surface)] p-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-[var(--text-muted)]" />
                      <input
                        type="text"
                        placeholder="Type area name, city, pincode, or slug..."
                        value={areaSearchFilter}
                        onChange={(e) => setAreaSearchFilter(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] py-2 pr-8 pl-9 text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:ring-1.5 focus:ring-[var(--primary)] focus:outline-none dark:text-[var(--text-primary)] dark:placeholder:text-[var(--text-muted)]"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      />
                      {areaSearchFilter && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setAreaSearchFilter("")
                          }}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 px-1 text-[10px] font-semibold text-slate-600 hover:text-slate-900 dark:text-[var(--text-muted)] dark:hover:text-[var(--text-primary)]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between px-1 text-[10px] text-slate-600 dark:text-[var(--text-muted)]">
                      <span>
                        Showing {filteredResolutionAreas.length} of{" "}
                        {areas.length} areas
                      </span>
                      {areaSearchFilter && (
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Filtered
                        </span>
                      )}
                    </div>
                  </div>

                  {/* List Options */}
                  <div className="max-h-56 space-y-1 overflow-y-auto p-1.5">
                    {filteredResolutionAreas.length > 0 ? (
                      filteredResolutionAreas.map((a) => {
                        const c = cityMap.get(a.city_id)
                        const p = pincodeMap.get(a.pincode_id)
                        return (
                          <SelectItem
                            key={a.id}
                            value={a.id}
                            className="cursor-pointer rounded-lg px-3.5 py-3 transition-colors hover:bg-[var(--surface-secondary)]"
                          >
                            <div className="flex w-full flex-col justify-between gap-1 text-left sm:flex-row sm:items-center">
                              <div className="flex flex-col">
                                <span className="text-xs leading-tight font-bold text-slate-900 sm:text-sm dark:text-[var(--text-primary)]">
                                  {a.name}
                                </span>
                                <span className="font-mono text-[10px] font-medium text-slate-600 dark:text-[var(--text-muted)]">
                                  /{a.slug}
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5 self-start text-[11px] text-slate-700 sm:self-auto dark:text-[var(--text-muted)]">
                                {c && (
                                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-secondary)] px-2 py-0.5 text-[10px] font-semibold text-slate-800 dark:text-[var(--text-secondary)]">
                                    {c.name}
                                  </span>
                                )}
                                {p && (
                                  <span className="rounded border border-[var(--border)] bg-[var(--surface-secondary)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-900 dark:text-[var(--text-primary)]">
                                    {p.code}
                                  </span>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        )
                      })
                    ) : (
                      <div className="space-y-1 p-6 text-center text-xs text-slate-600 dark:text-[var(--text-muted)]">
                        <p className="font-semibold text-slate-800 dark:text-[var(--text-secondary)]">
                          No areas found
                        </p>
                        <p className="text-[11px]">
                          No registered areas match &ldquo;{areaSearchFilter}
                          &rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                </SelectContent>
              </Select>
            </div>

            {/* Manual Area UUID Input */}
            <div className="space-y-1.5 md:col-span-4">
              <label className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                Or Direct Area UUID / Slug
              </label>
              <Input
                placeholder="Paste Area UUID..."
                value={manualInput}
                onChange={(e) => {
                  onManualInputChange(e.target.value)
                  onSelectedAreaIdChange("")
                }}
                className="h-11 text-xs font-medium text-slate-900 placeholder:text-slate-500 dark:text-[var(--text-primary)] dark:placeholder:text-[var(--text-muted)]"
              />
            </div>

            {/* Resolve Action Button with Rich Interactive Animation */}
            <div className="flex items-center gap-2 md:col-span-3">
              <Button
                onClick={() => onResolve()}
                disabled={isLoading || (!selectedAreaId && !manualInput.trim())}
                isLoading={isLoading}
                className="group relative h-11 w-full cursor-pointer overflow-hidden rounded-xl border-0 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 bg-[length:200%_auto] text-xs font-bold tracking-wide text-white shadow-md shadow-emerald-700/20 transition-all duration-300 hover:bg-[position:right_center] hover:shadow-lg hover:shadow-emerald-600/35 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {/* Shiny sweep animation on hover */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
                
                {!isLoading && (
                  <Compass className="mr-2 h-4 w-4 shrink-0 transition-transform duration-500 ease-out group-hover:rotate-180 group-hover:scale-110" />
                )}
                <span>Resolve Store</span>
              </Button>
              {(resolutionResult || selectedAreaId || manualInput) && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={onReset}
                  className="group h-11 w-11 shrink-0 cursor-pointer rounded-xl border-[var(--border)] bg-[var(--surface)] shadow-2xs transition-all duration-200 hover:bg-[var(--surface-secondary)] active:scale-95"
                  title="Reset Resolver"
                >
                  <RotateCw className="h-4 w-4 text-slate-700 transition-transform duration-500 ease-out group-hover:rotate-180 dark:text-[var(--text-secondary)]" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resolution Results Display */}
      {resolutionResult ? (
        <div className="space-y-4">
          {/* Status Indicator Card - Serviceable Territory */}
          {resolutionResult.serviceAreas.length > 0 ? (
            <div className="relative overflow-hidden rounded-2xl border border-emerald-400/80 bg-gradient-to-br from-emerald-50 via-emerald-100/40 to-teal-50/70 p-5 shadow-sm shadow-emerald-500/10 transition-all duration-300 hover:border-emerald-500 hover:shadow-md dark:border-emerald-500/40 dark:bg-gradient-to-br dark:from-emerald-950/70 dark:via-emerald-900/40 dark:to-teal-950/50 dark:shadow-emerald-950/40">
              <div className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-emerald-400/25 blur-2xl dark:bg-emerald-500/15" />

              <div className="relative flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-700/30 ring-4 ring-emerald-200/90 dark:bg-emerald-500/25 dark:text-emerald-400 dark:ring-emerald-500/20 dark:shadow-none">
                    <CheckCircle2 className="h-6 w-6 stroke-[2.2]" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/80 bg-emerald-200/80 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-950 uppercase dark:border-emerald-500/50 dark:bg-emerald-500/25 dark:text-emerald-300">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                        </span>
                        Serviceable Territory
                      </span>
                      <Badge className="bg-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500">
                        {resolutionResult.serviceAreas.length} Active Zone
                        {resolutionResult.serviceAreas.length > 1 ? "s" : ""}
                      </Badge>
                    </div>

                    <h3 className="text-base font-extrabold tracking-tight text-emerald-950 sm:text-lg dark:text-emerald-100">
                      Delivery Serviceable &bull; Active Fulfillment Network
                    </h3>

                    <p className="max-w-2xl text-xs leading-relaxed font-medium text-emerald-950/90 sm:text-sm dark:text-emerald-200/90">
                      This delivery territory is currently active and served by
                      fulfillment zones. Customers with addresses in this area
                      can proceed to checkout and have orders dispatched.
                    </p>
                  </div>
                </div>

                {resolvedAreaContext && (
                  <div className="flex shrink-0 items-center gap-2 self-stretch lg:self-center">
                    <div className="flex w-full flex-col justify-center rounded-xl border border-emerald-400/80 bg-white/95 px-4 py-2.5 shadow-xs backdrop-blur-xs sm:w-auto sm:items-end dark:border-emerald-500/40 dark:bg-zinc-900/90">
                      <span className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase dark:text-emerald-400">
                        Target Territory
                      </span>
                      <span className="text-sm font-extrabold text-emerald-950 dark:text-white">
                        {resolvedAreaContext.name}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-2xl border border-rose-400/80 bg-gradient-to-br from-rose-50 via-rose-100/40 to-amber-50/50 p-5 shadow-sm shadow-rose-500/10 transition-all duration-300 hover:border-rose-500 hover:shadow-md dark:border-rose-900/50 dark:from-rose-950/50 dark:via-rose-900/30 dark:to-slate-950/50">
              <div className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-rose-400/25 blur-2xl dark:bg-rose-500/15" />

              <div className="relative flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md shadow-rose-700/30 ring-4 ring-rose-200/90 dark:bg-rose-500/20 dark:text-rose-400 dark:ring-rose-500/20 dark:shadow-none">
                    <MapPinOff className="h-6 w-6 stroke-[2.2]" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/80 bg-rose-200/80 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-rose-950 uppercase dark:border-rose-500/50 dark:bg-rose-500/25 dark:text-rose-300">
                        Unserviceable Territory
                      </span>
                      <span className="rounded-full border border-rose-300 bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-rose-950 shadow-2xs dark:border-slate-800 dark:bg-slate-800/90 dark:text-slate-300">
                        0 Active Zones
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold tracking-tight text-rose-950 sm:text-lg dark:text-rose-100">
                      Delivery Unavailable &bull; No Active Fulfillment Zones
                    </h3>

                    <p className="max-w-2xl text-xs leading-relaxed font-medium text-rose-950/90 sm:text-sm dark:text-slate-300/90">
                      No active service areas are assigned to this geographic
                      boundary. Customers selecting this area will receive a
                      &ldquo;Delivery not available in your area&rdquo; notice.
                    </p>
                  </div>
                </div>

                {resolvedAreaContext && (
                  <div className="flex shrink-0 flex-col items-stretch gap-3 self-stretch sm:flex-row sm:items-center lg:self-center">
                    <div className="flex flex-col justify-center rounded-xl border border-rose-300/80 bg-white/95 px-4 py-2 shadow-2xs backdrop-blur-xs sm:items-end dark:border-slate-700 dark:bg-slate-800/80">
                      <span className="text-[10px] font-bold tracking-wider text-rose-800 uppercase dark:text-rose-400">
                        Target Territory
                      </span>
                      <span className="text-sm font-extrabold text-rose-950 dark:text-white">
                        {resolvedAreaContext.name}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => onAddZone(resolvedAreaContext)}
                      className="group h-10 cursor-pointer rounded-xl bg-rose-600 px-4 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:bg-rose-700 active:scale-[0.98] dark:bg-rose-600 dark:hover:bg-rose-500"
                    >
                      <Plus className="mr-1.5 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
                      Create Service Area
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Details Grid */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Column: Geographic Context */}
            <Card className="rounded-xl border bg-[var(--surface)] shadow-xs lg:col-span-5">
              <CardHeader className="border-b border-[var(--border)] p-4 pb-2">
                <CardTitle className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-[var(--text-primary)]">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Target Geographic Territory
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5 p-4">
                {resolvedAreaContext ? (
                  <>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        Area Name
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        {resolvedAreaContext.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        Area Slug
                      </span>
                      <code className="rounded border border-[var(--border)] bg-[var(--surface-secondary)] px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-200">
                        /{resolvedAreaContext.slug}
                      </code>
                    </div>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        City
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        {cityMap.get(resolvedAreaContext.city_id)?.name || "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        Pincode
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        {pincodeMap.get(resolvedAreaContext.pincode_id)?.code ||
                          "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        Area Status
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] font-semibold",
                          (resolvedAreaContext.is_active ??
                            resolvedAreaContext.isActive ??
                            true)
                            ? "border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
                            : "border-red-300 bg-red-100 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
                        )}
                      >
                        {(resolvedAreaContext.is_active ??
                        resolvedAreaContext.isActive ??
                        true)
                          ? "Active"
                          : "Inactive"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        Centroid Coordinates
                      </span>
                      <CoordinatesBadge
                        latitude={resolvedAreaContext.latitude}
                        longitude={resolvedAreaContext.longitude}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        Area UUID
                      </span>
                      <IdCopyBadge id={resolvedAreaContext.id} />
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        Resolved Target
                      </span>
                      <IdCopyBadge id={selectedAreaId || manualInput} />
                    </div>
                    <p className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)]">
                      Direct UUID resolution executed against backend database.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Right Column: Active Service Areas */}
            <Card className="rounded-xl border bg-[var(--surface)] shadow-xs lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between border-b border-[var(--border)] p-4 pb-2">
                <CardTitle className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-[var(--text-primary)]">
                  <Layers className="h-3.5 w-3.5 text-rose-600" />
                  Active Service Zones ({resolutionResult.serviceAreas.length})
                </CardTitle>
                {resolvedAreaContext && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onAddZone(resolvedAreaContext)}
                    className="h-7 cursor-pointer text-xs font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Add Zone
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-4">
                {resolutionResult.serviceAreas.length > 0 ? (
                  <div className="space-y-3">
                    {resolutionResult.serviceAreas.map((sa) => (
                      <div
                        key={sa.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/60 p-3.5 transition-all hover:border-emerald-500/40 hover:shadow-2xs sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                              {sa.name}
                            </span>
                            <Badge
                              variant="outline"
                              className="border-emerald-300 bg-emerald-100 text-[10px] font-semibold text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
                            >
                              Active Zone
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-700 dark:text-[var(--text-secondary)]">
                            <span>UUID:</span>
                            <IdCopyBadge id={sa.id} />
                          </div>
                        </div>
                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onEditZone(sa)}
                            className="h-8 cursor-pointer gap-1 text-xs font-semibold text-slate-900 hover:bg-[var(--surface-secondary)] dark:text-[var(--text-primary)]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit Zone
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-2 py-8 text-center">
                    <Layers className="h-10 w-10 text-slate-400 opacity-60 dark:text-[var(--text-muted)]" />
                    <h4 className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      No Service Areas Bound
                    </h4>
                    <p className="max-w-sm text-xs font-medium text-slate-600 dark:text-[var(--text-muted)]">
                      Add a service area linking to this territory so delivery
                      orders can resolve fulfillment centers.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        /* Ready State */
        <Card className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-secondary)]/40 p-8 text-center shadow-none">
          <div className="mx-auto flex max-w-md flex-col items-center justify-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-300/80 bg-emerald-100 text-emerald-800 shadow-2xs dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
              Ready to Resolve Location Serviceability
            </h3>
            <p className="text-xs leading-relaxed font-medium text-slate-700 dark:text-[var(--text-secondary)]">
              Pick an area from the selector above or paste an Area UUID, then
              click{" "}
              <strong className="font-bold text-slate-900 dark:text-[var(--text-primary)]">
                &ldquo;Resolve Store&rdquo;
              </strong>{" "}
              to inspect real-time delivery serviceability and linked
              fulfillment zones.
            </p>
          </div>
        </Card>
      )}
    </div>
  )
}
