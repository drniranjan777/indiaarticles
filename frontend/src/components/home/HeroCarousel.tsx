'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PublishedListItem } from '@/lib/public-api';
import { categoryColor } from '@/lib/categories';
import { shortDate } from '@/lib/format';
import { Thumb, ChevronLeft, ChevronRight, ClockIcon } from './ui';

export function HeroCarousel({
  locale,
  slides,
  minReadLabel,
  placeholder,
}: {
  locale: string;
  slides: PublishedListItem[];
  minReadLabel: string;
  placeholder: string;
}) {
  const [i, setI] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => setI((v) => (v + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count]);

  if (count === 0) {
    return (
      <div className="relative h-[340px] overflow-hidden rounded-lg sm:h-[380px]">
        <Thumb slug="india-news" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-0 p-5">
          <span className="rounded-sm bg-crimson px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
            Top Story
          </span>
          <h2 className="mt-2 max-w-lg font-serif text-2xl font-bold text-white">{placeholder}</h2>
        </div>
      </div>
    );
  }

  const go = (n: number) => setI((n + count) % count);
  const s = slides[i];

  return (
    <div className="relative h-[340px] overflow-hidden rounded-lg sm:h-[380px]">
      {slides.map((slide, idx) => (
        <div
          key={slide.slug}
          className={`absolute inset-0 transition-opacity duration-500 ${idx === i ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden={idx !== i}
        >
          <Thumb imageUrl={slide.imageUrl} slug={slide.categorySlug} alt={slide.headline} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute bottom-0 w-full p-5">
            <div className="flex items-center gap-2">
              <span
                className="rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
                style={{ backgroundColor: categoryColor(slide.categorySlug) }}
              >
                {slide.category}
              </span>
              {slide.isMock && (
                <span className="rounded-sm bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold uppercase text-black">
                  Sample
                </span>
              )}
            </div>
            <Link href={`/${locale}/article/${slide.slug}`}>
              <h2 className="mt-2 max-w-xl font-serif text-2xl font-bold leading-snug text-white hover:underline sm:text-3xl">
                {slide.headline}
              </h2>
            </Link>
            {slide.summary && (
              <p className="mt-2 hidden max-w-xl text-sm text-white/80 sm:line-clamp-2">{slide.summary}</p>
            )}
            <div className="mt-2 flex items-center gap-3 text-xs text-white/70">
              {slide.readingTime && (
                <span className="inline-flex items-center gap-1">
                  <ClockIcon /> {slide.readingTime} {minReadLabel}
                </span>
              )}
              {shortDate(slide.publishedAt) && <span>{shortDate(slide.publishedAt)}</span>}
            </div>
          </div>
        </div>
      ))}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(i - 1)}
            aria-label="Previous"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-1.5 text-white hover:bg-black/60"
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => go(i + 1)}
            aria-label="Next"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-1.5 text-white hover:bg-black/60"
          >
            <ChevronRight />
          </button>
          <div className="absolute bottom-3 right-4 flex gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => go(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-5 bg-white' : 'w-1.5 bg-white/50'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
