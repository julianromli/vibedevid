import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ShareButtonProps {
  projectSlug: string;
  projectTitle: string;
}

/**
 * The menu items. Rendered only while the menu is open (always in the
 * browser), so reading `window` here is safe.
 */
function ShareMenuItems({ projectSlug, projectTitle }: ShareButtonProps) {
  const url = `${window.location.origin}/project/${projectSlug}`;
  const title = projectTitle || "Check out this project";

  const copyLink = () => {
    navigator.clipboard.writeText(url).then(
      () => toast.success("Link copied to clipboard"),
      () => toast.error("Could not copy the link")
    );
  };

  return (
    <>
      <DropdownMenuItem asChild>
        <a
          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`}
          rel="noopener noreferrer"
          target="_blank"
        >
          Share on Twitter
        </a>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          rel="noopener noreferrer"
          target="_blank"
        >
          Share on LinkedIn
        </a>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={copyLink}>Copy Link</DropdownMenuItem>
    </>
  );
}

export function ShareButton({ projectSlug, projectTitle }: ShareButtonProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="w-full bg-transparent" variant="outline">
          <Share2 className="mr-2 h-4 w-4" />
          Share Project
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width)"
      >
        <ShareMenuItems projectSlug={projectSlug} projectTitle={projectTitle} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
