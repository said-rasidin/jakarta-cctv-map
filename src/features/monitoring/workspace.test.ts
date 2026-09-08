import { describe, expect, it } from "vitest";
import {
  addChannel,
  emptyWorkspace,
  moveChannel,
  readWorkspace,
  readLibrary,
} from "./workspace";
describe("monitor selections", () => {
  it("restores independent layouts and sync modes without accepting corrupt entries", () => {
    const layouts = [
      {
        id: "a",
        workspace: {
          ...emptyWorkspace,
          name: "Parman",
          channelIds: ["a", "b"],
          mode: "live",
        },
      },
      {
        id: "b",
        workspace: {
          ...emptyWorkspace,
          name: "Thamrin",
          channelIds: ["b", "a"],
        },
      },
    ];
    const restored = readLibrary(
      JSON.stringify([...layouts, { id: "bad", workspace: {} }, layouts[0]]),
    );
    expect(restored).toHaveLength(2);
    expect(restored[0].workspace.mode).toBe("live");
    expect(restored[1].workspace.mode).toBe("aligned");
    expect(restored[1].workspace.channelIds).toEqual(["b", "a"]);
    expect(readLibrary("broken")).toEqual([]);
  });
  it("selects channels independently and rejects duplicates", () => {
    const first = addChannel(emptyWorkspace, "site-cctv-01");
    expect(addChannel(first, "site-cctv-01")).toBe(first);
    expect(addChannel(first, "site-cctv-02").channelIds).toHaveLength(2);
  });
  it("preserves unknown IDs for explicit replacement and rejects invalid saves", () => {
    const saved = {
      ...emptyWorkspace,
      channelIds: ["removed", "camera", "camera"],
    };
    expect(readWorkspace(JSON.stringify(saved))?.channelIds).toEqual([
      "removed",
      "camera",
    ]);
    expect(readWorkspace("broken")).toBeNull();
    expect(
      readWorkspace(JSON.stringify({ ...saved, channelIds: [5] })),
    ).toBeNull();
  });
  it("reorders without changing selection identity", () => {
    expect(moveChannel(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveChannel(["a", "b"], 0, -1)).toEqual(["a", "b"]);
  });
});
