"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ExternalLink,
  LayoutGrid,
  Maximize2,
  RefreshCw,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { DetectionOverlay } from "@/features/detection/components/detection-overlay";
import { DirectVideoPlayer } from "@/features/video/components/direct-video-player";
import { StreamStatusSignal } from "@/features/video/components/stream-status-signal";
import { CameraPreview } from "@/features/monitoring/camera-preview";
import { cameraPreviewUrl } from "@/features/monitoring/preview";
import type { CameraSite, StreamHealth } from "@/domain/cameras/types";

const AI_FEATURE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_CCTV_AI === "true";

export function CameraViewer({
  onAddToMonitor,
  monitorIds = [],
  site,
  initialChannelId,
  open,
  onOpenChange,
}: {
  onAddToMonitor?: (id: string) => void;
  monitorIds?: string[];
  site: CameraSite | null;
  initialChannelId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [activeChannelId, setActiveChannelId] = useState("");
  const [loadState, setLoadState] = useState<
    "loading" | "loaded" | "unavailable"
  >("loading");
  const [health, setHealth] = useState<StreamHealth>("unknown");
  const [reloadKey, setReloadKey] = useState(0);
  const [fallback, setFallback] = useState(false);
  const [fallbackReason, setFallbackReason] = useState("");
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [detectionControlsElement, setDetectionControlsElement] =
    useState<HTMLDivElement | null>(null);
  const active =
    site?.channels.find((channel) => channel.id === activeChannelId) ??
    site?.channels[0];
  const hasStream = Boolean(active?.embedUrl);
  const playback = active?.playback;
  const previewUrl = cameraPreviewUrl(playback?.url ?? active?.embedUrl);

  useEffect(() => {
    if (!open || !site) return;
    setActiveChannelId(
      site.channels.some((channel) => channel.id === initialChannelId)
        ? initialChannelId!
        : (site.channels[0]?.id ?? ""),
    );
  }, [initialChannelId, open, site]);

  useEffect(() => {
    if (!open || !active || !active.embedUrl) {
      setHealth("unknown");
      setLoadState("unavailable");
      return;
    }
    setLoadState("loading");
    setHealth("unknown");
    setFallback(false);
    setFallbackReason("");
    setVideo(null);
    const controller = new AbortController();
    fetch(`/api/stream-health?channelId=${encodeURIComponent(active.id)}`, {
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((body: { status: StreamHealth }) => {
        setHealth(body.status);
      })
      .catch(() => undefined);
    return () => {
      controller.abort();
    };
  }, [open, active, reloadKey]);

  const handleVideo = useCallback((element: HTMLVideoElement | null) => {
    setVideo(element);
    if (element) setLoadState("loaded");
  }, []);
  useEffect(() => {
    if (!video) return;
    const waiting = () => setLoadState("loading");
    const playing = () => setLoadState("loaded");
    video.addEventListener("waiting", waiting);
    video.addEventListener("pause", waiting);
    video.addEventListener("playing", playing);
    return () => {
      video.removeEventListener("waiting", waiting);
      video.removeEventListener("pause", waiting);
      video.removeEventListener("playing", playing);
    };
  }, [video]);
  const handleFallback = useCallback((message: string) => {
    setFallbackReason(message);
    setFallback(true);
    setLoadState("loaded");
  }, []);
  if (!site || !active) return null;
  const retry = () => {
    if (!hasStream) return;
    setReloadKey((value) => value + 1);
  };
  const fullscreen = () =>
    document
      .getElementById("camera-frame")
      ?.requestFullscreen()
      .catch(() => undefined);
  const showDirect =
    hasStream &&
    playback?.kind === "hls" &&
    !fallback &&
    loadState !== "unavailable";
  const showIframe =
    hasStream && (!showDirect || fallback) && loadState !== "unavailable";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[#17201f]/70 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed inset-0 z-50 h-dvh max-h-dvh overflow-auto border border-[#52615d] bg-[#22302e] p-5 shadow-2xl outline-none md:right-0 md:left-auto md:w-[min(720px,58vw)] md:rounded-l-[24px] md:border-y-0 md:border-r-0">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-jakarta-orange">Pratinjau publik</p>
              <Dialog.Title className="mt-1 text-lg font-bold tracking-tight text-white">
                {site.name}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-slate-400">
                {site.agency} · {site.district ?? "DKI Jakarta"}
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="grid h-11 w-11 place-items-center rounded-xl text-slate-300 hover:bg-slate-800"
              aria-label="Tutup"
            >
              <X size={20} />
            </Dialog.Close>
          </div>
          <Tabs.Root
            value={active.id}
            onValueChange={(value) => {
              setActiveChannelId(value);
              setFallback(false);
              setVideo(null);
            }}
          >
            <Tabs.List
              className="mb-3 flex flex-wrap gap-2 border-b border-white/10 pb-3"
              aria-label="Pilih kamera"
            >
              {site.channels.map((channel) => (
                <Tabs.Trigger
                  key={channel.id}
                  value={channel.id}
                  className="min-h-11 rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-300 data-[state=active]:border-jakarta-orange data-[state=active]:bg-jakarta-orange/15 data-[state=active]:text-jakarta-orange"
                >
                  {channel.label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
            <div
              id="camera-frame"
              className="relative aspect-video overflow-hidden rounded-xl bg-black"
            >
              {loadState === "loading" && !video && previewUrl && (
                <div className="pointer-events-none absolute inset-0">
                  <CameraPreview
                    url={previewUrl}
                    title={`${site.name} ${active.label}`}
                  />
                </div>
              )}
              {showDirect && playback && (
                <DirectVideoPlayer
                  key={`${active.id}-${reloadKey}`}
                  playback={playback}
                  title={`${site.name} ${active.label}`}
                  reloadKey={reloadKey}
                  onVideoChange={handleVideo}
                  onFallback={handleFallback}
                  poster={previewUrl}
                />
              )}
              {showIframe && (
                <iframe
                  key={`${active.id}-${reloadKey}-fallback`}
                  src={active.embedUrl ?? undefined}
                  title={`${site.name} ${active.label}`}
                  className="h-full w-full border-0"
                  allowFullScreen
                  referrerPolicy="no-referrer"
                  onLoad={() => setLoadState("loaded")}
                />
              )}
              {showDirect && AI_FEATURE_ENABLED && (
                <DetectionOverlay
                  video={video}
                  eligible={Boolean(playback?.aiEligible)}
                  generationKey={`${active.id}-${reloadKey}`}
                  controlsTarget={detectionControlsElement}
                />
              )}
              {loadState === "loading" && !showDirect && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/35 text-sm text-slate-200">
                  Menghubungkan ke siaran…
                </div>
              )}
              {loadState === "unavailable" && (
                <div className="absolute inset-0 grid place-items-center bg-slate-950 p-6 text-center">
                  <div>
                    <p className="font-medium text-white">
                      {hasStream
                        ? "Siaran sedang tidak tersedia"
                        : "Stream direct belum tersedia"}
                    </p>
                    <p className="mt-2 text-sm text-slate-400">
                      {hasStream
                        ? "Coba lagi atau buka halaman sumber secara langsung."
                        : "Lokasi tersedia di peta; buka katalog sumber untuk informasi kamera."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Tabs.Root>
          {showDirect && AI_FEATURE_ENABLED && (
            <div ref={setDetectionControlsElement} className="mt-3" />
          )}
          <p
            className="mt-3 text-xs text-slate-500"
            title={`Pemeriksaan sumber: ${health}`}
          >
            <StreamStatusSignal
              state={
                loadState === "loaded" && showDirect
                  ? "live"
                  : loadState === "unavailable"
                    ? "offline"
                    : "connecting"
              }
              label={
                loadState === "loaded" && showDirect
                  ? "Siaran aktif"
                  : showIframe
                    ? "Pemutar sumber terbuka · status belum terverifikasi"
                    : loadState === "unavailable"
                      ? "Siaran tidak tersedia"
                      : "Menghubungkan ke siaran"
              }
            />
            {fallbackReason && <span className="ml-2">{fallbackReason}</span>}
          </p>
          {showDirect && AI_FEATURE_ENABLED && (
            <p className="mt-1 text-xs text-slate-500">
              Analitik diproses langsung di perangkat Anda dan hanya aktif saat
              kamera ini sedang dibuka.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {onAddToMonitor && (
              <button
                disabled={
                  !hasStream ||
                  monitorIds.includes(active.id) ||
                  monitorIds.length >= 12
                }
                onClick={() => onAddToMonitor(active.id)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-jakarta-orange px-3 text-sm font-semibold text-slate-950 disabled:opacity-50"
              >
                <LayoutGrid size={16} aria-hidden="true" />
                {monitorIds.includes(active.id)
                  ? "Sudah ditambahkan ke monitor"
                  : `Tambah ${active.label} ke monitor`}
              </button>
            )}
            {hasStream && (
              <>
                <button
                  onClick={retry}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  <RefreshCw size={16} /> Coba lagi
                </button>
                <button
                  onClick={fullscreen}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  <Maximize2 size={16} /> Layar penuh
                </button>
              </>
            )}
            <a
              href={active.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-100"
            >
              <ExternalLink size={16} />{" "}
              {hasStream ? "Buka tautan sumber" : "Buka katalog sumber"}
            </a>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
