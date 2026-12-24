import React, { useState, useEffect, useRef } from 'react';
import { siteConfig } from '../config/site.js';
import { products as officialProducts } from '../data/luminaProducts.js';
import ProductCard, { formatCOP } from '../components/ProductCard.jsx';
import { useCart } from '../context/CartContext.jsx';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80';

export function formatCategoryLabel(category) {
  if (!category) return 'Escultural';
  const normalized = String(category).trim().toLowerCase();
  if (normalized === 'sculpted') return 'Medianas y grandes';
  if (normalized === 'mini') return 'Mini';
  return category;
}

export function formatDimensionsToCm(rawDimensions) {
  if (!rawDimensions || typeof rawDimensions !== 'string') return '';
  if (!/\bmm\b/i.test(rawDimensions)) return rawDimensions;
  return rawDimensions
    .replace(/(\d+(?:[.,]\d+)?)/g, (numStr) => {
      const value = Number(numStr.replace(',', '.'));
      if (Number.isNaN(value)) return numStr;
      return String(Math.round(value / 10));
    })
    .replace(/\bmm\b/gi, 'cm');
}

export function computeLaunchDiscount(effectivePrice, originalPrice) {
  const eff = Number(effectivePrice);
  const orig = originalPrice !== null && originalPrice !== undefined ? Number(originalPrice) : 0;
  if (!Number.isFinite(eff) || !Number.isFinite(orig) || orig <= eff || orig <= 0) {
    return { hasDiscount: false, originalPrice: null, discountPercent: 0 };
  }
  const discountPercent = Math.round(((orig - eff) / orig) * 100);
  if (discountPercent <= 0) {
    return { hasDiscount: false, originalPrice: null, discountPercent: 0 };
  }
  return { hasDiscount: true, originalPrice: orig, discountPercent };
}

export function resolveEffectiveOriginalPrice(
  product,
  selectedOptions = [],
  ownPriceOption = null,
  extraDelta = 0
) {
  const list = Array.isArray(selectedOptions) ? selectedOptions : [];
  const originalPriceOption = list.find(
    (opt) => opt && opt.effective_original_price !== null && opt.effective_original_price !== undefined
  );
  if (originalPriceOption) {
    return Number(originalPriceOption.effective_original_price) + Number(extraDelta || 0);
  }
  if (ownPriceOption) {
    return null;
  }
  return product?.original_price ?? product?.originalPrice ?? null;
}

export function resolveGalleryUrl(img, product) {
  if (!img || typeof img !== 'string') return '';
  if (img.startsWith('http')) return img;

  // Si es una ruta relativa "/Photos/...", la resolvemos a su URL directa en Cloudinary
  const baseCandidate = product?.image_url || product?.alternativeImage || '';
  if (baseCandidate.startsWith('http') && baseCandidate.includes('/')) {
    const baseDir = baseCandidate.substring(0, baseCandidate.lastIndexOf('/') + 1);
    const filename = img.substring(img.lastIndexOf('/') + 1);
    return baseDir + filename;
  }
  return img;
}

export function buildGalleryImages(product, fallbackImage = FALLBACK_IMAGE) {
  if (!product) return [];
  const rawList =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image_url || product.alternativeImage || product.image || fallbackImage];

  const list = [];
  const seen = new Set();

  const primaryCover = resolveGalleryUrl(
    product.image_url || product.alternativeImage || product.image,
    product
  );
  if (primaryCover) {
    seen.add(primaryCover);
    list.push(primaryCover);
  }

  for (const rawImg of rawList) {
    const resolved = resolveGalleryUrl(rawImg, product);
    if (resolved && !seen.has(resolved)) {
      seen.add(resolved);
      list.push(resolved);
    }
  }

  return list.length > 0 ? list : [fallbackImage];
}

export default function ProductDetailPage({ slug, onNavigate }) {
  const { addToCart } = useCart();
  const [product, setProduct] = useState(() => {
    return officialProducts.find((p) => p.slug === slug) || null;
  });
  const [activeImage, setActiveImage] = useState('');
  const galleryRef = useRef(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptionsByGroup, setSelectedOptionsByGroup] = useState({});
  const [loading, setLoading] = useState(!product);
  const [error, setError] = useState(null);

  const apiUrl = import.meta.env.VITE_API_URL || '';

  // Helper para navegación respetando click medio (rueda del ratón) y teclas modificadoras
  const handleLinkClick = (e, path) => {
    if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (onNavigate) {
        onNavigate(path);
      }
    }
  };

  useEffect(() => {
    let isMounted = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Buscar en catálogo local inmediato para render instantáneo
    const localProd = officialProducts.find((p) => p.slug === slug);
    if (localProd && isMounted) {
      setProduct(localProd);
      setActiveImage(localProd.image_url || localProd.alternativeImage || localProd.image || '');
    }

    // Consultar API backend para sincronizar inventario, precio y datos en vivo
    const endpoint = apiUrl ? `${apiUrl.replace(/\/+$/, '')}/api/products/${slug}/` : `/api/products/${slug}/`;
    fetch(endpoint)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (isMounted && data) {
          const normalized = {
            ...data,
            inStock: data.in_stock !== undefined ? Boolean(data.in_stock) : Boolean(data.inStock),
            image_url: data.image_url || (data.images && data.images[0]) || data.image || '',
          };
          setProduct(normalized);
          if (!activeImage) {
            setActiveImage(normalized.image_url);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          if (!localProd) {
            setError(`No pudimos cargar la información del producto (${err.message})`);
          }
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [slug, apiUrl]);

  useEffect(() => {
    const groups = Array.isArray(product?.option_groups) ? product.option_groups : [];
    if (groups.length === 0) {
      setSelectedOptionsByGroup({});
      return;
    }
    setSelectedOptionsByGroup((prev) => {
      const next = {};
      for (const group of groups) {
        const current = prev[group.slug];
        const stillValid =
          current && (group.options || []).find((o) => o.slug === current.slug && o.in_stock);
        if (stillValid) {
          next[group.slug] = stillValid;
        } else {
          next[group.slug] = (group.options || []).find((o) => o.in_stock) || null;
        }
      }
      return next;
    });
  }, [product]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center py-20 px-6">
        <div className="w-10 h-10 border-2 border-t-black border-r-transparent border-b-black border-l-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs font-mono-tech uppercase tracking-[0.2em] text-[#888]">
          Cargando pieza de iluminación...
        </p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-4xl mx-auto py-24 px-6 text-center space-y-6">
        <span className="text-4xl block">💡</span>
        <h1 className="font-serif-title text-3xl text-[#121212]">
          Pieza no encontrada
        </h1>
        <p className="text-sm font-mono-tech text-[#666] max-w-md mx-auto">
          El modelo que estás buscando no existe o ha sido retirado del catálogo.
        </p>
        <div>
          <a
            href="/products"
            onClick={(e) => handleLinkClick(e, '/products')}
            className="inline-block px-8 py-3.5 bg-[#121212] text-white text-[11px] font-mono-tech tracking-[0.2em] uppercase hover:bg-black transition-colors"
          >
            Volver al Catálogo
          </a>
        </div>
      </div>
    );
  }

  // Construir la lista única y sin duplicados de imágenes reales resueltas
  const galleryImages = React.useMemo(
    () => buildGalleryImages(product, FALLBACK_IMAGE),
    [product]
  );

  const activeIndex = Math.max(
    0,
    galleryImages.findIndex((img) => img === activeImage)
  );
  const currentDisplayImage = galleryImages[activeIndex] || galleryImages[0] || FALLBACK_IMAGE;

  const scrollToGalleryIndex = (index) => {
    if (galleryImages.length <= 1) return;
    const bounded = (index + galleryImages.length) % galleryImages.length;
    setActiveImage(galleryImages[bounded]);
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
    if (galleryImages[idx] && galleryImages[idx] !== currentDisplayImage) {
      setActiveImage(galleryImages[idx]);
    }
  };

  // Productos relacionados de la misma colección o categoría (excluyendo el actual)
  const relatedProducts = officialProducts
    .filter((p) => p.slug !== product.slug && (p.collection === product.collection || p.category === product.category))
    .slice(0, 3);

  const optionGroups = Array.isArray(product.option_groups) ? product.option_groups : [];
  const allGroupsAvailable = optionGroups.every(
    (g) => Boolean(selectedOptionsByGroup[g.slug] && selectedOptionsByGroup[g.slug].in_stock)
  );
  const selectedOptionsList = optionGroups
    .map((g) => selectedOptionsByGroup[g.slug])
    .filter(Boolean);
  const ownPriceOption = selectedOptionsList.find(
    (opt) => opt.effective_price !== null && opt.effective_price !== undefined
  );
  const extraDelta = selectedOptionsList.reduce((sum, opt) => {
    if (ownPriceOption && opt === ownPriceOption) return sum;
    return sum + Number(opt.price_delta || 0);
  }, 0);
  const effectivePrice = ownPriceOption
    ? Number(ownPriceOption.effective_price) + extraDelta
    : Number(product.price || 0) + extraDelta;

  const effectiveOriginalPrice = resolveEffectiveOriginalPrice(
    product,
    selectedOptionsList,
    ownPriceOption,
    extraDelta
  );

  const launchDiscount = computeLaunchDiscount(
    effectivePrice,
    effectiveOriginalPrice
  );

  const optionDimensions = selectedOptionsList.find(
    (opt) => opt.effective_dimensions
  )?.effective_dimensions;
  const effectiveDimensions = formatDimensionsToCm(
    optionDimensions || product.dimensions || '17 x 17 x 16 cm'
  );
  const categoryLabel = formatCategoryLabel(product.category);
  const recommendedSpace =
    product.recommendedSpace ||
    (String(product.category || '').trim().toLowerCase() === 'mini'
      ? 'Mesas de noche, repisas, escritorios y rincones acogedores'
      : 'Salas, consolas, mesas auxiliares y escritorios');

  const defaultProductionTime =
    product.deliveryTime ||
    (product.inStock ? 'Envío Inmediato (2-4 días)' : 'Bajo demanda (7-10 días)');
  const optionProductionTime = selectedOptionsList.find(
    (opt) => opt.effective_production_time
  )?.effective_production_time;
  const effectiveProductionTime = optionProductionTime || defaultProductionTime;

  const selectedOptionsPayload = optionGroups
    .map((g) => {
      const opt = selectedOptionsByGroup[g.slug];
      if (!opt) return null;
      return {
        groupId: g.id,
        groupSlug: g.slug,
        groupName: g.name,
        optionId: opt.id,
        optionSlug: opt.slug,
        optionName: opt.name,
        priceDelta: Number(opt.price_delta || 0),
        effectivePrice: opt.effective_price ?? null,
        effectiveDimensions: opt.effective_dimensions || '',
        effectiveProductionTime: opt.effective_production_time || '',
      };
    })
    .filter(Boolean);

  const handleSelectOption = (groupSlug, option) => {
    if (!option.in_stock) return;
    setSelectedOptionsByGroup((prev) => ({
      ...prev,
      [groupSlug]: option,
    }));
  };

  const handleAddToCart = () => {
    if (!allGroupsAvailable) return;
    addToCart(
      {
        ...product,
        effectivePrice,
        dimensions: effectiveDimensions,
        productionTime: effectiveProductionTime,
      },
      null,
      quantity,
      selectedOptionsPayload
    );
  };

  const handleBuyWhatsApp = () => {
    const wppNumber = siteConfig.social?.whatsapp?.number?.replace(/[^0-9]/g, '') || '573001234567';
    const optsText = selectedOptionsPayload.length
      ? ` [${selectedOptionsPayload.map((o) => `${o.groupName}: ${o.optionName}`).join(', ')}]`
      : '';
    const message = encodeURIComponent(
      `¡Hola Lumina Lab! Estoy interesado en ordenar la lámpara *${product.name}*${optsText}${
        effectiveDimensions ? ` (${effectiveDimensions})` : ''
      } por ${formatCOP(effectivePrice)} COP. ¿Tienen disponibilidad para envío?`
    );
    window.open(`https://wa.me/${wppNumber}?text=${message}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="product-detail-page bg-[#FAF9F7] text-[#121212]">
      {/* Breadcrumbs de navegación con soporte nativo de nueva pestaña */}
      <nav className="max-w-7xl mx-auto px-6 py-6 border-b border-[#E8E6E1]/60 text-xs font-mono-tech uppercase tracking-wider text-[#888] flex items-center gap-2 flex-wrap">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="hover:text-black transition-colors"
        >
          Inicio
        </a>
        <span className="opacity-40">/</span>
        <a
          href="/products"
          onClick={(e) => handleLinkClick(e, '/products')}
          className="hover:text-black transition-colors"
        >
          Productos
        </a>
        <span className="opacity-40">/</span>
        <span className="text-[#121212] font-semibold">{product.name}</span>
      </nav>

      {/* Main Product Hero */}
      <section className="max-w-7xl mx-auto px-6 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          
          {/* Columna Izquierda: Galería e Imagen Principal */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-square bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl overflow-hidden shadow-sm group">
              {/* Badges superiores */}
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2 pointer-events-none">
                <span className="px-3 py-1 bg-white/95 backdrop-blur-md rounded-full text-[10px] font-mono-tech uppercase tracking-wider text-[#121212] font-semibold shadow-sm">
                  {product.inStock ? 'En Stock' : 'Bajo Demanda'}
                </span>
                {product.category && (
                  <span className="px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] font-mono-tech uppercase tracking-wider text-white">
                    {categoryLabel}
                  </span>
                )}
              </div>

              <div
                ref={galleryRef}
                onScroll={handleGalleryScroll}
                className="w-full h-full flex overflow-x-auto snap-x snap-mandatory scroll-smooth"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {galleryImages.map((resolvedImg, idx) => (
                  <div key={resolvedImg + idx} className="w-full h-full shrink-0 snap-center">
                    <img
                      src={resolvedImg}
                      alt={`${product.name} - Vista ${idx + 1}`}
                      onError={(e) => {
                        e.target.src = FALLBACK_IMAGE;
                      }}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                ))}
              </div>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToGalleryIndex(activeIndex - 1)}
                    aria-label="Imagen anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#121212] border border-[#E8E6E1] shadow-md flex items-center justify-center transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToGalleryIndex(activeIndex + 1)}
                    aria-label="Siguiente imagen"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#121212] border border-[#E8E6E1] shadow-md flex items-center justify-center transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </>
              )}
            </div>

            {/* Tira de Miniaturas si hay múltiples fotos */}
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1">
                {galleryImages.map((resolvedImg, index) => {
                  const isSelected = currentDisplayImage === resolvedImg;

                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => scrollToGalleryIndex(index)}
                      className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                        isSelected
                          ? 'border-black ring-2 ring-black/20'
                          : 'border-[#E8E6E1] hover:border-black/40 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={resolvedImg}
                        alt={`${product.name} - Vista ${index + 1}`}
                        onError={(e) => {
                          e.target.src = FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover object-center"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Columna Derecha: Información, Precio y Compra */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Cabecera Editorial */}
            <div className="space-y-2">
              <span className="text-[11px] font-mono-tech uppercase tracking-[0.25em] text-[#888] block">
                {product.collection ? `Colección ${product.collection.toUpperCase()}` : 'Colección Lumina'} • {categoryLabel}
              </span>
              <h1 className="text-3xl sm:text-4xl font-serif-title font-medium text-[#121212] leading-tight">
                {product.name}
              </h1>
              <div className="pt-2 space-y-1">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl sm:text-3xl font-mono-tech font-bold text-[#121212]">
                    {formatCOP(effectivePrice)} COP
                  </span>
                  {launchDiscount.hasDiscount && (
                    <>
                      <span className="text-base sm:text-lg font-mono-tech text-[#999] line-through">
                        {formatCOP(launchDiscount.originalPrice)} COP
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#E07A5F]/15 text-[#B85035] text-xs font-mono-tech font-semibold">
                        -{launchDiscount.discountPercent}%
                      </span>
                    </>
                  )}
                </div>
                {launchDiscount.hasDiscount && (
                  <span className="text-xs font-mono-tech font-medium text-[#B85035] block">
                    Precio de lanzamiento hasta el 1 de febrero
                  </span>
                )}
                <span className="text-xs font-mono-tech text-[#888] block">
                  IVA incluido • Envío a toda Colombia, no incluido en el precio
                </span>
              </div>
            </div>

            {/* Narrativa del Producto */}
            <p className="text-sm sm:text-base text-[#555] font-light leading-relaxed border-t border-b border-[#E8E6E1] py-4">
              {product.description}
            </p>

            {/* Selectores Dinámicos de Opciones */}
            {optionGroups.length > 0 && (
              <div className="space-y-4">
                {optionGroups.map((group) => {
                  const selected = selectedOptionsByGroup[group.slug];
                  return (
                    <div key={group.id || group.slug} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono-tech uppercase tracking-[0.15em] font-semibold text-[#121212]">
                          {group.name}
                        </span>
                        {selected && (
                          <span className="text-xs font-mono-tech text-[#666]">
                            {selected.name}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(group.options || []).map((opt) => {
                          const isSelected = selected?.slug === opt.slug;
                          const isAvailable = Boolean(opt.in_stock);
                          const delta = Number(opt.price_delta || 0);
                          return (
                            <button
                              key={opt.id || opt.slug}
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => handleSelectOption(group.slug, opt)}
                              className={`px-3.5 py-2 rounded-lg border text-xs font-mono-tech transition-all flex items-center gap-2 ${
                                !isAvailable
                                  ? 'bg-[#F3F2EE] border-[#E5E3DD] text-[#999] cursor-not-allowed opacity-75'
                                  : isSelected
                                  ? 'bg-[#121212] text-white border-[#121212] shadow-sm'
                                  : 'bg-white text-[#121212] border-[#D8D5CD] hover:border-[#121212]'
                              }`}
                            >
                              <span className={!isAvailable ? 'line-through' : ''}>{opt.name}</span>
                              {opt.effective_price !== null && opt.effective_price !== undefined && isAvailable && (
                                <span className={isSelected ? 'text-white/80' : 'text-[#666]'}>
                                  {formatCOP(opt.effective_price)}
                                </span>
                              )}
                              {(opt.effective_price === null || opt.effective_price === undefined) && delta !== 0 && isAvailable && (
                                <span className={isSelected ? 'text-white/80' : 'text-[#666]'}>
                                  {delta > 0 ? `+${formatCOP(delta)}` : `-${formatCOP(Math.abs(delta))}`}
                                </span>
                              )}
                              {!isAvailable && (
                                <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-wider rounded bg-[#E5E3DD] text-[#666] font-semibold">
                                  Agotada
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {!allGroupsAvailable && (
                  <p className="text-xs font-mono-tech text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                    Algunas opciones están agotadas temporalmente y no es posible añadir esta combinación al carrito.
                  </p>
                )}
              </div>
            )}

            {/* Selector de Cantidad y Acciones de Compra */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-[#121212] bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center font-mono-tech text-base hover:bg-black/5 transition-colors"
                    aria-label="Disminuir cantidad"
                  >
                    -
                  </button>
                  <span className="w-12 text-center font-mono-tech font-semibold text-sm">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-10 h-11 flex items-center justify-center font-mono-tech text-base hover:bg-black/5 transition-colors"
                    aria-label="Aumentar cantidad"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!allGroupsAvailable}
                  onClick={handleAddToCart}
                  className={`flex-1 py-3.5 px-6 text-[11px] font-mono-tech tracking-[0.2em] uppercase transition-all shadow-md flex items-center justify-center gap-2 ${
                    allGroupsAvailable
                      ? 'bg-[#121212] text-white hover:bg-black'
                      : 'bg-[#D6D3CB] text-[#777] cursor-not-allowed shadow-none'
                  }`}
                >
                  <span>{allGroupsAvailable ? '+ Añadir a la Bolsa' : 'Opción Agotada'}</span>
                </button>
              </div>

              {/* Botón WhatsApp Directo */}
              <button
                type="button"
                onClick={handleBuyWhatsApp}
                className="w-full py-3 px-6 bg-[#25D366] text-white hover:bg-[#1ebe5d] text-[11px] font-mono-tech tracking-[0.18em] uppercase transition-all shadow-sm flex items-center justify-center gap-2 font-medium"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.698.057-2.029-.49-1.636-.674-2.703-2.382-2.787-2.493-.082-.111-.664-.882-.664-1.682 0-.8.419-1.194.568-1.356.148-.162.324-.202.432-.202.108 0 .216.002.311.006.1.004.234-.038.366.279.135.324.46 1.121.5 1.202.04.081.067.176.013.283-.054.108-.081.176-.162.27-.081.095-.172.212-.246.284-.082.081-.168.17-.072.335.095.165.422.698.905 1.13.623.555 1.147.727 1.312.809.165.081.261.067.36-.041.099-.108.419-.486.531-.652.113-.165.225-.138.378-.081.153.057.973.459 1.14.542.167.081.279.122.32.19.041.067.041.391-.103.796z"/>
                </svg>
                <span>Pedir directo por WhatsApp</span>
              </button>
            </div>

            {/* Especificaciones y Ficha Técnica */}
            <div className="pt-6 border-t border-[#E8E6E1] space-y-4">
              <h2 className="text-xs font-mono-tech uppercase tracking-[0.2em] font-semibold text-[#121212]">
                Ficha Técnica
              </h2>
              
              <div className="grid grid-cols-1 gap-2.5 text-xs font-mono-tech">
                <div className="flex justify-between gap-4 py-2 border-b border-[#F0EFEA]">
                  <span className="text-[#888] shrink-0">Dimensiones:</span>
                  <span className="font-medium text-[#121212] text-right">{effectiveDimensions}</span>
                </div>
                <div className="flex justify-between gap-4 py-2 border-b border-[#F0EFEA]">
                  <span className="text-[#888] shrink-0">Tiempo de producción:</span>
                  <span className="font-medium text-[#121212] text-right">
                    {effectiveProductionTime}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-2 border-b border-[#F0EFEA]">
                  <span className="text-[#888] shrink-0">Iluminación:</span>
                  <span className="font-medium text-[#121212] text-right">
                    Socket y bombilla <span>LED</span> de luz cálida incluidos
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-2 border-b border-[#F0EFEA]">
                  <span className="text-[#888] shrink-0">Espacio recomendado:</span>
                  <span className="font-medium text-[#121212] text-right">{recommendedSpace}</span>
                </div>
                <div className="flex justify-between gap-4 py-2 border-b border-[#F0EFEA]">
                  <span className="text-[#888] shrink-0">Garantía:</span>
                  <span className="font-medium text-[#121212] text-right">
                    Por defectos de fábrica o daños en el transporte
                  </span>
                </div>
              </div>
            </div>

            {/* Píldoras de Confianza */}
            <div className="p-4 bg-white border border-[#E8E6E1] rounded-lg space-y-2 text-xs font-mono-tech text-[#555]">
              <div className="flex items-center gap-2">
                <span>💡</span>
                <span><strong>Luz incluida:</strong> Socket con cable y bombilla LED de luz cálida incluidos, lista para conectar.</span>
              </div>
              <div className="flex items-center gap-2">
                <span>📦</span>
                <span><strong>Envío a toda Colombia:</strong> Empaque protegido a nivel nacional; envío no incluido en el precio.</span>
              </div>
              <div className="flex items-center gap-2">
                <span>✨</span>
                <span><strong>Precio de lanzamiento:</strong> Vigente hasta el 1 de febrero.</span>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Sección Piezas Relacionadas / Explorar más */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-[#E8E6E1] py-16 px-6 bg-white">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E8E6E1]">
              <div>
                <span className="text-[11px] font-mono-tech uppercase tracking-[0.25em] text-[#888] block">
                  EXPLORA MÁS PIEZAS
                </span>
                <h2 className="text-2xl sm:text-3xl font-serif-title font-medium text-[#121212]">
                  Lámparas Relacionadas
                </h2>
              </div>
              <a
                href="/products"
                onClick={(e) => handleLinkClick(e, '/products')}
                className="text-xs font-mono-tech uppercase tracking-wider text-[#121212] hover:underline"
              >
                Ver todo el catálogo &rarr;
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id || rel.slug}
                  product={rel}
                  onSelectDetail={(p) => {
                    if (onNavigate) {
                      onNavigate(`/product/${p.slug}`);
                    }
                  }}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
