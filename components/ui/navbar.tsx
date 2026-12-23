import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, FileText, LogIn, LogOut, Upload, User } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { UserAvatar } from "@/components/ui/user-avatar";
import { UserDisplayName } from "@/components/ui/user-display-name";
import { useScroll } from "@/hooks/use-scroll";
import { signOut } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

// Critically damped: the bar settles without overshoot. Duration matches the
// CSS color/blur transition on the same element (duration-350).
const springTransition = {
  type: "spring" as const,
  duration: 0.35,
  bounce: 0,
};

interface UserInfo {
  avatar?: string;
  avatar_url?: string;
  email: string;
  id?: string;
  name: string;
  role?: number | null;
  username?: string;
}

type NavItem =
  | { label: string; href: string; type: "link" }
  | { label: string; action: () => void; type: "button" };

function MobileMenuPortal({
  open,
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  open: boolean;
}) {
  const menuTransition = {
    duration: 0.5,
    ease: [0.16, 1, 0.3, 1] as const,
  };

  const content = (
    <AnimatePresence>
      {open ? (
        <motion.div
          animate={{ opacity: 1 }}
          className={cn(
            // Scrolls on its own (landscape phones are shorter than the menu);
            // overscroll-contain keeps that scroll from chaining to the page.
            "bg-background/95 supports-[backdrop-filter]:bg-background/80 fixed inset-0 z-40 overflow-y-auto overscroll-contain backdrop-blur-xl",
            className
          )}
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          transition={menuTransition}
        >
          <motion.div
            animate={{ y: 0, opacity: 1 }}
            className="min-h-full"
            exit={{ y: -16, opacity: 0 }}
            initial={{ y: -20, opacity: 0 }}
            transition={menuTransition}
          >
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(content, document.body);
}

function NavItem({
  item,
  closeMenu,
}: {
  item: NavItem;
  closeMenu?: () => void;
}) {
  if (item.type === "link") {
    return (
      <Link
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "text-muted-foreground hover:text-foreground"
        )}
        onClick={closeMenu}
        to={item.href}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <button
      className={cn(
        buttonVariants({ variant: "ghost", size: "sm" }),
        "text-muted-foreground hover:text-foreground cursor-pointer"
      )}
      onClick={() => {
        item.action();
        closeMenu?.();
      }}
      type="button"
    >
      {item.label}
    </button>
  );
}

function MobileNavItem({
  item,
  closeMenu,
}: {
  item: NavItem;
  closeMenu: () => void;
}) {
  if (item.type === "link") {
    return (
      <Link
        className={cn(
          buttonVariants({ variant: "ghost", size: "lg" }),
          "h-12 justify-start text-lg"
        )}
        onClick={closeMenu}
        to={item.href}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <button
      className={cn(
        buttonVariants({ variant: "ghost", size: "lg" }),
        "h-12 justify-start text-lg"
      )}
      onClick={() => {
        item.action();
        closeMenu();
      }}
      type="button"
    >
      {item.label}
    </button>
  );
}

function UserMenu({
  user,
  userIsLoggedIn,
  onSignOut,
  onProfile,
  size = "desktop",
  onClose,
}: {
  user: UserInfo;
  userIsLoggedIn: boolean;
  onSignOut: () => void;
  onProfile: () => void;
  size?: "desktop" | "mobile";
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  const safeUser = {
    ...user,
    avatar: user.avatar_url || user.avatar || "/placeholder.svg",
  };

  if (!userIsLoggedIn) {
    if (size === "mobile") {
      return (
        <Button asChild className="h-11 w-11" size="icon" variant="ghost">
          <Link
            aria-label={t("common.signIn")}
            onClick={onClose}
            to="/user/auth"
          >
            <LogIn className="size-6" />
          </Link>
        </Button>
      );
    }

    return (
      <Button asChild size="sm">
        <Link onClick={onClose} to="/user/auth">
          {t("common.signIn")}
        </Link>
      </Button>
    );
  }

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
          <UserAvatar size="md" user={safeUser} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="flex items-center justify-start gap-2 p-2">
          <div className="flex flex-col space-y-1 leading-none">
            <UserDisplayName
              className="font-medium"
              name={safeUser.name}
              role={safeUser.role}
            />
            <p className="text-muted-foreground w-[200px] truncate text-sm">
              {safeUser.email}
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
        <DropdownMenuItem
          onClick={() => {
            onProfile();
            onClose?.();
          }}
        >
          <User className="mr-2 h-4 w-4" />
          <span>{t("common.profile")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link className="flex items-center" to="/dashboard/posts">
            <FileText className="mr-2 h-4 w-4" />
            <span>{t("common.myPosts")}</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            onSignOut();
            onClose?.();
          }}
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>{t("common.signOut")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface NavbarProps {
  isLoggedIn?: boolean;
  onProfile?: () => void;
  onSignOut?: () => void;
  showBackButton?: boolean;
  showNavigation?: boolean;
  user?: UserInfo;
}

export function Navbar({
  showBackButton = false,
  showNavigation = false,
  isLoggedIn,
  user,
  onSignOut,
  onProfile,
}: NavbarProps) {
  const [open, setOpen] = useState(false);
  const scrolled = useScroll(10);
  const reduceMotion = useReducedMotion();
  const barTransition = reduceMotion ? { duration: 0 } : springTransition;
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const safeUser = user
    ? {
        ...user,
        avatar: user.avatar_url || user.avatar || "/placeholder.svg",
      }
    : { name: "User", email: "", avatar: "/placeholder.svg" };

  const userIsLoggedIn = Boolean(isLoggedIn);

  const handleSignOut = async () => {
    if (onSignOut) {
      onSignOut();
    } else {
      try {
        const { error } = await signOut();
        if (error) {
          toast.error(t("toast.signOutError"));
          return;
        }
        toast.success(t("toast.signOutSuccess"));
        await router.invalidate();
        router.navigate({ to: "/" });
      } catch {
        toast.error(t("toast.generalError"));
      }
    }
  };

  const handleProfile = () => {
    if (onProfile) {
      onProfile();
    } else if (safeUser.username) {
      router.navigate({ to: `/${safeUser.username}` });
    }
  };

  const navItems: NavItem[] = [
    { label: t("navbar.home"), href: "/", type: "link" },
    { label: t("navbar.projects"), href: "/project/list", type: "link" },
    { label: t("navbar.blogs"), href: "/blog", type: "link" },
    { label: t("navbar.events"), href: "/event/list", type: "link" },
  ];

  return (
    <header className="fixed top-0 z-50 w-full">
      {/* The width change (full bleed → max-w-7xl) and the 16px drop are layout
          animations: Motion runs them as transforms, so the bar and its content
          move together instead of snapping. Colors, border, shadow and blur
          follow with a CSS transition of the same length. */}
      <motion.div
        animate={{ borderRadius: scrolled ? 16 : 0 }}
        className={cn(
          "mx-auto w-full border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          scrolled
            ? "border-border bg-background/80 md:border-border/50 md:bg-background/80 mt-4 backdrop-blur-md md:max-w-7xl md:shadow-md md:backdrop-blur-xl"
            : "border-transparent bg-transparent"
        )}
        initial={false}
        layout
        transition={barTransition}
      >
        <motion.nav
          className="relative flex h-16 items-center justify-between px-4 md:px-6"
          layout
          transition={barTransition}
        >
          {/* Brand */}
          <motion.div
            animate={{ scale: scrolled ? 0.92 : 1 }}
            className="flex origin-left items-center justify-start gap-3"
            initial={false}
            layout="position"
            transition={barTransition}
          >
            {showBackButton ? (
              <Link to="/">
                <Button className="hover:shadow-none" size="sm" variant="ghost">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link className="flex items-center gap-2" to="/">
                <AdaptiveLogo className="aspect-auto h-7 w-35 md:h-8" />
              </Link>
            )}
          </motion.div>

          {/* Desktop Navigation */}
          {showNavigation ? (
            <motion.div
              className="absolute left-1/2 hidden -translate-x-1/2 items-center justify-center gap-1 md:flex lg:gap-2"
              layout="position"
              transition={barTransition}
            >
              {navItems.map((item) => (
                <NavItem
                  item={item}
                  key={item.type === "link" ? item.href : `nav-${item.label}`}
                />
              ))}
            </motion.div>
          ) : null}

          {/* Desktop Actions */}
          <motion.div
            className="hidden items-center justify-end gap-2 md:flex"
            layout="position"
            transition={barTransition}
          >
            <LanguageSwitcher />
            <ThemeToggle />
            {userIsLoggedIn ? (
              <>
                <Link to="/project/submit">
                  <Button className="gap-1.5" size="sm" variant="outline">
                    <Upload className="h-4 w-4" />
                    {t("common.submitProject")}
                  </Button>
                </Link>
                <UserMenu
                  onProfile={handleProfile}
                  onSignOut={handleSignOut}
                  user={safeUser}
                  userIsLoggedIn={userIsLoggedIn}
                />
              </>
            ) : (
              <Button asChild size="sm">
                <Link to="/user/auth">{t("common.signIn")}</Link>
              </Button>
            )}
          </motion.div>

          {/* Mobile Actions */}
          <div className="flex items-center justify-end gap-3 md:hidden">
            <UserMenu
              onProfile={handleProfile}
              onSignOut={handleSignOut}
              size="mobile"
              user={safeUser}
              userIsLoggedIn={userIsLoggedIn}
            />
            {/* The mobile menu only exists with showNavigation; without it
                the toggle would just lock body scroll. */}
            {showNavigation ? (
              <Button
                aria-label={open ? "Close menu" : "Open menu"}
                className="relative z-50 h-11 w-11"
                onClick={() => setOpen(!open)}
                size="icon"
                variant="ghost"
              >
                <MenuToggleIcon className="size-6" duration={300} open={open} />
              </Button>
            ) : null}
          </div>
        </motion.nav>
      </motion.div>

      {/* Mobile Menu */}
      {showNavigation ? (
        <MobileMenuPortal open={open}>
          <div className="flex min-h-dvh flex-col justify-between gap-6 p-6 pt-24 pb-10">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <MobileNavItem
                  closeMenu={() => setOpen(false)}
                  item={item}
                  key={item.type === "link" ? item.href : `nav-${item.label}`}
                />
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
              {userIsLoggedIn ? (
                <div className="flex flex-col gap-4 border-t pt-6">
                  <Link onClick={() => setOpen(false)} to="/project/submit">
                    <Button className="w-full gap-2" size="lg">
                      <Upload className="h-4 w-4" />
                      {t("common.submitProject")}
                    </Button>
                  </Link>

                  <div className="flex items-center gap-3">
                    <UserAvatar size="md" user={safeUser} />
                    <div>
                      <UserDisplayName
                        className="font-medium"
                        name={safeUser.name}
                        role={safeUser.role}
                      />
                      <p className="text-muted-foreground text-sm">
                        {safeUser.email}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      className="w-full justify-start"
                      onClick={() => {
                        handleProfile();
                        setOpen(false);
                      }}
                      variant="outline"
                    >
                      <User className="mr-2 h-4 w-4" /> {t("common.profile")}
                    </Button>
                    <Button
                      asChild
                      className="w-full justify-start"
                      variant="outline"
                    >
                      <Link
                        onClick={() => setOpen(false)}
                        to="/dashboard/posts"
                      >
                        <FileText className="mr-2 h-4 w-4" />{" "}
                        {t("common.myPosts")}
                      </Link>
                    </Button>
                  </div>
                  <Button
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive w-full justify-start"
                    onClick={() => {
                      handleSignOut();
                      setOpen(false);
                    }}
                    variant="outline"
                  >
                    <LogOut className="mr-2 h-4 w-4" /> {t("common.signOut")}
                  </Button>
                </div>
              ) : (
                <Button asChild className="w-full" size="lg">
                  <Link onClick={() => setOpen(false)} to="/user/auth">
                    {t("common.signIn")}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </MobileMenuPortal>
      ) : null}
    </header>
  );
}
