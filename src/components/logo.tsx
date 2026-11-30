import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

type LogoProps = {
  className?: string;
  variant?: "default" | "inverse";
  size?: "nav" | "lg";
};

/** Circular YBA emblem + clean geometric wordmark (Shot-3 inspired monochrome lockup). */
export function Logo({
  className = "",
  variant = "default",
  size = "nav",
}: LogoProps) {
  const isInverse = variant === "inverse";
  const isLarge = size === "lg";

  return (
    <Link
      href="/"
      className={`group inline-flex min-w-0 max-w-full items-center ${
        isLarge ? "gap-3.5" : "gap-2.5"
      } ${className}`}
      aria-label={`${site.name} home`}
    >
      <span
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border transition duration-300 group-hover:scale-[1.04] ${
          isInverse
            ? "border-white/20 bg-white"
            : "border-neutral-200 bg-white"
        } ${isLarge ? "size-12 md:size-14" : "size-9 sm:size-10"}`}
      >
        <Image
          src="/brand/yba-logo.png"
          alt=""
          width={isLarge ? 96 : 64}
          height={isLarge ? 96 : 64}
          className="size-full object-cover"
          priority={size === "nav"}
          quality={100}
        />
      </span>
      <span className="flex min-w-0 flex-col">
        <span
          className={`truncate font-sans font-semibold uppercase tracking-[0.14em] transition group-hover:opacity-75 ${
            isInverse ? "text-white" : "text-ink"
          } ${
            isLarge
              ? "text-xl sm:text-2xl"
              : "text-[13px] leading-none sm:text-[14px]"
          }`}
        >
          Yas Beauty
        </span>
        <span
          className={`truncate font-serif italic tracking-[0.04em] ${
            isInverse ? "text-neutral-400" : "text-muted"
          } ${isLarge ? "mt-0.5 text-sm" : "mt-0.5 text-[11px] leading-none"}`}
        >
          Allure · Abuja
        </span>
      </span>
    </Link>
  );
}
