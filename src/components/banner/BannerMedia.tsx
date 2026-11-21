"use client";

import React, { useState } from "react";
import Image, { type ImageLoaderProps } from "next/image";
import { SanityBannerSlide } from "@/app/api/banners/route";

export interface BannerMediaProps {
  slide: SanityBannerSlide;
  isDesktop: boolean;
  isFullBleed?: boolean;
  priority?: boolean;
  className?: string;
}

const FALLBACK_IMAGE = "/assets/hero-dish-clean.webp";

// Sanity already optimizes images at its CDN. Resize there instead of making a
// second cold image-optimizer request through the application server.
function sanityBannerLoader({ src, width, quality }: ImageLoaderProps) {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality || 75));
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "max");
  return url.toString();
}

export default function BannerMedia({
  slide,
  isDesktop,
  isFullBleed = false,
  priority = false,
  className = "",
}: BannerMediaProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>(() => {
    if (isDesktop) {
      return slide.imageUrl || FALLBACK_IMAGE;
    }
    return slide.mobileImageUrl || slide.imageUrl || FALLBACK_IMAGE;
  });

  const imageLoading = priority ? { preload: true } : { loading: "lazy" as const };
  const imageLoader = imgSrc.startsWith("https://cdn.sanity.io/") ? sanityBannerLoader : undefined;
  const blendMode = slide.imageBlendMode || "feather";
  const isVideo = slide.mediaType === "video" && !videoFailed;

  // Resolve video URL: desktop uses desktop URL first, mobile uses mobile URL first
  const videoSrc = isDesktop
    ? slide.videoUrl || slide.mobileVideoUrl
    : slide.mobileVideoUrl || slide.videoUrl;

  // ---------------------------------------------------------------------------
  // VIDEO RENDERING
  // ---------------------------------------------------------------------------
  if (isVideo && videoSrc) {
    if (isDesktop) {
      // DESKTOP VIDEO
      if (isFullBleed) {
        return (
          <div className={`relative w-full h-full overflow-hidden ${className}`}>
            <video
              src={videoSrc}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          </div>
        );
      }

      // Desktop Split Video
      return (
        <div className={`relative w-full h-full flex items-center justify-center lg:justify-end ${className}`}>
          <div className="relative w-full max-w-[560px] h-[240px] sm:h-[280px] lg:h-[320px] 2xl:h-[350px] rounded-2xl lg:rounded-3xl overflow-hidden shadow-2xl border border-white/10 bg-black/40">
            <video
              src={videoSrc}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-cover object-center group-hover:scale-102 transition-transform duration-500"
            />
          </div>
        </div>
      );
    }

    // MOBILE VIDEO
    if (isFullBleed) {
      return (
        <div className={`relative w-full h-full overflow-hidden rounded-[28px] ${className}`}>
          <video
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        </div>
      );
    }

    // Mobile Split Video
    return (
      <div className={`relative w-full h-full min-w-0 max-h-[150px] flex items-center justify-end ${className}`}>
        <div className="relative w-full h-[140px] xs:h-[150px] rounded-xl overflow-hidden shadow-md border border-white/10 bg-black/40">
          <video
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // IMAGE RENDERING - MOBILE
  // ---------------------------------------------------------------------------
  if (!isDesktop) {
    if (isFullBleed) {
      return (
        <div className={`relative w-full h-full overflow-hidden rounded-[28px] ${className}`}>
          <Image
            src={imgSrc}
            alt={slide.title || "Promotional Banner"}
            fill
            {...imageLoading}
            loader={imageLoader}
            sizes="100vw"
            className="object-cover object-center"
            onError={() => setImgSrc(FALLBACK_IMAGE)}
          />
        </div>
      );
    }

    // Mobile Split Image: Clean contained image within the 150px high side panel
    return (
      <div className={`relative w-full h-full min-w-0 max-h-[150px] flex items-center justify-end ${className}`}>
        <div className="relative w-full h-[135px] xs:h-[145px]">
          <Image
            src={imgSrc}
            alt={slide.title || "Offer"}
            fill
            {...imageLoading}
            loader={imageLoader}
            sizes="(max-width: 767px) 45vw, 220px"
            className="object-contain object-center"
            onError={() => setImgSrc(FALLBACK_IMAGE)}
          />
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // IMAGE RENDERING - DESKTOP FULL-BLEED
  // ---------------------------------------------------------------------------
  if (isFullBleed) {
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`}>
        <Image
          src={imgSrc}
          alt={slide.title || "Promotional Banner"}
          fill
          {...imageLoading}
            loader={imageLoader}
          sizes="(max-width: 1280px) 100vw, 1600px"
          className="object-cover object-center group-hover/card:scale-102 transition-transform duration-500"
          onError={() => setImgSrc(FALLBACK_IMAGE)}
        />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // IMAGE RENDERING - DESKTOP SPLIT WITH BLEND MODES
  // ---------------------------------------------------------------------------
  if (blendMode === "ambient") {
    return (
      <div className={`relative w-full h-full flex items-center justify-center ${className}`}>
        <div
          className="absolute inset-0 scale-110 blur-3xl opacity-60 pointer-events-none rounded-3xl"
          style={{
            backgroundImage: `url(${imgSrc})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
        />
        <div className="relative w-full h-full z-10 flex items-center justify-center">
          <Image
            src={imgSrc}
            alt={slide.title || "Offer"}
            fill
            {...imageLoading}
            loader={imageLoader}
            sizes="(max-width: 1024px) 50vw, 720px"
            className="object-contain object-center drop-shadow-[0_16px_28px_rgba(0,0,0,0.4)]"
            onError={() => setImgSrc(FALLBACK_IMAGE)}
          />
        </div>
      </div>
    );
  }

  if (blendMode === "screen") {
    return (
      <div className={`relative w-full h-full flex items-center justify-center ${className}`}>
        <Image
          src={imgSrc}
          alt={slide.title || "Offer"}
          fill
          {...imageLoading}
            loader={imageLoader}
          sizes="(max-width: 1024px) 50vw, 720px"
          className="object-contain object-center mix-blend-screen"
          onError={() => setImgSrc(FALLBACK_IMAGE)}
        />
      </div>
    );
  }

  if (blendMode === "multiply") {
    return (
      <div className={`relative w-full h-full flex items-center justify-center ${className}`}>
        <Image
          src={imgSrc}
          alt={slide.title || "Offer"}
          fill
          {...imageLoading}
            loader={imageLoader}
          sizes="(max-width: 1024px) 50vw, 720px"
          className="object-contain object-center mix-blend-multiply"
          onError={() => setImgSrc(FALLBACK_IMAGE)}
        />
      </div>
    );
  }

  if (blendMode === "framed") {
    return (
      <div className={`relative w-full h-full max-h-[330px] rounded-2xl lg:rounded-3xl overflow-hidden p-2 bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl flex items-center justify-center ${className}`}>
        <div className="relative w-full h-full rounded-xl lg:rounded-2xl overflow-hidden">
          <Image
            src={imgSrc}
            alt={slide.title || "Offer"}
            fill
            {...imageLoading}
            loader={imageLoader}
            sizes="(max-width: 1024px) 50vw, 720px"
            className="object-contain object-center"
            onError={() => setImgSrc(FALLBACK_IMAGE)}
          />
        </div>
      </div>
    );
  }

  if (blendMode === "feather") {
    return (
      <div
        className={`relative w-full h-full max-h-[340px] flex items-center justify-center ${className}`}
        style={{
          maskImage: "radial-gradient(ellipse 95% 88% at center, black 65%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 95% 88% at center, black 65%, transparent 100%)",
        }}
      >
        <Image
          src={imgSrc}
          alt={slide.title || "Offer"}
          fill
          {...imageLoading}
            loader={imageLoader}
          sizes="(max-width: 1024px) 50vw, 720px"
          className="object-contain object-center"
          onError={() => setImgSrc(FALLBACK_IMAGE)}
        />
      </div>
    );
  }

  // Standard crisp "none"
  return (
    <div className={`relative w-full h-full max-h-[330px] rounded-2xl lg:rounded-3xl overflow-hidden shadow-2xl border border-white/10 bg-black/20 flex items-center justify-center ${className}`}>
      <Image
        src={imgSrc}
        alt={slide.title || "Offer"}
        fill
        {...imageLoading}
            loader={imageLoader}
        sizes="(max-width: 1024px) 50vw, 720px"
        className="object-contain object-center"
        onError={() => setImgSrc(FALLBACK_IMAGE)}
      />
    </div>
  );
}
