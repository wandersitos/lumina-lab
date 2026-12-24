import React, { useMemo, useRef, useState } from 'react';
import { useCart } from '../context/CartContext.jsx';
import { siteConfig } from '../config/site.js';
import {
  buildGalleryImages,
  computeLaunchDiscount,
  formatDimensionsToCm,
  resolveEffectiveOriginalPrice,
} from '../pages/ProductDetailPage.jsx';

// Imagen de contingencia arquitectónica sobria
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80';

export function formatCOP(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ProductCard({ product, onSelectDetail }) {
  const { addToCart } = useCart();
  const galleryImages = useMemo(() => buildGalleryImages(product, FALLBACK_IMAGE), [product]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState({});
  const galleryRef = useRef(null);

  const productUrl = `/product/${product.slug}`;
  const optionGroups = Array.isArray(product.option_groups) ? product.option_groups : [];
  const hasOptions = optionGroups.length > 0;

  const basePrice = Number(product.price || 0);
  let minPrice = basePrice;
  let maxPrice = basePrice;
  if (hasOptions) {
    const ownPriceGroup = optionGroups.find((g) =>
      (g.options || []).some(
        (o) => o.effective_price !== null && o.effective_price !== undefined
      )
    );
    if (ownPriceGroup) {
      const ownPrices = (ownPriceGroup.options || []).map((o) =>
        o.effective_price !== null && o.effective_price !== undefined
          ? Number(o.effective_price)
          : basePrice + Number(o.price_delta || 0)
      );
      const otherMinDelta = optionGroups
        .filter((g) => g !== ownPriceGroup)
        .reduce((sum, g) => {
          const deltas = (g.options || []).map((o) => Number(o.price_delta || 0));
          return sum + (deltas.length ? Math.min(...deltas) : 0);
        }, 0);
      const otherMaxDelta = optionGroups
        .filter((g) => g !== ownPriceGroup)
        .reduce((sum, g) => {
          const deltas = (g.options || []).map((o) => Number(o.price_delta || 0));
          return sum + (deltas.length ? Math.max(...deltas) : 0);
        }, 0);
      minPrice = (ownPrices.length ? Math.min(...ownPrices) : basePrice) + otherMinDelta;
      maxPrice = (ownPrices.length ? Math.max(...ownPrices) : basePrice) + otherMaxDelta;
    } else {
      const minDelta = optionGroups.reduce((sum, g) => {
        const deltas = (g.options || []).map((o) => Number(o.price_delta || 0));
        return sum + (deltas.length ? Math.min(...deltas) : 0);
      }, 0);
      const maxDelta = optionGroups.reduce((sum, g) => {
        const deltas = (g.options || []).map((o) => Number(o.price_delta || 0));
        return sum + (deltas.length ? Math.max(...deltas) : 0);
      }, 0);
      minPrice = basePrice + minDelta;
      maxPrice = basePrice + maxDelta;
    }
  }
  const hasPriceRange = minPrice !== maxPrice;
  const connectionGroup =
    optionGroups.find((g) => g.slug === 'conexion') ||
    optionGroups.find((g) => g.slug !== 'tamano') ||
    null;
  const sizeGroup = optionGroups.find((g) => g.slug === 'tamano') || null;

  const sizeOptions = Array.isArray(sizeGroup?.options) ? sizeGroup.options : [];
  const [selectedSizeSlug, setSelectedSizeSlug] = useState(() => {
    const firstAvailable = sizeOptions.find((o) => o.in_stock);
    return firstAvailable ? firstAvailable.slug : null;
  });

  const selectedSizeOption =
    sizeOptions.find((o) => o.slug === selectedSizeSlug && o.in_stock) ||
    sizeOptions.find((o) => o.in_stock) ||
    null;

  const effectivePrice = selectedSizeOption
    ? selectedSizeOption.effective_price !== null && selectedSizeOption.effective_price !== undefined
      ? Number(selectedSizeOption.effective_price)
      : basePrice + Number(selectedSizeOption.price_delta || 0)
    : minPrice;

  const effectiveDimensions = formatDimensionsToCm(
    selectedSizeOption?.effective_dimensions || product.dimensions || '17 x 17 x 16 cm'
  );
  const effectiveProductionTime =
    selectedSizeOption?.effective_production_time || product.deliveryTime || '';

  const selectedOptionsPayload =
    sizeGroup && selectedSizeOption
      ? [
          {
            groupId: sizeGroup.id,
            groupSlug: sizeGroup.slug,
            groupName: sizeGroup.name,
            optionId: selectedSizeOption.id,
            optionSlug: selectedSizeOption.slug,
            optionName: selectedSizeOption.name,
            priceDelta: Number(selectedSizeOption.price_delta || 0),
            effectivePrice: selectedSizeOption.effective_price ?? null,
            effectiveDimensions: selectedSizeOption.effective_dimensions || '',
            effectiveProductionTime: selectedSizeOption.effective_production_time || '',
          },
        ]
      : [];

  const displayPriceText = selectedSizeOption
    ? `${formatCOP(effectivePrice)} COP`
    : hasPriceRange
    ? `Desde ${formatCOP(minPrice)} COP`
    : `${formatCOP(minPrice)} COP`;

  const showConcretePrice = Boolean(selectedSizeOption) || !hasPriceRange;
  const selectedSizeOwnPriceOption =
    selectedSizeOption &&
    selectedSizeOption.effective_price !== null &&
    selectedSizeOption.effective_price !== undefined
      ? selectedSizeOption
      : null;
  const effectiveOriginalPrice = resolveEffectiveOriginalPrice(
    product,
    selectedSizeOption ? [selectedSizeOption] : [],
    selectedSizeOwnPriceOption,
    0
  );
  const launchDiscount = showConcretePrice
    ? computeLaunchDiscount(effectivePrice, effectiveOriginalPrice)
    : { hasDiscount: false, originalPrice: null, discountPercent: 0 };

  const handleLinkClick = (e, path) => {
    // Si el usuario hace click normal izquierdo sin Ctrl ni Cmd, prevenimos navegación completa
    if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (onSelectDetail) {
        onSelectDetail(product);
      }
    }
    // Si presiona con la rueda del ratón (e.button === 1), el navegador abre la pestaña nueva nativamente
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(
      {
        ...product,
        effectivePrice,
        dimensions: effectiveDimensions,
        productionTime: effectiveProductionTime,
      },
      null,
      1,
      selectedOptionsPayload
    );
  };

  const handleBuyWhatsApp = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const wppNumber = siteConfig.social?.whatsapp?.number?.replace(/[^0-9]/g, '') || '573001234567';
    const sizeLabel = selectedSizeOption ? ` [${sizeGroup?.name || 'Tamaño'}: ${selectedSizeOption.name}]` : '';
    const message = encodeURIComponent(
      `Hola Lumina Lab! Estoy interesado en la lámpara *${product.name}*${sizeLabel} (${formatCOP(effectivePrice)} COP). ¿Tienen disponibilidad?`
    );
    window.open(`https://wa.me/${wppNumber}?text=${message}`, '_blank', 'noopener,noreferrer');
  };

  const scrollToImage = (e, nextIndex) => {
    e.preventDefault();
    e.stopPropagation();
    if (galleryImages.length <= 1) return;
    const bounded = (nextIndex + galleryImages.length) % galleryImages.length;
    setActiveIndex(bounded);
    if (galleryRef.current && galleryRef.current.clientWidth > 0) {
      galleryRef.current.scrollTo({
        left: bounded * galleryRef.current.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleGalleryScroll = (e) => {
    const el = e.currentTarget;
    if (!el || el.clientWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < galleryImages.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <article
      className="group flex flex-col justify-between product-card bg-white border border-[#E8E6E1] hover:border-black/30 transition-all duration-300 rounded-2xl overflow-hidden shadow-sm hover:shadow-md"
      data-slug={product.slug}
    >
      {/* Contenedor de Imagen 1:1 Cuadrado con carrusel horizontal táctil y flechas */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#F7F6F3]">
        <a
          href={productUrl}
          onClick={(e) => handleLinkClick(e, productUrl)}
          className="block w-full h-full cursor-pointer"
          aria-label={`Ver detalles de ${product.name}`}
        >
          {/* Accesibilidad para lectores de pantalla sin superponer tags visuales sobre la foto */}
          <span className="sr-only">{product.inStock ? 'En Stock' : 'Bajo Demanda'}</span>

          <div
            ref={galleryRef}
            onScroll={handleGalleryScroll}
            className="w-full h-full flex overflow-x-auto snap-x snap-mandatory scroll-smooth"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {galleryImages.map((src, idx) => (
              <div key={src + idx} className="w-full h-full shrink-0 snap-center">
                <img
                  src={failedSrcs[src] ? FALLBACK_IMAGE : src}
                  alt={idx === 0 ? product.name : `${product.name} - Vista ${idx + 1}`}
                  onError={() => setFailedSrcs((prev) => ({ ...prev, [src]: true }))}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  loading={idx === 0 ? 'lazy' : 'lazy'}
                />
              </div>
            ))}
          </div>
        </a>

        {galleryImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => scrollToImage(e, activeIndex - 1)}
              aria-label="Imagen anterior"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#121212] border border-[#E8E6E1] shadow-sm flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={(e) => scrollToImage(e, activeIndex + 1)}
              aria-label="Siguiente imagen"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#121212] border border-[#E8E6E1] shadow-sm flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 pointer-events-none">
              {galleryImages.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex ? 'w-4 bg-[#121212]' : 'w-1.5 bg-[#121212]/35'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Acciones flotantes al pasar el cursor */}
        <div className="hidden sm:flex absolute inset-x-3 bottom-7 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex-col gap-1.5 z-20">
          {(!hasOptions || (sizeOptions.length > 0 && !connectionGroup && Boolean(selectedSizeOption))) && (
            <button
              type="button"
              onClick={handleAddToCart}
              className="w-full py-2.5 bg-[#121212] text-white text-[10px] font-mono-tech tracking-[0.2em] uppercase hover:bg-black transition-colors shadow-md btn-add-to-cart"
            >
              + Añadir a la Bolsa
            </button>
          )}
          <button
            type="button"
            onClick={handleBuyWhatsApp}
            className="w-full py-2 bg-[#25D366] text-white text-[10px] font-mono-tech tracking-[0.15em] uppercase hover:bg-[#1ebe5d] transition-colors shadow-md flex items-center justify-center gap-1.5"
          >
            <span>WhatsApp</span>
          </button>
        </div>
      </div>

      {/* Detalles del Producto sin selector de color */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          {/* Nombre y Precio */}
          <div>
            <a
              href={productUrl}
              onClick={(e) => handleLinkClick(e, productUrl)}
              className="font-serif-title text-base sm:text-lg font-medium text-[#121212] product-title hover:underline block leading-snug"
            >
              {product.name}
            </a>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="font-mono-tech text-sm font-semibold text-[#121212]">
                {displayPriceText}
              </span>
              {launchDiscount.hasDiscount && (
                <>
                  <span className="font-mono-tech text-xs text-[#999] line-through">
                    {formatCOP(launchDiscount.originalPrice)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#E07A5F]/15 text-[#B85035] font-mono-tech text-[10px] font-semibold">
                    -{launchDiscount.discountPercent}%
                  </span>
                </>
              )}
            </div>
            {launchDiscount.hasDiscount && (
              <span className="font-mono-tech text-[10px] text-[#B85035] block mt-0.5">
                Lanzamiento hasta el 1 de feb.
              </span>
            )}
          </div>

          {(connectionGroup || sizeOptions.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {connectionGroup?.options?.map((opt) => (
                <span
                  key={opt.id || opt.slug}
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono-tech border ${
                    opt.in_stock
                      ? 'bg-[#F7F6F3] text-[#444] border-[#E8E6E1]'
                      : 'bg-[#FAF9F7] text-[#999] border-[#EAE8E3] line-through'
                  }`}
                >
                  {opt.name}
                  {!opt.in_stock && ' (Agotada)'}
                </span>
              ))}
              {sizeOptions.map((opt) => {
                const isSelected = selectedSizeOption?.slug === opt.slug;
                const isAvailable = Boolean(opt.in_stock);
                return (
                  <button
                    key={opt.id || opt.slug}
                    type="button"
                    disabled={!isAvailable}
                    aria-pressed={isSelected}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (isAvailable) setSelectedSizeSlug(opt.slug);
                    }}
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono-tech border transition-all ${
                      !isAvailable
                        ? 'bg-[#FAF9F7] text-[#999] border-[#EAE8E3] line-through cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#121212] text-white border-[#121212] shadow-sm'
                        : 'bg-white text-[#121212] border-[#D8D5CD] hover:border-[#121212]'
                    }`}
                  >
                    {opt.name}
                    {!isAvailable && ' (Agotada)'}
                  </button>
                );
              })}
            </div>
          )}

          <p className="text-xs text-[#666] font-light line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Acciones visibles en móvil (sin depender de hover) */}
        <div className="sm:hidden pt-1">
          <button
            type="button"
            onClick={handleBuyWhatsApp}
            aria-label={`Pedir ${product.name} por WhatsApp`}
            className="w-full py-2.5 px-3 bg-[#25D366] text-white text-[11px] font-mono-tech tracking-[0.15em] uppercase hover:bg-[#1ebe5d] active:bg-[#1aa851] transition-colors rounded-lg shadow-sm flex items-center justify-center gap-1.5 font-medium btn-whatsapp-mobile"
          >
            <span>WhatsApp</span>
          </button>
        </div>

        {/* Footer de Tarjeta con enlace nativo a ficha */}
        <div className="pt-3 border-t border-[#F0EFEA] flex items-center justify-between text-[11px] font-mono-tech text-[#777]">
          <span>{effectiveDimensions}</span>
          <a
            href={productUrl}
            onClick={(e) => handleLinkClick(e, productUrl)}
            className="hover:text-black uppercase tracking-wider text-[10px] underline font-mono-tech btn-details transition-colors"
          >
            Ver Ficha
          </a>
        </div>
      </div>
    </article>
  );
}
