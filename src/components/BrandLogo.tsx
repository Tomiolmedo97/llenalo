"use client";

import { BrandId } from "@/lib/fuel-types";

interface BrandLogoProps {
  brand: BrandId;
  size?: "xs" | "sm" | "md" | "lg";
}

const LOGO_ASSETS: Record<
  BrandId,
  { src: string; alt: string; padding: string }
> = {
  YPF: {
    src: "/logos/ypf.svg",
    alt: "YPF",
    padding: "px-2 py-1",
  },
  SHELL: {
    src: "/logos/shell.svg",
    alt: "Shell",
    padding: "p-1",
  },
  AXION: {
    src: "/logos/axion.png",
    alt: "Axion Energy",
    padding: "px-1.5 py-1",
  },
  PUMA: {
    src: "/logos/puma.svg",
    alt: "Puma Energy",
    padding: "px-1.5 py-1",
  },
};

export function BrandLogo({ brand, size = "md" }: BrandLogoProps) {
  const asset = LOGO_ASSETS[brand];

  const containerDims =
    size === "xs"
      ? "h-6 w-11 rounded-[3px]"
      : size === "sm"
      ? "h-7 w-13 rounded-[4px]"
      : size === "lg"
      ? "h-11 w-[70px] rounded-[4px]"
      : "h-9 w-15 rounded-[4px]";

  return (
    <div
      className={`${containerDims} ${asset.padding} inline-flex shrink-0 items-center justify-center overflow-hidden border border-line bg-surface`}
      aria-label={asset.alt}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset.src}
        alt={asset.alt}
        className="max-h-full max-w-full object-contain"
        loading="eager"
        decoding="async"
      />
    </div>
  );
}
