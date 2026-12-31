"use client";

import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crosshair,
  LayoutGrid,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Video,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { distanceInKm } from "@/domain/cameras/camera";
import type { CameraDataset, CameraSite } from "@/domain/cameras/types";
import { CameraViewer } from "@/features/cameras/components/camera-viewer";
import {
  useCameraFilters,
  type StatusFilter,
} from "@/features/cameras/hooks/use-camera-filters";
import { useGeolocation } from "@/features/cameras/hooks/use-geolocation";
import { useStreamHealth } from "@/features/cameras/hooks/use-stream-health";
import { useWorkspace } from "@/features/monitoring/use-workspace";
import { MAX_SELECTION } from "@/features/monitoring/workspace";
const MonitorWorkspace = dynamic(
  () =>
    import("@/features/monitoring/monitor-workspace").then(
      (m) => m.MonitorWorkspace,
    ),
  { ssr: false },
);

const CameraMap = dynamic(
  () =>
    import("@/features/cameras/components/camera-map").then(
      (module) => module.CameraMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="absolute inset-0 z-10 grid place-items-center bg-slate-950 text-sm text-slate-300"
        role="status"
      >
        Memuat peta…
      </div>
    ),
  },
);

export default function CameraExplorer({
  dataset,
}: {
  dataset: CameraDataset;
}) {
  const [selected, setSelected] = useState<CameraSite | null>(null);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(
    null,
  );
  const [viewerOpen, setViewerOpen] = useState(false);
  const [monitorOpen, setMonitorOpen] = useState(false);
  const monitor = useWorkspace();
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleGroups, setVisibleGroups] = useState(16);
  const streamHealth = useStreamHealth(dataset.sites);
  const { userLocation, locationError, locate } = useGeolocation();
  const {
    query,
    setQuery,
    availableLocations,
    statusCounts,
    statusFilter,
    setStatusFilter,
    locationFilter,
    setLocationFilter,
    ordered,
    groups,
    resetFilters,
  } = useCameraFilters(dataset.sites, streamHealth, userLocation);
  const totalChannels = useMemo(
    () =>
      dataset.sites.reduce((total, site) => total + site.channels.length, 0),
    [dataset.sites],
  );
  const visibleChannels = useMemo(
    () => ordered.reduce((total, site) => total + site.channels.length, 0),
    [ordered],
  );
  const choose = (site: CameraSite, channelId: string | null = null) => {
    setSelected(site);
    setSelectedChannelId(channelId);
  };
  return (
    <main className="relative h-dvh min-h-dvh overflow-hidden bg-[#e7e2d8]">
      <CameraMap
        onAddToMonitor={monitor.add}
        monitorIds={monitor.workspace.channelIds}
        sites={ordered}
        selected={selected}
        selectedChannelId={selectedChannelId}
        onSelect={choose}
        onPreview={(site, channelId) => {
          choose(site, channelId);
          setViewerOpen(true);
        }}
        userLocation={userLocation}
        streamHealth={streamHealth}
      />
      <aside
        className={`map-dock absolute inset-x-2 top-2 z-20 max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-[20px] border border-[#d8d1c5] bg-[#fbfaf7]/95 p-2.5 ${monitor.workspace.channelIds.length ? "pb-28" : ""} md:inset-y-5 md:left-5 md:right-auto md:w-[356px] md:max-h-none md:rounded-[22px] md:p-3.5`}
      >
        <div className="mb-2.5 flex items-center gap-2.5 md:mb-3 md:gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-950 text-jakarta-orange shadow-sm md:h-10 md:w-10 md:rounded-[14px]">
            <Video size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-700">Layanan publik</p>
            <h1 className="mt-0.5 text-sm font-bold tracking-tight text-slate-950 md:text-[15px]">Peta CCTV Jakarta</h1>
            <p className="hidden text-xs text-slate-600 md:block">
              {dataset.sites.length} lokasi · {totalChannels} titik CCTV ·
              diperbarui{" "}
              {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
                new Date(dataset.generatedAt),
              )}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={mobilePanelOpen}
            aria-controls="mobile-map-controls"
            onClick={() => setMobilePanelOpen((value) => !value)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
            aria-label={mobilePanelOpen ? "Minimalkan kontrol peta" : "Tampilkan kontrol peta"}
          >
            {mobilePanelOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
        <div className="mb-3 hidden grid-cols-3 gap-2 md:grid" aria-label="Ringkasan kamera">
          <div className="rounded-xl bg-[#f1ede5] px-2.5 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Lokasi</p>
            <p className="mt-0.5 text-lg font-bold leading-none text-slate-950">{dataset.sites.length}</p>
          </div>
          <div className="rounded-xl bg-[#f1ede5] px-2.5 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Kamera</p>
            <p className="mt-0.5 text-lg font-bold leading-none text-slate-950">{totalChannels}</p>
          </div>
          <div className="rounded-xl bg-[#f1ede5] px-2.5 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Aktif</p>
            <p className="mt-0.5 text-lg font-bold leading-none text-emerald-700">{statusCounts.active}</p>
          </div>
        </div>
        <div className="mb-3">
          <label className="relative block">
            <span className="sr-only">Cari jalan, wilayah, atau ID CCTV</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari jalan, wilayah, atau ID CCTV"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-950 shadow-sm outline-none placeholder:text-slate-400 focus:border-sky-500 md:min-h-12"
            />
            {query && (
              <button onClick={() => setQuery("")} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-slate-500" aria-label="Hapus pencarian">
                <X size={15} />
              </button>
            )}
          </label>
        </div>
        <div id="mobile-map-controls" className={mobilePanelOpen ? "block" : "hidden md:block"}>
        <button
          onClick={() => {
            setViewerOpen(false);
            setMonitorOpen(true);
          }}
          className="mb-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          <LayoutGrid size={17} aria-hidden="true" /> Buka monitor (
          {monitor.workspace.channelIds.length})
        </button>
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="camera-filters"
          onClick={() => setFiltersOpen((value) => !value)}
          className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 md:hidden"
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          {filtersOpen
            ? "Sembunyikan filter & daftar"
            : `Tampilkan filter & daftar · ${ordered.length} lokasi / ${visibleChannels} CCTV`}
        </button>
        <div
          id="camera-filters"
          className={`${filtersOpen ? "block" : "hidden"} max-h-[55dvh] overflow-y-auto md:block md:max-h-none md:overflow-visible`}
        >
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Status kamera
              </span>
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-sky-500"
              >
                <option value="all">Semua kamera</option>
                <option value="active">Aktif ({statusCounts.active})</option>
                <option value="inactive">
                  Tidak aktif ({statusCounts.inactive})
                </option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Lokasi
              </span>
              <select
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
                className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-sky-500"
              >
                <option value="all">Semua lokasi</option>
                {availableLocations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {statusCounts.checking > 0 && (
            <p className="mt-2 text-[11px] text-amber-700" role="status">
              Memeriksa {statusCounts.checking} kamera live…
            </p>
          )}
          <button
            onClick={locate}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-jakarta-orange px-3 py-2 text-sm font-semibold text-slate-950 hover:brightness-105"
          >
            <Crosshair size={16} /> Cari di sekitar saya
          </button>
          {locationError && (
            <p className="mt-2 text-xs text-amber-700" role="alert">
              {locationError}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-slate-600">
              {ordered.length} lokasi · {visibleChannels} titik CCTV ·{" "}
              {groups.length} ruas/area
            </p>
            {(query || statusFilter !== "all" ||
              locationFilter !== "all") && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800"
              >
                <RotateCcw size={13} aria-hidden="true" /> Reset filter
              </button>
            )}
          </div>
          <div className="mt-2 divide-y divide-slate-200">
            {groups.slice(0, visibleGroups).map((group) => (
              <div key={group.key} className="py-1">
                <button
                  aria-expanded={expandedGroup === group.key}
                  onClick={() => {
                    setExpandedGroup((value) =>
                      value === group.key ? null : group.key,
                    );
                    choose(group.sites[0]);
                  }}
                  className="group flex min-h-12 w-full items-start gap-2 rounded-xl px-2 py-2.5 text-left hover:bg-[#f1ede5]"
                >
                  <MapPin size={15} className="mt-0.5 shrink-0 text-sky-700" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {group.label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {group.sites.length} lokasi ·{" "}
                      {group.sites.reduce(
                        (total, site) => total + site.channels.length,
                        0,
                      )}{" "}
                      CCTV
                      {userLocation
                        ? ` · ${distanceInKm(userLocation, group.sites[0].coordinates).toFixed(1)} km`
                        : ""}
                    </span>
                  </span>
                  <ChevronRight size={16} className="mt-1 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
                {expandedGroup === group.key && (
                  <div className="ml-6 border-l border-slate-200 pl-2">
                    {group.sites.map((site) => (
                      <div key={site.id}>
                        <button
                          key={site.id}
                          onClick={() => {
                            choose(site);
                            setViewerOpen(true);
                          }}
                          className="block min-h-11 w-full rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-[#f1ede5] hover:text-slate-950"
                        >
                          {site.name}
                          <span className="block text-xs font-medium text-sky-700">
                            Buka kamera
                          </span>
                        </button>
                        <div className="mb-2 flex flex-wrap gap-1">
                          {site.channels.map((channel) => (
                            <button
                              key={channel.id}
                              disabled={
                                monitor.workspace.channelIds.includes(
                                  channel.id,
                                ) ||
                                monitor.workspace.channelIds.length >=
                                  MAX_SELECTION ||
                                !channel.embedUrl
                              }
                              onClick={() => monitor.add(channel.id)}
                              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-sky-700 shadow-sm disabled:opacity-50"
                            >
                              {!monitor.workspace.channelIds.includes(
                                channel.id,
                              ) && <Plus size={14} aria-hidden="true" />}
                              {channel.label} ·{" "}
                              {monitor.workspace.channelIds.includes(channel.id)
                                ? "Ditambahkan"
                                : "+ Monitor"}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {!ordered.length && (
              <p className="px-1 py-5 text-center text-sm text-slate-500">
                Tidak ada CCTV yang cocok.
              </p>
            )}
          </div>
          {groups.length > visibleGroups && (
            <button
              type="button"
              onClick={() => setVisibleGroups((count) => count + 16)}
              className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white text-sm font-medium text-sky-700"
            >
              Tampilkan lainnya ({groups.length - visibleGroups} lokasi)
            </button>
          )}
        </div>
        </div>
      </aside>
      <CameraViewer
        onAddToMonitor={monitor.add}
        monitorIds={monitor.workspace.channelIds}
        site={selected}
        initialChannelId={selectedChannelId}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
      />
      {monitor.workspace.channelIds.length > 0 && !monitorOpen && (
        <div
          className="bottom-rail absolute inset-x-3 bottom-4 z-20 rounded-[20px] border border-white/10 bg-[#17201f]/97 p-3.5 text-white md:bottom-5 md:left-[390px] md:right-5"
          aria-label="Pilihan monitor"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="shrink-0 md:w-[154px]">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-jakarta-orange">Susunan monitor</p>
              <p className="mt-0.5 text-sm font-semibold text-white">{monitor.workspace.channelIds.length} kamera dipilih</p>
            </div>
            <div className="bottom-rail-list flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5">
            {monitor.workspace.channelIds.map((id, index) => {
              const site = dataset.sites.find((site) =>
                site.channels.some((channel) => channel.id === id),
              );
              return (
                <button
                  key={id}
                  onClick={() =>
                    monitor.setWorkspace({
                      ...monitor.workspace,
                      channelIds: monitor.workspace.channelIds.filter(
                        (value) => value !== id,
                      ),
                    })
                  }
                  className="min-h-11 shrink-0 rounded-xl border border-white/10 bg-white/10 px-3 text-xs font-medium text-slate-100 hover:bg-white/15"
                  aria-label={`Hapus ${site?.name ?? id} dari monitor`}
                >
                  {index + 1}. {site?.roadName ?? id} ·{" "}
                  {id.split("-").slice(-1)[0]} ×
                </button>
              );
            })}
            </div>
            <span className="hidden shrink-0 text-[11px] text-slate-400 xl:block">Ketuk chip untuk menghapus</span>
          <button
            onClick={() => {
              setViewerOpen(false);
              setMonitorOpen(true);
            }}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-jakarta-orange px-4 text-sm font-semibold text-slate-950 shadow-sm hover:brightness-105"
          >
            <LayoutGrid size={17} aria-hidden="true" /> Buka monitor (
            {monitor.workspace.channelIds.length})
          </button>
          </div>
        </div>
      )}
      {monitorOpen && (
        <MonitorWorkspace
          library={monitor}
          streamHealth={streamHealth}
          sites={dataset.sites}
          workspace={monitor.workspace}
          onChange={monitor.setWorkspace}
          onClose={() => setMonitorOpen(false)}
          onSave={() => monitor.save()}
          notice={monitor.notice}
        />
      )}
    </main>
  );
}


