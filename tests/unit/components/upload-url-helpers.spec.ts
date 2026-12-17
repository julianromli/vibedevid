import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("@/lib/uploadthing-client", () => ({ useUploadThing: vi.fn() }));

const { isAcceptedImage } = await import("@/components/ui/avatar-uploader");
const { parseHttpOrHttpsUrl } = await import(
  "@/components/blog/cover-image-uploader"
);

const ACCEPTED = ["jpeg", "jpg", "png", "webp"];

describe("isAcceptedImage", () => {
  it("matches extensions case-insensitively", () => {
    expect(isAcceptedImage(new File([""], "ME.JPG"), ACCEPTED)).toBe(true);
    expect(isAcceptedImage(new File([""], "photo.PnG"), ACCEPTED)).toBe(true);
  });

  it("falls back to the MIME type when the name has no usable extension", () => {
    const file = new File([""], "camera-upload", { type: "image/webp" });
    expect(isAcceptedImage(file, ACCEPTED)).toBe(true);
  });

  it("rejects unsupported files", () => {
    const file = new File([""], "doc.pdf", { type: "application/pdf" });
    expect(isAcceptedImage(file, ACCEPTED)).toBe(false);
  });
});

describe("parseHttpOrHttpsUrl", () => {
  it("accepts absolute http(s) URLs", () => {
    expect(parseHttpOrHttpsUrl(" https://example.com/a.png ")).toBe(
      "https://example.com/a.png"
    );
    expect(parseHttpOrHttpsUrl("http://example.com/a.png")).toBe(
      "http://example.com/a.png"
    );
  });

  it("rejects partial input and other protocols", () => {
    expect(parseHttpOrHttpsUrl("h")).toBeNull();
    expect(parseHttpOrHttpsUrl("example.com/a.png")).toBeNull();
    expect(parseHttpOrHttpsUrl("ftp://example.com/a.png")).toBeNull();
  });
});
