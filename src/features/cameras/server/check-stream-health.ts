import type { CameraChannel, StreamHealth } from "@/domain/cameras/types";

const ALLOWED_ORIGINS = new Set(["https://dki-jkt.balitower.co.id:7028", "https://jakcctv.jakarta.go.id"]);
const REQUEST_ORIGIN = "http://localhost:3000";

export async function checkStreamHealth(channel: CameraChannel): Promise<StreamHealth> {
  if (!channel.playback.url) return "unknown";
  const target = new URL(channel.playback.url);
  if (!ALLOWED_ORIGINS.has(target.origin)) return "unavailable";

  try {
    const response = await fetch(target, {
      method: "GET",
      headers: { Origin: REQUEST_ORIGIN, "User-Agent": "cctv-jakarta-map-health/0.2" },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return "unavailable";
    }
    const playlist = await response.text();
    return playlist.startsWith("#EXTM3U") ? "available" : "unavailable";
  } catch {
    return "unknown";
  }
}
