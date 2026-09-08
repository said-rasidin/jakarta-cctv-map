"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Focus,
  Grip,
  Maximize2,
  Minimize2,
  RefreshCw,
  Replace,
  Trash2,
} from "lucide-react";
import type { CameraChannel, CameraSite } from "@/domain/cameras/types";
import {
  DirectVideoPlayer,
  type PlaybackState,
} from "@/features/video/components/direct-video-player";
import type { PlayerController } from "@/features/video/controller";
import { DetectionOverlay } from "@/features/detection/components/detection-overlay";
import { CameraPreview } from "./camera-preview";
import { cameraPreviewUrl } from "./preview";
import {
  StreamStatusSignal,
  type StreamSignalState,
} from "@/features/video/components/stream-status-signal";

export const monitorButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40";
const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Asia/Jakarta",
});
export function MonitorTile({
  id,
  site,
  channel,
  index,
  active,
  arranging,
  compact,
  focused,
  aligned,
  register,
  onFocus,
  onMove,
  onRemove,
  onReplace,
  onDrop,
  onReorderTo,
  onDragTarget,
  dropTarget,
  previewEnabled,
  audioId,
  onAudio,
}: {
  id: string;
  site?: CameraSite;
  channel?: CameraChannel;
  index: number;
  active: boolean;
  arranging: boolean;
  compact: boolean;
  focused: boolean;
  aligned: boolean;
  register: (id: string, controller: PlayerController | null) => void;
  onFocus: () => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
  onReplace: () => void;
  onDrop: (id: string) => void;
  onReorderTo: (id: string) => void;
  onDragTarget: (id: string | null) => void;
  dropTarget: boolean;
  previewEnabled: boolean;
  audioId: string | null;
  onAudio: (id: string) => void;
}) {
  const [ready, setReady] = useState(false);
  const [reload, setReload] = useState(0);
  const [fallback, setFallback] = useState(false);
  const [playbackState, setPlaybackState] =
    useState<PlaybackState>("connecting");
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [controls, setControls] = useState<HTMLDivElement | null>(null);
  const [status, setStatus] = useState("Menghubungkan…");
  const [time, setTime] = useState<string | null>(null);
  const controllerRef = useRef<PlayerController | null>(null);
  const tileRef = useRef<HTMLElement>(null);
  const delay = useRef(Math.min(index, 5) * 200);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const dragSlots = useRef<{ id: string; rect: DOMRect }[]>([]);
  const dragScroll = useRef(0);
  const targetAt = (x: number, y: number) => {
    const scroll = tileRef.current?.closest<HTMLElement>(".monitor-surface");
    const adjustedY = y + (scroll?.scrollTop ?? 0) - dragScroll.current;
    return dragSlots.current.find(
      ({ rect }) =>
        x >= rect.left &&
        x <= rect.right &&
        adjustedY >= rect.top &&
        adjustedY <= rect.bottom,
    )?.id;
  };
  const cancelDrag = () => {
    pointerStart.current = null;
    setDrag(null);
    onDragTarget(null);
  };
  useEffect(() => {
    if (!drag) return;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        pointerStart.current = null;
        setDrag(null);
        onDragTarget(null);
      }
    };
    document.addEventListener("keydown", cancel, true);
    return () => document.removeEventListener("keydown", cancel, true);
  }, [drag, onDragTarget]);
  const previewUrl = cameraPreviewUrl(
    channel?.playback.url ?? channel?.embedUrl,
  );
  useEffect(() => {
    setReady(false);
    setFallback(false);
    setPlaybackState("connecting");
    setStatus("Menghubungkan…");
    setTime(null);
    if (!active) return;
    const timer = window.setTimeout(() => setReady(true), delay.current);
    return () => window.clearTimeout(timer);
  }, [active, reload]);
  const handleController = useCallback(
    (controller: PlayerController | null) => {
      controllerRef.current = controller;
      register(id, controller);
    },
    [id, register],
  );
  const handleFallback = useCallback(() => {
    setFallback(true);
    setVideo(null);
    setTime(null);
    setStatus("Pemutar sumber · status tidak terverifikasi");
  }, []);
  const handleVideo = useCallback((element: HTMLVideoElement | null) => {
    setVideo(element);
    if (element) setStatus("Siaran aktif");
  }, []);
  const handleState = useCallback((state: PlaybackState) => {
    setPlaybackState(state);
    setStatus(
      {
        connecting: "Menghubungkan…",
        playing: "Siaran aktif",
        buffering: "Memuat video…",
        paused: "Dijeda",
        error: "Siaran terputus",
      }[state],
    );
  }, []);
  useEffect(() => {
    if (!video) return;
    const changed = () => {
      if (!video.muted) onAudio(id);
    };
    video.addEventListener("volumechange", changed);
    return () => video.removeEventListener("volumechange", changed);
  }, [video, id, onAudio]);
  useEffect(() => {
    // HTMLVideoElement is an external media handle, not React-owned data.
    // eslint-disable-next-line react-hooks/immutability
    if (video && audioId !== id) video.muted = true;
  }, [audioId, id, video]);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      const sample = controllerRef.current?.snapshot();
      if (!sample) return;
      setTime(
        sample.time != null && Number.isFinite(sample.time)
          ? timeFormatter.format(sample.time)
          : null,
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  const canPlay = active && ready && channel?.embedUrl;
  const signalState: StreamSignalState =
    !channel?.embedUrl || (playbackState === "error" && !fallback)
      ? "offline"
      : active && playbackState === "playing" && !fallback
        ? "live"
        : "connecting";
  return (
    <article
      ref={tileRef}
      data-testid="monitor-tile"
      data-camera-id={id}
      data-dragging={drag ? "true" : undefined}
      style={
        dropTarget
          ? { outline: "3px solid #ff9b52", outlineOffset: 3 }
          : undefined
      }
      className={`monitor-tile min-w-0 rounded-lg border ${focused ? "border-sky-400 md:col-span-full" : "border-white/15"} bg-[#10151c] ${arranging ? "p-2" : "p-1"} ${drag ? "opacity-40" : ""}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(e.dataTransfer.getData("text/plain"));
      }}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3
            className="truncate text-sm font-medium text-white"
            title={site?.name}
          >
            <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded bg-white/10 text-slate-200">
              {index + 1}
            </span>
            {site?.name ?? "Kamera tidak ada di katalog"}
          </h3>
          <p className="mt-1 text-xs text-slate-400">{channel?.label ?? id}</p>
        </div>
        {arranging && (
          <button
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              dragSlots.current = Array.from(
                tileRef.current
                  ?.closest("[aria-label='Grid monitor']")
                  ?.querySelectorAll<HTMLElement>("[data-camera-id]") ?? [],
              )
                .filter((tile) => tile.offsetWidth > 0)
                .map((tile) => ({
                  id: tile.dataset.cameraId!,
                  rect: tile.getBoundingClientRect(),
                }));
              dragScroll.current =
                tileRef.current?.closest<HTMLElement>(".monitor-surface")
                  ?.scrollTop ?? 0;
              pointerStart.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!pointerStart.current) return;
              if (
                Math.hypot(
                  e.clientX - pointerStart.current.x,
                  e.clientY - pointerStart.current.y,
                ) < 6
              )
                return;
              setDrag({ x: e.clientX, y: e.clientY });
              const scroll =
                tileRef.current?.closest<HTMLElement>(".monitor-surface");
              if (scroll) {
                const bounds = scroll.getBoundingClientRect();
                if (e.clientY > bounds.bottom - 70) scroll.scrollTop += 18;
                if (e.clientY < bounds.top + 70) scroll.scrollTop -= 18;
              }
              onDragTarget(targetAt(e.clientX, e.clientY) ?? null);
            }}
            onPointerUp={(e) => {
              const start = pointerStart.current;
              setDrag(null);
              pointerStart.current = null;
              onDragTarget(null);
              if (
                !start ||
                Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6
              )
                return;
              const target = targetAt(e.clientX, e.clientY);
              if (target) onReorderTo(target);
            }}
            onPointerCancel={cancelDrag}
            onLostPointerCapture={cancelDrag}
            onKeyDown={(e) => {
              if (
                ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
                onMove(e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1);
              }
            }}
            aria-label={`Geser urutan kamera ${index + 1}`}
            title="Seret ke tile tujuan, atau gunakan tombol panah saat pegangan fokus"
            className={`${monitorButton} touch-none cursor-grab select-none active:cursor-grabbing`}
          >
            <Grip size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {drag &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[100] w-56 overflow-hidden rounded-lg border border-jakarta-orange bg-[#10151c] shadow-2xl"
            style={{
              left: Math.min(drag.x + 14, window.innerWidth - 232),
              top: Math.min(drag.y + 14, window.innerHeight - 180),
            }}
          >
            {previewUrl && (
              <div className="aspect-video">
                <CameraPreview url={previewUrl} title={site?.name ?? id} />
              </div>
            )}
            <p className="truncate p-2 text-xs text-white">
              {index + 1}. {site?.name} · {channel?.label}
            </p>
          </div>,
          document.body,
        )}
      <div
        className={`relative mx-auto aspect-video w-full overflow-hidden rounded-lg bg-black ${compact && !focused ? "lg:max-h-[max(160px,calc((100dvh-300px)/2))]" : ""}`}
      >
        {active && !video && !fallback && previewEnabled && previewUrl && (
          <div className="pointer-events-none absolute inset-0">
            <CameraPreview
              url={previewUrl}
              title={`${site?.name} ${channel?.label}`}
            />
          </div>
        )}
        {canPlay ? (
          fallback || channel.playback.kind !== "hls" ? (
            <iframe
              src={channel.embedUrl!}
              title={`${site?.name} ${channel.label}`}
              className="absolute inset-0 h-full w-full border-0"
              allowFullScreen
              referrerPolicy="no-referrer"
            />
          ) : (
            <DirectVideoPlayer
              key={reload}
              playback={channel.playback}
              title={`${site?.name} ${channel.label}`}
              reloadKey={reload}
              onVideoChange={handleVideo}
              onFallback={handleFallback}
              onController={handleController}
              monitoring
              onStateChange={handleState}
              poster={previewUrl}
            />
          )
        ) : previewEnabled && !active && previewUrl ? (
          <CameraPreview
            key={previewUrl}
            url={previewUrl}
            title={`${site?.name} ${channel?.label}`}
          />
        ) : (
          <div className="grid h-full place-items-center p-4 text-center text-sm text-slate-400">
            {!channel
              ? "Kamera dihapus dari katalog. Pilih Ganti."
              : !channel.embedUrl
                ? "Tautan siaran tidak tersedia"
                : active
                  ? "Menyiapkan koneksi…"
                  : "Dijeda · tidak mengunduh video"}
          </div>
        )}
        {canPlay &&
          focused &&
          !fallback &&
          video &&
          process.env.NEXT_PUBLIC_ENABLE_CCTV_AI === "true" && (
            <DetectionOverlay
              video={video}
              eligible={Boolean(channel?.playback.aiEligible)}
              generationKey={`${id}-${reload}`}
              controlsTarget={controls}
            />
          )}
      </div>
      <div className="mt-2">
        <StreamStatusSignal
          state={signalState}
          label={active ? status : "Dijeda"}
        />
      </div>
      <div
        className={`mt-1 flex flex-wrap items-center gap-2 ${arranging ? "" : "monitor-tile-controls"}`}
      >
        <button className={monitorButton} onClick={onFocus}>
          {focused ? (
            <Minimize2 size={16} aria-hidden="true" />
          ) : (
            <Focus size={16} aria-hidden="true" />
          )}
          {focused ? "Tutup fokus" : "Fokus"}
        </button>
        <details className="min-w-0 flex-1">
          <summary className="min-h-11 cursor-pointer px-3 py-3 text-sm text-sky-200">
            Opsi kamera
          </summary>
          <p className="mb-2 text-xs text-slate-300">
            {site?.agency} · {active ? status : "Dijeda"}
          </p>
          <p className="mb-2 text-xs tabular-nums text-slate-300">
            {active && time
              ? `${time} WIB · ${aligned ? "Dalam grup sinkron" : "Waktu sumber"}`
              : "Waktu tidak tersedia"}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className={monitorButton}
              onClick={() => {
                const tile = tileRef.current;
                if (!tile?.requestFullscreen) {
                  setStatus("Layar penuh tidak didukung browser");
                  return;
                }
                void tile
                  .requestFullscreen()
                  .catch(() => setStatus("Layar penuh tidak didukung browser"));
              }}
            >
              <Maximize2 size={16} aria-hidden="true" /> Layar penuh
            </button>
            <button
              className={monitorButton}
              disabled={!active || !channel?.embedUrl}
              onClick={() => setReload((v) => v + 1)}
            >
              <RefreshCw size={16} aria-hidden="true" /> Coba lagi
            </button>
            <button
              className={monitorButton}
              disabled={index === 0}
              aria-label={`Pindah kamera ${index + 1} lebih awal`}
              onClick={() => onMove(-1)}
            >
              <ArrowLeft size={17} aria-hidden="true" />
            </button>
            <button
              className={monitorButton}
              aria-label={`Pindah kamera ${index + 1} lebih akhir`}
              onClick={() => onMove(1)}
            >
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <button className={monitorButton} onClick={onReplace}>
              <Replace size={16} aria-hidden="true" /> Ganti
            </button>
            <button
              className={`${monitorButton} text-red-300 hover:border-red-400/60 hover:bg-red-500/10`}
              onClick={onRemove}
            >
              <Trash2 size={16} aria-hidden="true" /> Hapus
            </button>
            {channel && (
              <a
                href={channel.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className={monitorButton}
              >
                <ExternalLink size={16} aria-hidden="true" /> Sumber
              </a>
            )}
          </div>
        </details>
      </div>
      {focused && <div ref={setControls} className="mt-3" />}
    </article>
  );
}
