import { Image } from "@unpic/react";

interface AdaptiveLogoProps {
  alt?: string;
  className?: string;
}

export function AdaptiveLogo({
  className = "h-7 w-auto md:h-8",
  alt = "VibeDev ID Logo",
}: AdaptiveLogoProps) {
  return (
    <div className="relative">
      {/* Light mode logo - visible in light mode, hidden in dark mode */}
      <Image
        alt={alt}
        className={`${className} block transition-opacity duration-300 dark:hidden`}
        height={120}
        src="/vibedevid_final_black.svg"
        width={704}
      />

      {/* Dark mode logo - hidden in light mode, visible in dark mode */}
      <Image
        alt={alt}
        aria-hidden="true"
        className={`${className} hidden transition-opacity duration-300 dark:block`}
        height={120}
        src="/vibedevid_final_white.svg"
        width={704}
      />
    </div>
  );
}
