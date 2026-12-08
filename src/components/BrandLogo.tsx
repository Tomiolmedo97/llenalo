"use client";

import { BrandId } from "@/lib/fuel-types";

interface BrandLogoProps {
  brand: BrandId;
  size?: "xs" | "sm" | "md" | "lg";
}

const LOGO_ASSETS: Record<
  BrandId,
  { src: string; alt: string; padding: string; imgClass: string }
> = {
  YPF: {
    src: "/logos/ypf.svg",
    alt: "YPF",
    padding: "px-2 py-1.5",
    imgClass: "max-h-full max-w-full object-contain",
  },
  SHELL: {
    src: "/logos/shell.svg",
    alt: "Shell",
    padding: "p-1.5",
    imgClass: "max-h-full max-w-full object-contain",
  },
  AXION: {
    src: "/logos/axion.png",
    alt: "Axion Energy",
    padding: "px-1.5 py-1",
    imgClass: "max-h-full max-w-full object-contain",
  },
  PUMA: {
    src: "/logos/puma.svg",
    alt: "Puma Energy",
    padding: "px-1.5 py-1.5",
    imgClass: "max-h-full max-w-full object-contain",
  },
};

export function BrandLogo({ brand, size = "md" }: BrandLogoProps) {
  const asset = LOGO_ASSETS[brand];

  const containerDims =
    size === "xs"
      ? "h-7 w-11 rounded-lg"
      : size === "sm"
      ? "h-8 w-14 rounded-[10px]"
      : size === "lg"
      ? "h-12 w-[72px] rounded-2xl"
      : "h-10 w-16 rounded-xl";

  return (
    <div
      className={`${containerDims} ${asset.padding} inline-flex shrink-0 items-center justify-center overflow-hidden bg-white ring-1 ring-inset ring-black/[0.08] shadow-[0_1px_3px_rgba(14,16,19,0.07)]`}
      aria-label={asset.alt}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset.src}
        alt={asset.alt}
        className={asset.imgClass}
        loading="eager"
        decoding="async"
      />
    </div>
  );
}
