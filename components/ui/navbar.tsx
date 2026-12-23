import { Link, useRouter } from "@tanstack/react-router";
import { FileText, LogIn, LogOut, Upload, User } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { MenuToggleIcon } from "@/components/menu-toggle-icon";
import { AdaptiveLogo } from "@/components/ui/adaptive-logo";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { UserAvatar } from "@/components/ui/user-avatar";
import { UserDisplayName } from "@/components/ui/user-display-name";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useScroll } from "@/hooks/use-scroll";
import { signOut } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import type { User as CurrentUser } from "@/types/homepage";

interface NavLink {
  href: string;
  label: string;
}

function UserMenu({
  user,
  onSignOut,
  size = "desktop",
}: {
  user: CurrentUser;
  onSignOut: () => void;
  size?: "desktop" | "mobile";
}) {
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={t("common.profile")}
          className={
            size === "mobile"
              ? "h-11 w-11 rounded-full"
              : "h-9 w-9 rounded-full"
          }
          size="icon"
          variant="ghost"
        >
          <UserAvatar size="md" user={user} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="flex items-center justify-start gap-2 p-2">
          <div className="flex flex-col space-y-1 leading-none">
            <UserDisplayName
              className="font-medium"
              name={user.name}
              role={user.role}
            />
            <p className="text-muted-foreground w-[200px] truncate text-sm">
              {user.email}
            </p>
          </div>
        </div>
        <DropdownMenuSeparator />
        {size === "mobile" && (
          <DropdownMenuItem asChild>
            <Link className="flex items-center" to="/project/submit">
              <Upload className="mr-2 h-4 w-4" />
              <span>{t("common.submitProject")}</span>
            </Link>
          </DropdownMenuItem>
        )}
        {user.username ? (
          <DropdownMenuItem asChild>
            <Link
              className="flex items-center"
              params={{ username: user.username }}
              to="/$username"
            >
              <User className="mr-2 h-4 w-4" />
              <span>{t("common.profile")}</span>
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link className="flex items-center" to="/dashboard/posts">
            <FileText className="mr-2 h-4 w-4" />
            <span>{t("common.myPosts")}</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onSignOut}>
          <LogOut className="mr-2 h-4 w-4" />
          <span>{t("common.signOut")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface NavbarProps {
  showNavigation?: boolean;
}

export function Navbar({ showNavigation = false }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const scrolled = useScroll(10);
  const router = useRouter();
  const user = useCurrentUser();
  const { t } = useTranslation();

  const closeMenu = () => setOpen(false);

  const handleSignOut = async () => {
    try {
      const { error } = await signOut();
      if (error) {
        toast.error(t("toast.signOutError"));
        return;
      }
      toast.success(t("toast.signOutSuccess"));
      // Invalidating makes the root route fetch the current user again
      // (see app/routes/__root.tsx), so every page sees the sign-out.
      await router.invalidate();
      router.navigate({ to: "/" });
    } catch {
      toast.error(t("toast.generalError"));
    }
  };

  const navLinks: NavLink[] = [
    { label: t("navbar.home"), href: "/" },
    { label: t("navbar.projects"), href: "/project/list" },
    { label: t("navbar.blogs"), href: "/blog" },
    { label: t("navbar.events"), href: "/event/list" },
  ];

  return (
    <header className="fixed top-0 z-50 w-full">
      {/* Scrolled, the bar drops 16px, rounds its corners and (from md)
          narrows from full bleed to max-w-7xl. One CSS transition with a
          shared duration and easing moves shape, color, border and blur
          together. */}
      <div
        className={cn(
          "mx-auto w-full max-w-full border-b transition-[max-width,translate,border-radius,background-color,border-color,box-shadow,backdrop-filter] duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          scrolled
            ? "border-border bg-background/80 md:border-border/50 md:bg-background/80 translate-y-4 rounded-2xl backdrop-blur-md md:max-w-7xl md:shadow-md md:backdrop-blur-xl"
            : "border-transparent bg-transparent"
        )}
      >
        <nav className="relative flex h-16 items-center justify-between px-4 md:px-6">
          {/* Brand */}
          <Link
            className={cn(
              "flex origin-left items-center gap-2 transition-[scale] duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              scrolled && "scale-92"
            )}
            to="/"
          >
            <AdaptiveLogo className="aspect-auto h-7 w-35 md:h-8" />
          </Link>

          {/* Desktop Navigation */}
          {showNavigation ? (
            <div className="absolute left-1/2 hidden -translate-x-1/2 items-center justify-center gap-1 md:flex lg:gap-2">
              {navLinks.map((item) => (
                <Link
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "text-muted-foreground hover:text-foreground"
                  )}
                  key={item.href}
                  to={item.href}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ) : null}

          {/* Desktop Actions */}
          <div className="hidden items-center justify-end gap-2 md:flex">
            <LanguageSwitcher />
            <ThemeToggle />
            {user ? (
              <>
                <Button asChild className="gap-1.5" size="sm" variant="outline">
                  <Link to="/project/submit">
                    <Upload className="h-4 w-4" />
                    {t("common.submitProject")}
                  </Link>
                </Button>
                <UserMenu onSignOut={handleSignOut} user={user} />
              </>
            ) : (
              <Button asChild size="sm">
                <Link to="/user/auth">{t("common.signIn")}</Link>
              </Button>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center justify-end gap-3 md:hidden">
            {user ? (
              <UserMenu onSignOut={handleSignOut} size="mobile" user={user} />
            ) : (
              <Button asChild className="h-11 w-11" size="icon" variant="ghost">
                <Link aria-label={t("common.signIn")} to="/user/auth">
                  <LogIn className="size-6" />
                </Link>
              </Button>
            )}
            {showNavigation ? (
              <Sheet onOpenChange={setOpen} open={open}>
                <SheetTrigger asChild>
                  <Button
                    aria-label={t("navbar.openMenu")}
                    className="h-11 w-11"
                    size="icon"
                    variant="ghost"
                  >
                    <MenuToggleIcon
                      className="size-6"
                      duration={300}
                      open={open}
                    />
                  </Button>
                </SheetTrigger>
                <MobileMenu
                  closeMenu={closeMenu}
                  navLinks={navLinks}
                  onSignOut={handleSignOut}
                  user={user}
                />
              </Sheet>
            ) : null}
          </div>
        </nav>
      </div>
    </header>
  );
}

/**
 * Full-screen mobile menu. Radix Dialog (via Sheet) provides the focus trap,
 * Escape, aria-modal and the page scroll lock.
 */
function MobileMenu({
  closeMenu,
  navLinks,
  onSignOut,
  user,
}: {
  closeMenu: () => void;
  navLinks: NavLink[];
  onSignOut: () => Promise<void>;
  user: CurrentUser | null;
}) {
  const { t } = useTranslation();

  return (
    <SheetContent
      aria-describedby={undefined}
      className={cn(
        // Scrolls on its own (landscape phones are shorter than the menu);
        // overscroll-contain keeps that scroll from chaining to the page.
        "bg-background/95 supports-[backdrop-filter]:bg-background/80 h-dvh gap-0 overflow-y-auto overscroll-contain border-b-0 p-0 shadow-none backdrop-blur-xl"
      )}
      // The built-in close is a 16px target; the bar below has a 44px one.
      showCloseButton={false}
      side="top"
    >
      <div className="flex h-16 items-center justify-between px-4">
        <SheetTitle className="sr-only">{t("navbar.menu")}</SheetTitle>
        <Link className="flex items-center gap-2" onClick={closeMenu} to="/">
          <AdaptiveLogo className="aspect-auto h-7 w-35" />
        </Link>
        <SheetClose asChild>
          <Button
            aria-label={t("navbar.closeMenu")}
            className="h-11 w-11"
            size="icon"
            variant="ghost"
          >
            <MenuToggleIcon className="size-6" duration={300} open />
          </Button>
        </SheetClose>
      </div>

      <div className="flex min-h-[calc(100dvh-4rem)] flex-col justify-between gap-6 p-6 pt-8 pb-10">
        <div className="flex flex-col gap-2">
          {navLinks.map((item) => (
            <Link
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "h-12 justify-start text-lg"
              )}
              key={item.href}
              onClick={closeMenu}
              to={item.href}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t pt-4">
          <div className="flex items-center justify-between px-4">
            <span className="text-muted-foreground text-sm font-medium">
              {t("settings.language")}
            </span>
            <LanguageSwitcher />
          </div>
          <div className="flex items-center justify-between px-4">
            <span className="text-muted-foreground text-sm font-medium">
              {t("settings.theme")}
            </span>
            <ThemeToggle />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {user ? (
            <div className="flex flex-col gap-4 border-t pt-6">
              <Button asChild className="w-full gap-2" size="lg">
                <Link onClick={closeMenu} to="/project/submit">
                  <Upload className="h-4 w-4" />
                  {t("common.submitProject")}
                </Link>
              </Button>

              <div className="flex items-center gap-3">
                <UserAvatar size="md" user={user} />
                <div>
                  <UserDisplayName
                    className="font-medium"
                    name={user.name}
                    role={user.role}
                  />
                  <p className="text-muted-foreground text-sm">{user.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {user.username ? (
                  <Button
                    asChild
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <Link
                      onClick={closeMenu}
                      params={{ username: user.username }}
                      to="/$username"
                    >
                      <User className="mr-2 h-4 w-4" /> {t("common.profile")}
                    </Link>
                  </Button>
                ) : null}
                <Button
                  asChild
                  className="w-full justify-start"
                  variant="outline"
                >
                  <Link onClick={closeMenu} to="/dashboard/posts">
                    <FileText className="mr-2 h-4 w-4" /> {t("common.myPosts")}
                  </Link>
                </Button>
              </div>
              <Button
                className="text-destructive hover:bg-destructive/10 hover:text-destructive w-full justify-start"
                onClick={() => {
                  closeMenu();
                  void onSignOut();
                }}
                variant="outline"
              >
                <LogOut className="mr-2 h-4 w-4" /> {t("common.signOut")}
              </Button>
            </div>
          ) : (
            <Button asChild className="w-full" size="lg">
              <Link onClick={closeMenu} to="/user/auth">
                {t("common.signIn")}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </SheetContent>
  );
}
