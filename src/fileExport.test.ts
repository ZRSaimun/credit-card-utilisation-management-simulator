// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ native: vi.fn(), write: vi.fn(), share: vi.fn() }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: mocks.native } }));
vi.mock("@capacitor/filesystem", () => ({ Filesystem: { writeFile: mocks.write }, Directory: { Cache: "CACHE" } }));
vi.mock("@capacitor/share", () => ({ Share: { share: mocks.share } }));
import { exportFile } from "./fileExport";

beforeEach(() => { vi.clearAllMocks(); mocks.write.mockResolvedValue({ uri: "file:///cache/report.csv" }); mocks.share.mockResolvedValue({}); });

it("writes a base64 file to app cache then opens the native share sheet", async () => {
  mocks.native.mockReturnValue(true);
  await exportFile("a,b", "report.csv", "text/csv");
  expect(mocks.write).toHaveBeenCalledWith({ path: "exports/report.csv", data: "YSxi", directory: "CACHE", recursive: true });
  expect(mocks.share).toHaveBeenCalledWith({ title: "report.csv", files: ["file:///cache/report.csv"] });
});

it("does not open the share sheet when writing fails", async () => {
  mocks.native.mockReturnValue(true);
  mocks.write.mockRejectedValueOnce(new Error("disk unavailable"));
  await expect(exportFile("a", "report.csv", "text/csv")).rejects.toThrow("disk unavailable");
  expect(mocks.share).not.toHaveBeenCalled();
});

it("retains browser download behaviour without native plugins", async () => {
  mocks.native.mockReturnValue(false);
  vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:test"), revokeObjectURL: vi.fn() });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  await exportFile("a", "report.csv", "text/csv");
  expect(click).toHaveBeenCalledOnce();
  expect(mocks.write).not.toHaveBeenCalled();
  click.mockRestore();
  vi.unstubAllGlobals();
});
