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
      ? "h-7 w-7"
      : size === "lg"
      ? "h-10 w-10"
      : "h-8 w-8";

  const wordmarkSize =
    size === "sm"
      ? "text-sm"
      : size === "lg"
      ? "text-xl"
      : "text-[17px] sm:text-[18px]";

  const isDark = tone === "dark";

  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="10"
          fill={isDark ? "#1D1D1D" : "#121212"}
        />
        {isDark && (
          <rect
            x="1"
            y="1"
            width="62"
            height="62"
            rx="9"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="2"
          />
        )}
        <path
          d="M14.5 39.5A18.5 18.5 0 1 1 49.5 39.5"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M14.5 39.5A18.5 18.5 0 1 1 49.5 39.5"
          stroke="#FF5100"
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
        <circle cx="32" cy="36" r="1.7" fill="#121212" />
        <path
          d="M32 42.2C32 42.2 26.8 47.4 26.8 50.6C26.8 53.5 29.1 55.8 32 55.8C34.9 55.8 37.2 53.5 37.2 50.6C37.2 47.4 32 42.2 32 42.2Z"
          fill="#FF5100"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`${wordmarkSize} font-semibold tracking-[-0.03em] ${
              isDark ? "text-surface" : "text-ink"
            }`}
          >
            Llenalo<span className="text-signal">.</span>
          </span>
          {showDomain && (
            <span
              className={`mt-0.5 font-mono text-[10px] ${
                isDark ? "text-surface/55" : "text-ink-muted"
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
