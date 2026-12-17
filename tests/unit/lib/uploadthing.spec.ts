import {
  beforeEach,
  describe,
  expect,
  it,
  it as test,
  vi,
} from "vite-plus/test";
import {
  deleteUploadthingFiles,
  ourFileRouter,
  uploadAnonymousImage,
} from "@/lib/uploadthing";

const INVALID_TOKEN_RE = /UPLOADTHING_TOKEN is invalid/u;

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);

function makeFile(bytes: Uint8Array, type: string, name: string): File {
  const copy = bytes.slice();
  return {
    type,
    size: copy.byteLength,
    name,
    arrayBuffer: async () =>
      copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.byteLength),
  } as File;
}

const VALID_TOKEN = globalThis.btoa(
  JSON.stringify({ apiKey: "sk_test", appId: "app_test", regions: ["sea1"] })
);

const h = vi.hoisted(() => {
  const state = {
    token: globalThis.btoa(
      JSON.stringify({
        apiKey: "sk_test",
        appId: "app_test",
        regions: ["sea1"],
      })
    ),
    constructedWith: [] as Array<{ token?: string } | undefined>,
    blockReason: null as string | null,
  };

  return {
    state,
    UTApi: class {
      constructor(options?: { token?: string }) {
        state.constructedWith.push(options);
      }
      deleteFiles = vi.fn(async () =>
        Object.assign(Object.create({ toJSON: () => undefined }), {
          success: true,
          deletedCount: 1,
        })
      );
      uploadFiles = vi.fn(async () => ({
        data: {
          url: "https://utfs.io/avatar.webp",
          key: "avatar-key",
          ufsUrl: "https://utfs.io/avatar.webp",
        },
      }));
    },
  };
});

vi.mock("@/lib/server/runtime-secrets", () => ({
  getServerRuntimeSecrets: () => ({
    uploadthingToken: h.state.token,
  }),
}));

vi.mock("@/lib/server/auth", () => ({
  requireUser: async () => ({ id: "user-1" }),
}));

vi.mock("@/lib/server/account-status", () => ({
  mutationBlockReason: async () => h.state.blockReason,
}));

vi.mock("@/lib/server/project-uploads", () => ({
  recordProjectUpload: async () => undefined,
}));

vi.mock("uploadthing/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("uploadthing/server")>();
  return {
    ...actual,
    UTApi: h.UTApi,
  };
});

beforeEach(() => {
  h.state.token = VALID_TOKEN;
  h.state.constructedWith = [];
  h.state.blockReason = null;
});

describe("uploadAnonymousImage", () => {
  it("constructs UTApi with the Worker runtime token, not process.env", async () => {
    await uploadAnonymousImage(makeFile(PNG_BYTES, "image/png", "avatar.png"));

    expect(h.state.constructedWith).toHaveLength(1);
    expect(h.state.constructedWith[0]?.token).toBe(VALID_TOKEN);
  });

  it("rejects a placeholder token before it calls UploadThing", async () => {
    h.state.token = "REPLACE_UPLOADTHING_TOKEN";

    await expect(
      uploadAnonymousImage(makeFile(PNG_BYTES, "image/png", "avatar.png"))
    ).rejects.toThrow(INVALID_TOKEN_RE);
    expect(h.state.constructedWith).toHaveLength(0);
  });
});

const UPLOADERS = [
  "projectImageUploader",
  "blogImageUploader",
  "avatarUploader",
] as const;

type MiddlewareFn = (opts: { files: unknown[] }) => Promise<unknown>;

function runMiddleware(
  name: (typeof UPLOADERS)[number],
  files: unknown[] = [{}]
) {
  const route = ourFileRouter[name] as unknown as { middleware: MiddlewareFn };
  return route.middleware({ files });
}

describe.each(UPLOADERS)("%s", (name) => {
  test("accepts only JPG, PNG, and WebP so other types fail before upload", () => {
    const config = ourFileRouter[name].routerConfig;
    expect(Object.keys(config).sort()).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
  });

  test("lets an active signed-in user upload", async () => {
    await expect(runMiddleware(name)).resolves.toEqual({ userId: "user-1" });
  });

  test("rejects a suspended account in middleware", async () => {
    h.state.blockReason = "This account is suspended";
    await expect(runMiddleware(name)).rejects.toThrow(
      "This account is suspended"
    );
  });
});

describe("single-image uploaders", () => {
  it.each(["blogImageUploader", "avatarUploader"] as const)(
    "%s rejects more than one file per request",
    async (name) => {
      await expect(runMiddleware(name, [{}, {}])).rejects.toThrow(
        "Upload one image at a time"
      );
    }
  );
});

describe("deleteUploadthingFiles", () => {
  it("returns a plain object a server function can serialize", async () => {
    const result = await deleteUploadthingFiles("k1");

    expect(result).toEqual({ success: true, deletedCount: 1 });
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
  });
});
