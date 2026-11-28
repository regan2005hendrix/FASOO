"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { HomepageVideo } from '@/lib/homepageVideo';

export function HomepageVideoBanner({ banner, isDesktop, heading }: { banner: HomepageVideo | null; isDesktop: boolean; heading?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoadMobileVideo, setShouldLoadMobileVideo] = useState(false);

  const isImage = banner?.mediaType === 'image';
  const imageSrc = isDesktop ? banner?.desktopImageUrl || banner?.mobileImageUrl : banner?.mobileImageUrl || banner?.desktopImageUrl;
  const src = isDesktop ? banner?.desktopVideoUrl || banner?.mobileVideoUrl : banner?.mobileVideoUrl || banner?.desktopVideoUrl;
  const poster = isDesktop ? banner?.desktopPosterUrl || banner?.mobilePosterUrl : banner?.mobilePosterUrl || banner?.desktopPosterUrl;

  useEffect(() => {
    if (isDesktop || isImage || !src || shouldLoadMobileVideo) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoadMobileVideo(true);
          observer.disconnect();
        }
      },
      { rootMargin: '150px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isDesktop, isImage, src, shouldLoadMobileVideo]);

  if (!banner || (isImage ? !imageSrc : !src)) return null;

  const below = banner.textPlacement === 'below';
  const hasText = banner.headline || banner.subtitle || (banner.ctaText && banner.ctaLink);
  const text = hasText ? (
    <div data-banner-text={below ? 'below' : 'inside'} className={below
      ? 'px-1 pt-4 sm:pt-6 text-[#0A1068]'
      : 'absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/80 via-black/10 to-transparent p-6 sm:p-10 text-white'}>
      {banner.headline && <h3 className="max-w-2xl text-2xl sm:text-4xl font-black leading-tight">{banner.headline}</h3>}
      {banner.subtitle && <p className="mt-2 max-w-xl text-sm sm:text-lg">{banner.subtitle}</p>}
      {banner.ctaText && banner.ctaLink && <Link href={banner.ctaLink} className="mt-4 inline-block w-fit rounded-xl bg-[#CCFF00] px-5 py-3 text-sm font-extrabold text-[#0A1068]">{banner.ctaText}</Link>}
    </div>
  ) : null;

  const renderVideo = isDesktop || shouldLoadMobileVideo;

  return (
    <section className={isDesktop ? 'mt-6 px-6' : 'mt-4 px-3.5'} aria-label={banner.title}>
      {heading && <h2 className="mb-3 text-xl font-black text-[#0A1068]">{heading}</h2>}
      <div ref={containerRef} data-banner-frame className={`relative isolate overflow-hidden rounded-3xl bg-[#0A1068] shadow-sm ${isDesktop ? 'aspect-video' : 'aspect-square'}`}
        style={{borderWidth: banner.borderWidth || 0, borderStyle: 'solid', borderColor: banner.borderColor || '#0A1068'}}>
        {isImage && imageSrc ? (
          <Image src={imageSrc} alt={banner.title} fill sizes={isDesktop ? '100vw' : '(max-width: 767px) calc(100vw - 28px), 430px'} className="object-cover" />
        ) : renderVideo ? (
          <video key={src} src={src || undefined} poster={poster || undefined} autoPlay muted loop playsInline preload={isDesktop ? 'metadata' : 'none'}
            aria-label={banner.title} className="absolute inset-0 h-full w-full object-cover" />
        ) : poster ? (
          <Image src={poster} alt={banner.title} fill sizes="(max-width: 767px) calc(100vw - 28px), 430px" className="object-cover" />
        ) : null}
        {!below && text}
      </div>
      {below && text}
    </section>
  );
}
