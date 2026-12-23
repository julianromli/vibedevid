import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import React from "react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import { SubmitProjectForm } from "@/components/ui/submit-project-form";
import {
  FieldFooter,
  fieldAria,
} from "@/components/ui/submit-project-form/field-parts";
import type { BasicsStepProps } from "@/components/ui/submit-project-form/steps/basics-step";
import type { LinksMediaStepProps } from "@/components/ui/submit-project-form/steps/links-media-step";
import i18n from "@/i18n";
import type { ProjectSubmissionInput } from "@/lib/project-submission";

const SHOTS_UPLOAD_DONE_RE = /shots:.*upload-done/u;
const TITLE_LENGTH_ERROR_RE = /Title needs 3 to 120 characters/u;
const SHOTS_UPLOADING_RE = /shots:upload-uploading/u;
const VIBEBOARD_URL_RE = /^https:\/\/vibeboard\.app/u;
const REPO_NOT_FOUND_RE = /could not find that repository/iu;

const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];

const h = vi.hoisted(() => ({
  submitProjectFn: vi.fn(),
  cleanupProjectProvisionalUploadFn: vi.fn(),
  uploadFiles: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/lib/actions/projects.functions", () => ({
  submitProjectFn: h.submitProjectFn,
  cleanupProjectProvisionalUploadFn: h.cleanupProjectProvisionalUploadFn,
}));

vi.mock("@/lib/uploadthing-client", () => ({ uploadFiles: h.uploadFiles }));

vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({ navigate: h.navigate, history: { back: vi.fn() } }),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock("@unpic/react", () => ({
  Image: (props: React.ImgHTMLAttributes<HTMLImageElement>) =>
    React.createElement("img", props),
}));

// Basics and Links & media use Radix Select, cmdk, and file pickers that jsdom
// cannot drive. These stand-ins call the same props and render the same field
// ids and error parts. The form logic and the other steps are real.
vi.mock("@/components/ui/submit-project-form/steps/basics-step", () => ({
  BasicsStep: (props: BasicsStepProps) =>
    React.createElement(
      "div",
      null,
      React.createElement("input", {
        id: "title",
        "aria-label": "Project title",
        value: props.title,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
          props.setTitle(e.target.value),
        onBlur: () => props.onFieldBlur("title"),
        ...fieldAria("title", props.errors),
      }),
      React.createElement(FieldFooter, {
        field: "title",
        error: props.errors.title,
      }),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => {
            props.setTitle("Vibe Board");
            props.setTagline("A board for vibe coders");
            props.setDescription(
              "A tiny board where vibe coders share what they ship every week."
            );
            props.setCategory("web-app");
          },
        },
        "fill basics"
      )
    ),
}));

vi.mock("@/components/ui/submit-project-form/steps/links-media-step", () => ({
  SCREENSHOTS_DROPZONE_ID: "screenshots-dropzone",
  TAGS_FIELD_ID: "tags-field",
  LinksMediaStep: (props: LinksMediaStepProps) =>
    React.createElement(
      "div",
      null,
      React.createElement("input", {
        id: "website_url",
        "aria-label": "Website",
      }),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => {
            props.setSelectedTags([{ value: "react", label: "React" }]);
            props.onAddFiles([
              new File([new Uint8Array(PNG_HEAD)], "shot.png", {
                type: "image/png",
              }),
            ]);
          },
        },
        "add screenshot"
      ),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => props.setFaviconUrl("https://vibeboard.app/icon.png"),
        },
        "set favicon"
      ),
      React.createElement(
        "div",
        { id: "tags-field" },
        React.createElement("input", {
          id: "cmdk-generated",
          "aria-label": "Tech stack",
        })
      ),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            props.onAddFiles([
              new File([new Uint8Array(PNG_HEAD)], "only.png", {
                type: "image/png",
              }),
            ]),
        },
        "add screenshot only"
      ),
      React.createElement(
        "button",
        { id: "screenshots-dropzone", type: "button" },
        "dropzone"
      ),
      React.createElement(
        "span",
        null,
        `shots:${props.shots.map((shot) => `${shot.source}-${shot.status}`).join(",")}`
      ),
      props.uploadsBusyMessage &&
        React.createElement("p", null, props.uploadsBusyMessage),
      React.createElement(FieldFooter, {
        field: "image_urls",
        error: props.errors.image_urls,
      })
    ),
}));

const UPLOADED = {
  key: "file-key-1",
  url: "https://app123.ufs.sh/f/file-key-1",
};
const PREVIEW = "https://opengraph.githubassets.com/1/owner/vibe-board";

const categories = [
  {
    id: "1",
    name: "web-app",
    display_name: "Web App",
    sort_order: 1,
    is_active: true,
  },
];

function renderForm() {
  return render(React.createElement(SubmitProjectForm, { categories }));
}

/**
 * `act` with an async scope, like `act(async () => { ... })`, so pending
 * promises and effects flush before it resolves.
 */
function actAsync(callback: () => void) {
  return act(() => {
    callback();
    return Promise.resolve();
  });
}

function next() {
  fireEvent.click(screen.getByTestId("next-step-button"));
}

async function addScreenshot() {
  await actAsync(() => {
    fireEvent.click(screen.getByText("add screenshot"));
  });
  await screen.findByText(SHOTS_UPLOAD_DONE_RE);
}

async function goToReview() {
  renderForm();
  next(); // source -> basics
  fireEvent.click(screen.getByText("fill basics"));
  next(); // basics -> links & media
  await addScreenshot();
  next(); // links & media -> review
  await screen.findByTestId("submit-project-button");
}

function mockImport(body: Record<string, unknown>) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => body });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function importRepo() {
  fireEvent.change(screen.getByLabelText("GitHub repository"), {
    target: { value: "owner/vibe-board" },
  });
  await actAsync(() => {
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
  });
}

function sentInput(): ProjectSubmissionInput {
  return h.submitProjectFn.mock.calls[0]?.[0]?.data as ProjectSubmissionInput;
}

beforeAll(async () => {
  await i18n.changeLanguage("en");
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

beforeEach(() => {
  h.submitProjectFn.mockReset();
  h.cleanupProjectProvisionalUploadFn.mockReset();
  h.cleanupProjectProvisionalUploadFn.mockResolvedValue({ success: true });
  h.uploadFiles.mockReset();
  h.uploadFiles.mockResolvedValue([{ ...UPLOADED, serverData: UPLOADED }]);
  h.navigate.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SubmitProjectForm step validation", () => {
  it("moves past Basics even when a Links & media field is invalid", async () => {
    mockImport({ website_url: "not a url" });
    renderForm();
    await importRepo(); // lands on Basics with a bad website from the import

    fireEvent.click(screen.getByText("fill basics"));
    next();

    expect(
      screen.getByRole("heading", { name: "Links and screenshots" })
    ).toBeInTheDocument();
  });

  it("focuses an empty title on Next and clears the error once fixed", () => {
    renderForm();
    next();
    next();

    const title = screen.getByLabelText("Project title");
    expect(title).toHaveFocus();
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(TITLE_LENGTH_ERROR_RE);

    fireEvent.change(title, { target: { value: "Vibe Board" } });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(title).not.toHaveAttribute("aria-invalid");
  });

  it("shows no error on blur of an empty field", () => {
    renderForm();
    next();
    fireEvent.blur(screen.getByLabelText("Project title"));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("SubmitProjectForm import", () => {
  it("runs Import, not Next, on Enter in the repo input", async () => {
    const fetchMock = mockImport({ title: "Vibe Board" });
    renderForm();
    const repo = screen.getByLabelText("GitHub repository");
    fireEvent.change(repo, { target: { value: "owner/vibe-board" } });

    await actAsync(() => {
      fireEvent.keyDown(repo, { key: "Enter" });
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Project title")).toHaveValue("Vibe Board");
  });

  it("sends the imported preview first, as the cover", async () => {
    mockImport({ preview_image_url: PREVIEW });
    h.submitProjectFn.mockResolvedValue({ success: true, slug: "vibe-board" });
    renderForm();
    await importRepo();
    fireEvent.click(screen.getByText("fill basics"));
    next();
    await addScreenshot();
    next();

    await act(async () => {
      fireEvent.click(await screen.findByTestId("submit-project-button"));
    });

    expect(sentInput().imageUrls).toEqual([PREVIEW, UPLOADED.url]);
    expect(sentInput().imageKeys).toEqual([UPLOADED.key]);
  });
});

describe("SubmitProjectForm uploads", () => {
  it("holds Next while a screenshot is still uploading", async () => {
    h.uploadFiles.mockReturnValue(new Promise(() => undefined));
    renderForm();
    next();
    fireEvent.click(screen.getByText("fill basics"));
    next();
    await actAsync(() => {
      fireEvent.click(screen.getByText("add screenshot"));
    });
    await screen.findByText(SHOTS_UPLOADING_RE);

    next();

    expect(
      screen.getByText("Wait for uploads to finish before continuing.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Links and screenshots" })
    ).toBeInTheDocument();
  });

  it("drops the still-uploading notice once the uploads finish", async () => {
    let finish: (value: unknown) => void = () => undefined;
    h.uploadFiles.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderForm();
    next();
    fireEvent.click(screen.getByText("fill basics"));
    next();
    await actAsync(() => {
      fireEvent.click(screen.getByText("add screenshot"));
    });
    await screen.findByText(SHOTS_UPLOADING_RE);
    next();
    expect(
      screen.getByText("Wait for uploads to finish before continuing.")
    ).toBeInTheDocument();

    await actAsync(() => {
      finish([{ ...UPLOADED, serverData: UPLOADED }]);
    });
    await screen.findByText(SHOTS_UPLOAD_DONE_RE);

    expect(
      screen.queryByText("Wait for uploads to finish before continuing.")
    ).not.toBeInTheDocument();
  });
});

describe("SubmitProjectForm review step", () => {
  it("shows what will be submitted", async () => {
    await goToReview();

    expect(screen.getByText("Vibe Board")).toBeInTheDocument();
    expect(screen.getByText("A board for vibe coders")).toBeInTheDocument();
    expect(screen.getByText("Web App")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByAltText("Screenshot 1")).toHaveAttribute(
      "src",
      UPLOADED.url
    );
  });

  it("goes back to Basics from Edit and focuses its first field", async () => {
    await goToReview();

    fireEvent.click(screen.getByRole("button", { name: "Edit Basics" }));

    expect(screen.getByLabelText("Project title")).toHaveFocus();
  });

  it("puts a server screenshot error under the screenshots field", async () => {
    const message =
      "One or more screenshots are not valid uploads for your account";
    h.submitProjectFn.mockResolvedValue({
      success: false,
      error: message,
      fieldErrors: { image_urls: [message] },
    });
    await goToReview();

    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(
      screen.getByRole("heading", { name: "Links and screenshots" })
    ).toBeInTheDocument();
    expect(screen.getByText("dropzone")).toHaveFocus();
  });

  it("shows a non-field server error in the banner and keeps the data", async () => {
    h.submitProjectFn.mockResolvedValue({
      success: false,
      error: "Database is busy",
    });
    await goToReview();

    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Database is busy"
    );
    expect(screen.getByText("Vibe Board")).toBeInTheDocument();
  });
});

describe("SubmitProjectForm submit", () => {
  it("does not send a second submit after the first one succeeded", async () => {
    h.submitProjectFn.mockResolvedValue({ success: true, slug: "vibe-board" });
    await goToReview();
    const submit = screen.getByTestId("submit-project-button");

    await actAsync(() => {
      fireEvent.click(submit);
    });
    await waitFor(() => expect(h.navigate).toHaveBeenCalledTimes(1));

    // Navigation to the project page can take a moment. The button must stay locked.
    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });

    expect(h.submitProjectFn).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("submit-project-button")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(screen.getByTestId("prev-step-button")).toBeDisabled();
  });

  it("ignores a fast double click", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    h.submitProjectFn.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      })
    );
    await goToReview();
    const submit = screen.getByTestId("submit-project-button");

    await actAsync(() => {
      fireEvent.click(submit);
      fireEvent.click(submit);
    });
    await actAsync(() => {
      resolve({ success: true, slug: "vibe-board" });
    });

    expect(h.submitProjectFn).toHaveBeenCalledTimes(1);
  });

  it("sends the favicon URL the user entered", async () => {
    h.submitProjectFn.mockResolvedValue({ success: true, slug: "vibe-board" });
    renderForm();
    next();
    fireEvent.click(screen.getByText("fill basics"));
    next();
    await addScreenshot();
    fireEvent.click(screen.getByText("set favicon"));
    next();
    await act(async () => {
      fireEvent.click(await screen.findByTestId("submit-project-button"));
    });

    expect(sentInput().faviconUrl).toBe("https://vibeboard.app/icon.png");
  });
});

describe("SubmitProjectForm review fixes", () => {
  it("does not leave the source step while an import is still running", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(new Promise(() => undefined))
    );
    renderForm();
    await importRepo();

    expect(
      screen.getByRole("button", { name: "Skip, I will fill it in myself" })
    ).toBeDisabled();
    next();

    expect(screen.getByLabelText("GitHub repository")).toBeInTheDocument();
    expect(screen.queryByLabelText("Project title")).not.toBeInTheDocument();
  });

  it("asks before discarding typed details even with no screenshots", () => {
    renderForm();
    next();
    fireEvent.click(screen.getByText("fill basics"));
    fireEvent.click(screen.getByTestId("prev-step-button"));

    fireEvent.click(screen.getByTestId("cancel-button"));

    expect(screen.getByText("Discard this project?")).toBeInTheDocument();
    expect(h.navigate).not.toHaveBeenCalled();
  });

  it("shows the website on Review the way it will be saved", async () => {
    mockImport({ website_url: "vibeboard.app" });
    renderForm();
    await importRepo();
    fireEvent.click(screen.getByText("fill basics"));
    next();
    await addScreenshot();
    next();
    await screen.findByTestId("submit-project-button");

    expect(screen.getByText(VIBEBOARD_URL_RE)).toBeInTheDocument();
  });

  it("keeps the submitted screenshots when the page unmounts after success", async () => {
    h.submitProjectFn.mockResolvedValue({ success: true, slug: "vibe-board" });
    await goToReview();
    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });
    await waitFor(() => expect(h.navigate).toHaveBeenCalled());

    cleanup();

    expect(h.cleanupProjectProvisionalUploadFn).not.toHaveBeenCalled();
  });
});

describe("SubmitProjectForm QA round 1", () => {
  it("explains a missing repository instead of a generic failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: "Repository not found", code: "notFound" }),
      })
    );
    renderForm();
    await importRepo();

    expect(await screen.findByText(REPO_NOT_FOUND_RE)).toBeInTheDocument();
  });

  it("clears the importing announcement when the import fails", async () => {
    let fail!: () => void;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(
        new Promise((resolve) => {
          fail = () =>
            resolve({
              ok: false,
              status: 502,
              json: async () => ({ error: "Failed", code: "failed" }),
            });
        })
      )
    );
    renderForm();
    await importRepo();
    expect(screen.getByText("Importing repository")).toBeInTheDocument();

    await actAsync(() => {
      fail();
    });

    expect(screen.queryByText("Importing repository")).not.toBeInTheDocument();
  });

  it("does not fill the favicon field from an import", async () => {
    mockImport({
      website_url: "https://vibeboard.app",
      favicon_url: "https://s2/icon",
    });
    renderForm();
    await importRepo();
    fireEvent.click(screen.getByText("fill basics"));
    next();
    await addScreenshot();
    next();
    await screen.findByTestId("submit-project-button");
    h.submitProjectFn.mockResolvedValue({ success: true, slug: "vibe-board" });
    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });

    expect(sentInput().faviconUrl).toBeNull();
  });

  it("does not delete screenshots on unmount while the submit is still running", async () => {
    h.submitProjectFn.mockReturnValue(new Promise(() => undefined));
    await goToReview();
    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });

    cleanup();

    expect(h.cleanupProjectProvisionalUploadFn).not.toHaveBeenCalled();
  });

  it("deletes screenshots on unmount again after a failed submit", async () => {
    h.submitProjectFn.mockResolvedValue({ success: false, error: "Nope" });
    await goToReview();
    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });
    await screen.findByText("Nope");

    cleanup();

    expect(h.cleanupProjectProvisionalUploadFn).toHaveBeenCalledWith({
      data: { imageKey: UPLOADED.key },
    });
  });

  it("focuses the tags input when tags are the first invalid field", async () => {
    renderForm();
    next();
    fireEvent.click(screen.getByText("fill basics"));
    next();
    await actAsync(() => {
      fireEvent.click(screen.getByText("add screenshot only"));
    });
    await screen.findByText(SHOTS_UPLOAD_DONE_RE);

    next();

    expect(screen.getByLabelText("Tech stack")).toHaveFocus();
  });
});

describe("SubmitProjectForm QA round 2", () => {
  it("keeps the submit button's name while it is loading", async () => {
    h.submitProjectFn.mockReturnValue(new Promise(() => undefined));
    await goToReview();
    await actAsync(() => {
      fireEvent.click(screen.getByTestId("submit-project-button"));
    });

    expect(
      screen.getByRole("button", { name: "Submit project" })
    ).toHaveAttribute("aria-busy", "true");
  });

  it("returns focus to Cancel when the discard dialog closes", async () => {
    renderForm();
    next();
    fireEvent.click(screen.getByText("fill basics"));
    fireEvent.click(screen.getByTestId("prev-step-button"));
    fireEvent.click(screen.getByTestId("cancel-button"));

    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));

    await waitFor(() =>
      expect(screen.getByTestId("cancel-button")).toHaveFocus()
    );
  });
});
