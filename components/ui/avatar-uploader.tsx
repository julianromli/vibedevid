import React from "react";
import type { Area, Point } from "react-easy-crop";
import Cropper from "react-easy-crop";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
} from "@/components/ui/modal";
import { uploadErrorMessage } from "@/lib/upload-error";

const ACCEPTED_TYPES = ["jpeg", "jpg", "png", "webp"];
const MAX_SIZE_MB = 20;

interface Props {
  children: React.ReactNode;
  /** Controlled open state. Lets a separate button open the uploader. */
  onOpenChange?: (open: boolean) => void;
  onUpload: (file: File) => Promise<{ success: boolean }>;
  open?: boolean;
}

interface Photo {
  file: File | null;
  url: string;
}

const EMPTY_PHOTO: Photo = { url: "", file: null };

const MIME_BY_EXTENSION: Record<string, string> = {
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

/** Accepts the file when either its MIME type or its extension is allowed. */
export function isAcceptedImage(file: File, acceptedTypes: string[]): boolean {
  const allowed = acceptedTypes.map((type) => type.toLowerCase());
  const dotIndex = file.name.lastIndexOf(".");
  const extension =
    dotIndex === -1 ? "" : file.name.slice(dotIndex + 1).toLowerCase();
  if (extension && allowed.includes(extension)) {
    return true;
  }
  const mime = file.type.toLowerCase();
  return allowed.some((type) => MIME_BY_EXTENSION[type] === mime);
}

export function AvatarUploader({
  children,
  onUpload,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: Props) {
  const { t } = useTranslation("common");
  const [crop, setCrop] = React.useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = React.useState<number>(1);

  const [isPending, setIsPending] = React.useState<boolean>(false);
  const [photo, setPhoto] = React.useState<Photo>(EMPTY_PHOTO);
  const [croppedAreaPixels, setCroppedAreaPixels] = React.useState<Area | null>(
    null
  );
  const [uncontrolledOpen, setUncontrolledOpen] =
    React.useState<boolean>(false);
  const open = controlledOpen ?? uncontrolledOpen;

  // Revoke the previous object URL whenever it is replaced or cleared, and
  // the current one on unmount.
  React.useEffect(() => {
    const { url } = photo;
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [photo]);

  const resetPhoto = () => {
    setPhoto(EMPTY_PHOTO);
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  };

  const onOpenChange = (next: boolean) => {
    if (!next) {
      if (isPending) {
        return;
      }
      resetPhoto();
    }
    if (controlledOpen === undefined) {
      setUncontrolledOpen(next);
    }
    controlledOnOpenChange?.(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    if (!isAcceptedImage(file, ACCEPTED_TYPES)) {
      toast.error("Selected file is not a supported image type");
      e.target.value = "";
      return;
    }
    if (file.size / (1024 * 1024) >= MAX_SIZE_MB) {
      toast.error("Selected image is too large");
      e.target.value = "";
      return;
    }
    setPhoto({ url: URL.createObjectURL(file), file });
  };

  const handleCropComplete = (_: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  };

  const handleUpdate = async () => {
    if (!(photo.file && croppedAreaPixels)) {
      toast.error("No image selected for upload");
      return;
    }

    const originalType = photo.file.type || "image/jpeg";
    setIsPending(true);
    try {
      const blob = await getCroppedImg(
        photo.url,
        croppedAreaPixels,
        originalType
      );
      const file = new File([blob], photo.file.name || "cropped.jpeg", {
        type: blob.type || originalType,
      });

      const result = await onUpload(file);
      if (!result.success) {
        // Keep the modal open so the user can retry; the caller reports why.
        return;
      }
      resetPhoto();
      if (controlledOpen === undefined) {
        setUncontrolledOpen(false);
      }
      controlledOnOpenChange?.(false);
    } catch (error) {
      toast.error(uploadErrorMessage(error));
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Modal onOpenChange={onOpenChange} open={open}>
      <ModalTrigger asChild>{children}</ModalTrigger>
      <ModalContent className="h-max md:max-w-md">
        <ModalHeader>
          <ModalTitle>Upload Image</ModalTitle>
          <ModalDescription className="sr-only">
            {t("uploadImageDescription")}
          </ModalDescription>
        </ModalHeader>
        <ModalBody className="space-y-2">
          <Input
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choose image"
            disabled={isPending}
            onChange={handleFileChange}
            type="file"
          />
          {photo.file ? (
            <div className="bg-accent relative aspect-square w-full overflow-hidden rounded-lg">
              <Cropper
                aspect={1}
                classes={{
                  containerClassName: isPending
                    ? "opacity-80 pointer-events-none"
                    : "",
                }}
                crop={crop}
                image={photo.url}
                onCropChange={setCrop}
                onCropComplete={handleCropComplete}
                onZoomChange={setZoom}
                zoom={zoom}
              />
            </div>
          ) : null}
        </ModalBody>

        <ModalFooter className="grid w-full grid-cols-2">
          <Button
            className="w-full"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            type="button"
            variant="outline"
          >
            Cancel
          </Button>

          <Button
            className="w-full"
            disabled={isPending || !photo.file}
            onClick={handleUpdate}
            type="button"
          >
            {isPending ? "Uploading..." : "Update"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous"); // needed to avoid cross-origin issues
    image.src = url;
  });

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  mimeType: string
): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Failed to create 2D context");
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  // Encode in the original format (browsers fall back to PNG if unsupported).
  return new Promise((resolve, reject) => {
    canvas.toBlob((file) => {
      if (!file) {
        reject(new Error("Failed to generate cropped image blob"));
        return;
      }
      resolve(file);
    }, mimeType);
  });
}
