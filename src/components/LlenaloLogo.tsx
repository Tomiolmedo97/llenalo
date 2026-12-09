"use client";

interface LlenaloLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  showDomain?: boolean;
  tone?: "light" | "dark";
}

export function LlenaloLogo({
  size = "md",
  showWordmark = true,
  showDomain = false,
  tone = "light",
}: LlenaloLogoProps) {
  const iconDims =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-12 w-12"
      : "h-9 w-9 sm:h-10 sm:w-10";

  const wordmarkSize =
    size === "sm"
      ? "text-sm"
      : size === "lg"
      ? "text-xl"
      : "text-[18px] sm:text-[19px]";

  const isDark = tone === "dark";

  return (
    <div className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logos/llenalo-mark.png"
        alt="Llenalo"
        className={`${iconDims} shrink-0 object-contain`}
        loading="eager"
        decoding="async"
      />

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display ${wordmarkSize} font-semibold tracking-[-0.025em] ${
              isDark ? "text-ink-on-dark" : "text-ink"
            }`}
          >
            Llenalo
          </span>
          {showDomain && (
            <span
              className={`mt-0.5 font-mono text-[10px] ${
                isDark ? "text-ink-on-dark-muted" : "text-ink-muted"
              }`}
            >
              llenalo-ar.vercel.app
            </span>
          )}
        </div>
      )}
    </div>
  );
}
