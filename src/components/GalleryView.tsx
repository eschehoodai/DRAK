/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Screen } from '../types';
import {
  Camera,
  ZoomIn,
  X,
  Calendar,
  Shield,
  UtensilsCrossed,
  Users,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  GALLERY_CATEGORIES,
  GALLERY_IMAGES,
  GalleryCategoryId,
  GalleryImage,
} from '../data/galleryData';

interface GalleryViewProps {
  onNavigate: (screen: Screen) => void;
}

const CATEGORY_ICONS: Record<GalleryCategoryId, React.ComponentType<{ className?: string }>> = {
  ambiente: Shield,
  speisen: UtensilsCrossed,
  momente: Users,
};

function GildedCorners() {
  return (
    <>
      <div className="gilded-corner gilded-corner-tl" />
      <div className="gilded-corner gilded-corner-tr" />
      <div className="gilded-corner gilded-corner-bl" />
      <div className="gilded-corner gilded-corner-br" />
    </>
  );
}

interface GalleryCardProps {
  image: GalleryImage;
  isPriority: boolean;
  onSelect: (id: string) => void;
}

function GalleryCard({ image, isPriority, onSelect }: GalleryCardProps) {
  return (
    <figure className="group relative flex flex-col overflow-hidden border border-gold-secondary/30 bg-tavern-dark/95 transition-all duration-300 hover:border-gold-primary">
      <GildedCorners />

      <button
        type="button"
        id={`gallery-item-${image.id}`}
        onClick={() => onSelect(image.id)}
        aria-label={`${image.title} in voller Größe ansehen`}
        className="flex flex-1 flex-col text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-primary"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-gold-secondary/20 bg-void-black">
          <img
            src={image.src}
            alt={image.alt}
            title={image.title}
            width={image.width}
            height={image.height}
            loading={isPriority ? 'eager' : 'lazy'}
            decoding="async"
            className={`h-full w-full object-cover opacity-95 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100 ${
              image.objectPosition || 'object-center'
            }`}
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-void-black/60 to-transparent" />

          <div className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center border border-gold-primary bg-void-black/85 text-gold-primary opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <ZoomIn className="h-4 w-4" />
          </div>
        </div>

        <figcaption className="flex flex-1 flex-col justify-between p-5">
          <div>
            <h3 className="font-cinzel text-sm font-bold uppercase tracking-wider text-gold-bright transition-colors group-hover:text-gold-primary md:text-base">
              {image.title}
            </h3>
            <p className="mt-2 font-serif text-xs leading-relaxed text-cream-parchment/80">
              {image.caption}
            </p>
          </div>
        </figcaption>
      </button>
    </figure>
  );
}

export default function GalleryView({ onNavigate }: GalleryViewProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | GalleryCategoryId>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visibleImages = useMemo(
    () =>
      activeCategory === 'all'
        ? GALLERY_IMAGES
        : GALLERY_IMAGES.filter((img) => img.category === activeCategory),
    [activeCategory]
  );

  const selectedIndex = useMemo(
    () => (selectedId ? visibleImages.findIndex((img) => img.id === selectedId) : -1),
    [visibleImages, selectedId]
  );

  const selectedImage = selectedIndex >= 0 ? visibleImages[selectedIndex] : null;

  const selectedCategoryLabel = useMemo(() => {
    if (!selectedImage) return '';
    return GALLERY_CATEGORIES.find((cat) => cat.id === selectedImage.category)?.label ?? '';
  }, [selectedImage]);

  const displayedCategories = useMemo(
    () =>
      activeCategory === 'all'
        ? GALLERY_CATEGORIES
        : GALLERY_CATEGORIES.filter((cat) => cat.id === activeCategory),
    [activeCategory]
  );

  const handlePrev = () => {
    if (visibleImages.length === 0 || selectedIndex < 0) return;
    const prevIndex = (selectedIndex - 1 + visibleImages.length) % visibleImages.length;
    setSelectedId(visibleImages[prevIndex].id);
  };

  const handleNext = () => {
    if (visibleImages.length === 0 || selectedIndex < 0) return;
    const nextIndex = (selectedIndex + 1) % visibleImages.length;
    setSelectedId(visibleImages[nextIndex].id);
  };

  useEffect(() => {
    if (!selectedImage) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prevIndex = (selectedIndex - 1 + visibleImages.length) % visibleImages.length;
        setSelectedId(visibleImages[prevIndex].id);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        const nextIndex = (selectedIndex + 1) % visibleImages.length;
        setSelectedId(visibleImages[nextIndex].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage, selectedIndex, visibleImages]);

  return (
    <section className="relative mx-auto max-w-6xl px-4 py-16 md:px-8">
      {/* Background radial highlight */}
      <div className="pointer-events-none absolute top-[20%] left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-gold-primary/5 blur-3xl" />

      {/* Title */}
      <div className="text-center">
        <div className="mb-4 inline-flex items-center space-x-2 border border-gold-primary/40 bg-void-black/80 px-4 py-1 font-cinzel text-[10px] font-bold uppercase tracking-widest text-gold-primary">
          <Camera className="h-3 w-3" />
          <span>Impressionen aus der Taverne</span>
        </div>

        <h1
          id="gallery-title"
          className="font-cinzel text-4xl font-extrabold tracking-widest text-gold-bright sm:text-5xl"
        >
          DIE BILDERGALERIE
        </h1>

        {/* Filigree Diamond Divider */}
        <div className="my-6 flex items-center justify-center space-x-4">
          <div className="h-[1px] w-24 bg-gradient-to-r from-transparent to-gold-secondary" />
          <svg
            className="h-4 w-4 text-gold-secondary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 2L2 12l10 10 10-10L12 2z" fill="currentColor" />
          </svg>
          <div className="h-[1px] w-24 bg-gradient-to-l from-transparent to-gold-secondary" />
        </div>

        <p
          id="gallery-subtitle"
          className="mx-auto max-w-2xl font-serif text-lg italic leading-relaxed text-cream-parchment/80"
        >
          Werft einen Blick in unsere Gewölbe — von historischer Mittelalter-Dekoration über deftige
          Festtafeln bis zu geselligen Abenden. Klickt auf ein Bild, um es in voller Pracht zu betrachten.
        </p>
      </div>

      {/* ================= CATEGORY FILTER TABS ================= */}
      <div
        role="tablist"
        aria-label="Galerie-Kategorien"
        className="mt-10 flex flex-wrap items-center justify-center gap-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'all'}
          onClick={() => setActiveCategory('all')}
          className={`inline-flex items-center gap-2 border px-4 py-2.5 font-cinzel text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
            activeCategory === 'all'
              ? 'border-gold-primary bg-gold-primary text-void-black'
              : 'border-gold-secondary/40 bg-void-black/80 text-cream-parchment/85 hover:border-gold-primary hover:text-gold-bright'
          }`}
        >
          <span>Alle Impressionen</span>
          <span
            className={`px-1.5 py-0.5 font-mono text-[10px] ${
              activeCategory === 'all'
                ? 'bg-void-black/15 text-void-black'
                : 'bg-gold-primary/15 text-gold-primary'
            }`}
          >
            {GALLERY_IMAGES.length}
          </span>
        </button>

        {GALLERY_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.id];
          const count = GALLERY_IMAGES.filter((img) => img.category === category.id).length;
          const isActive = activeCategory === category.id;

          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(category.id)}
              className={`inline-flex items-center gap-2 border px-4 py-2.5 font-cinzel text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
                isActive
                  ? 'border-gold-primary bg-gold-primary text-void-black'
                  : 'border-gold-secondary/40 bg-void-black/80 text-cream-parchment/85 hover:border-gold-primary hover:text-gold-bright'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{category.label}</span>
              <span
                className={`px-1.5 py-0.5 font-mono text-[10px] ${
                  isActive
                    ? 'bg-void-black/15 text-void-black'
                    : 'bg-gold-primary/15 text-gold-primary'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ================= STRUCTURED GALLERY SECTIONS ================= */}
      <div className="mt-12 space-y-16">
        {displayedCategories.map((category) => {
          const Icon = CATEGORY_ICONS[category.id];
          const categoryImages = GALLERY_IMAGES.filter((img) => img.category === category.id);
          const gridClass =
            category.id === 'ambiente'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

          return (
            <section key={category.id} aria-labelledby={category.anchorId}>
              <div className="mb-8 border-b border-gold-secondary/25 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center border border-gold-primary/50 bg-void-black text-gold-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2
                      id={category.anchorId}
                      className="font-cinzel text-xl font-bold uppercase tracking-widest text-gold-bright sm:text-2xl"
                    >
                      {category.heading}
                    </h2>
                  </div>

                  <span className="border border-gold-secondary/40 bg-void-black/80 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-gold-secondary">
                    {categoryImages.length} Fotos
                  </span>
                </div>

                <p className="mt-3 max-w-3xl font-serif text-sm italic leading-relaxed text-cream-parchment/75">
                  {category.description}
                </p>
              </div>

              <div className={`grid gap-6 ${gridClass}`}>
                {categoryImages.map((image, idx) => (
                  <GalleryCard
                    key={image.id}
                    image={image}
                    isPriority={category.id === 'ambiente' && idx < 4}
                    onSelect={setSelectedId}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* ================= LIGHTBOX MODAL ================= */}
      {selectedImage && (
        <div
          id="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          onClick={() => setSelectedId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-void-black/90 p-4 backdrop-blur-sm transition-all duration-300"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl border-2 border-gold-primary bg-tavern-dark p-3 text-cream-parchment animate-in fade-in zoom-in-95 duration-200"
          >
            <GildedCorners />

            {/* Close Button */}
            <button
              type="button"
              id="close-gallery-lightbox"
              onClick={() => setSelectedId(null)}
              aria-label="Großansicht schließen"
              className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center border border-gold-secondary bg-void-black/85 p-1 text-gold-secondary transition-colors hover:text-gold-bright cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Enlarged Image + Prev/Next Controls */}
            <div className="relative flex max-h-[70vh] w-full items-center justify-center overflow-hidden border border-gold-secondary/30 bg-void-black">
              {visibleImages.length > 1 && (
                <button
                  type="button"
                  id="lightbox-prev"
                  onClick={handlePrev}
                  aria-label="Vorheriges Bild"
                  className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center border border-gold-secondary/70 bg-void-black/80 text-gold-secondary transition-colors hover:border-gold-primary hover:text-gold-bright cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={selectedImage.src}
                alt={selectedImage.alt}
                title={selectedImage.title}
                width={selectedImage.width}
                height={selectedImage.height}
                className="max-h-[70vh] w-full object-contain"
              />

              {visibleImages.length > 1 && (
                <button
                  type="button"
                  id="lightbox-next"
                  onClick={handleNext}
                  aria-label="Nächstes Bild"
                  className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center border border-gold-secondary/70 bg-void-black/80 text-gold-secondary transition-colors hover:border-gold-primary hover:text-gold-bright cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Caption & Counter */}
            <div className="px-3 pt-4 pb-2 text-center">
              <div className="mb-2 inline-flex items-center gap-2 border border-gold-secondary/30 bg-void-black/70 px-3 py-0.5 font-mono text-[11px] text-gold-secondary">
                <span>{selectedCategoryLabel}</span>
                <span>·</span>
                <span>
                  {selectedIndex + 1} / {visibleImages.length}
                </span>
              </div>
              <h3
                id="lightbox-title"
                className="font-cinzel text-xl font-bold uppercase tracking-widest text-gold-primary"
              >
                {selectedImage.title}
              </h3>
              <p className="mt-2 font-serif text-sm italic leading-relaxed text-cream-parchment/85">
                „{selectedImage.caption}“
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================= CLOSING CTA ================= */}
      <div className="relative mt-20 overflow-hidden border border-gold-primary/30 bg-tavern-dark/45 p-12 text-center">
        <GildedCorners />

        <h3 className="mb-4 font-cinzel text-xl font-black uppercase tracking-widest text-gold-bright md:text-2xl">
          Lust bekommen, selbst einzukehren?
        </h3>
        <p className="mx-auto mb-8 max-w-xl font-serif text-sm leading-relaxed text-cream-parchment/70">
          Was Ihr hier auf den Bildern seht, erlebt Ihr in unseren Gewölben am eigenen Leibe. Sichert Euch Euren Platz an der Festtafel.
        </p>
        <button
          id="gallery-cta-reserve"
          onClick={() => onNavigate(Screen.RESERVE)}
          className="inline-flex items-center space-x-2 border border-gold-primary bg-gold-primary px-8 py-4 font-cinzel text-xs font-black uppercase tracking-widest text-void-black transition-all hover:bg-gold-bright cursor-pointer"
        >
          <Calendar className="h-4 w-4" />
          <span>Tisch Reservieren</span>
        </button>
      </div>
    </section>
  );
}
