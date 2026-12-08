"use client";

import { BrandId } from "@/lib/fuel-types";

interface BrandLogoProps {
  brand: BrandId;
  size?: "xs" | "sm" | "md" | "lg";
}

export function BrandLogo({ brand, size = "md" }: BrandLogoProps) {
  const dims =
    size === "xs"
      ? "h-6 w-6 rounded-lg text-[9px]"
      : size === "sm"
      ? "h-8 w-8 rounded-[10px] text-[10px]"
      : size === "lg"
      ? "h-12 w-12 rounded-2xl text-[13px]"
      : "h-10 w-10 rounded-xl text-[11px]";

  if (brand === "YPF") {
    return (
      <div
        className={`${dims} relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B66C3] to-[#00448E] font-extrabold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(0,82,165,0.28)]`}
        aria-label="YPF"
      >
        <span className="relative z-10">YPF</span>
      </div>
    );
  }

  if (brand === "SHELL") {
    const svgSize =
      size === "xs"
        ? "h-3.5 w-3.5"
        : size === "sm"
        ? "h-4 w-4"
        : size === "lg"
        ? "h-6 w-6"
        : "h-5 w-5";

    return (
      <div
        className={`${dims} relative inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#FFD92E] to-[#F5B800] ring-1 ring-inset ring-[#DD1D21]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_2px_6px_rgba(221,29,33,0.18)]`}
        aria-label="Shell"
      >
        <svg viewBox="0 0 24 24" className={svgSize} fill="none">
          <path
            d="M12 3.2C7 3.2 3.2 7.2 3.2 12.1c0 2.8 1.2 5 3.3 6.3l1.1 1.7h8.8l1.1-1.7c2.1-1.3 3.3-3.5 3.3-6.3C20.8 7.2 17 3.2 12 3.2Z"
            fill="#FBCE07"
            stroke="#DD1D21"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M12 4.8V18.8M8.7 5.7L10.5 18.8M15.3 5.7L13.5 18.8M6 8.6L9.2 18.8M18 8.6L14.8 18.8"
            stroke="#DD1D21"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (brand === "AXION") {
    return (
      <div
        className={`${dims} relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#E00B7E] to-[#A60059] font-extrabold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(200,0,110,0.28)]`}
        aria-label="Axion Energy"
      >
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
          <path
            d="M12 3.5L19.5 19.5H15.6L14.1 16H9.9L8.4 19.5H4.5L12 3.5Z"
            fill="currentColor"
          />
          <path d="M12 8.9L10.9 12.8H13.1L12 8.9Z" fill="#C8006E" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${dims} relative inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#008F3C] to-[#006128] font-extrabold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_2px_6px_rgba(0,122,51,0.28)]`}
      aria-label="Puma Energy"
    >
      <span className="relative z-10 tracking-tighter">PM</span>
      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#F01E3C] ring-[1.5px] ring-white/90" />
    </div>
  );
}
