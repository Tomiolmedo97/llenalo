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
      : "h-9 w-9";

  const wordmarkSize =
    size === "sm"
      ? "text-sm"
      : size === "lg"
      ? "text-xl"
      : "text-[17px] sm:text-[19px]";

  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDims} shrink-0 drop-shadow-[0_2px_8px_rgba(14,16,19,0.22)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="llenalo-nav-bg"
            x1="6"
            y1="4"
            x2="58"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#191D23" />
            <stop offset="100%" stopColor="#0B0D10" />
          </linearGradient>
          <linearGradient
            id="llenalo-nav-arc"
            x1="14"
            y1="38"
            x2="52"
            y2="20"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="52%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#llenalo-nav-bg)" />
        <rect
          x="1.25"
          y="1.25"
          width="61.5"
          height="61.5"
          rx="14.75"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1.5"
        />
        <path
          d="M14.5 39.5A18.5 18.5 0 1 1 49.5 39.5"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M14.5 39.5A18.5 18.5 0 1 1 49.5 39.5"
          stroke="url(#llenalo-nav-arc)"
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
        <circle cx="32" cy="36" r="1.7" fill="#0E1013" />
        <path
          d="M32 42.2C32 42.2 26.8 47.4 26.8 50.6C26.8 53.5 29.1 55.8 32 55.8C34.9 55.8 37.2 53.5 37.2 50.6C37.2 47.4 32 42.2 32 42.2Z"
          fill="#10B981"
        />
        <path
          d="M30.2 50.2C30.2 49.1 30.9 47.8 31.8 46.8"
          stroke="#A7F3D0"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`${wordmarkSize} font-extrabold tracking-[-0.035em] text-[#0E1013]`}
          >
            Llenalo<span className="text-emerald-500">.</span>
          </span>
          {showDomain && (
            <span className="mt-0.5 font-mono text-[10px] font-medium text-[#7A828F]">
              llenalo-ar.vercel.app
            </span>
          )}
        </div>
      )}
    </div>
  );
}
