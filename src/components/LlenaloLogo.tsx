"use client";

interface LlenaloLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  showDomain?: boolean;
}

export function LlenaloLogo({
  size = "md",
  showWordmark = true,
  showDomain = false,
}: LlenaloLogoProps) {
  const iconDims =
    size === "sm"
      ? "h-7 w-7"
      : size === "lg"
      ? "h-11 w-11"
      : "h-8 w-8";

  const wordmarkSize =
    size === "sm"
      ? "text-sm"
      : size === "lg"
      ? "text-xl"
      : "text-lg sm:text-[19px]";

  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="10" fill="#121417" />
        <path
          d="M14.5 39.5A18.5 18.5 0 1 1 49.5 39.5"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M14.5 39.5A18.5 18.5 0 1 1 49.5 39.5"
          stroke="#146C43"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M32 36L45 24.5"
          stroke="#FFFFFF"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <circle cx="32" cy="36" r="4.2" fill="#FFFFFF" />
        <circle cx="32" cy="36" r="1.7" fill="#121417" />
        <path
          d="M32 42.2C32 42.2 26.8 47.4 26.8 50.6C26.8 53.5 29.1 55.8 32 55.8C34.9 55.8 37.2 53.5 37.2 50.6C37.2 47.4 32 42.2 32 42.2Z"
          fill="#2EB67D"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`${wordmarkSize} font-display font-bold tracking-[-0.02em] text-ink`}
          >
            Llenalo<span className="text-accent">.</span>
          </span>
          {showDomain && (
            <span className="mt-0.5 font-mono text-[10px] font-medium text-ink-muted">
              llenalo-ar.vercel.app
            </span>
          )}
        </div>
      )}
    </div>
  );
}
