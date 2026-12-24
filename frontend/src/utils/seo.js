const DEFAULT_ORIGIN = 'https://luminalab-studio.com';
const DEFAULT_OG_IMAGE =
  'https://res.cloudinary.com/dja3bhm9j/image/upload/c_fill,w_1200,h_630,q_auto,f_jpg/v1795490346/Leora-Floral-May-2025_4_ue6skw.jpg';
const JSONLD_SCRIPT_ID = 'lumina-seo-jsonld';

function normalizeOrigin(origin) {
  if (!origin || typeof origin !== 'string') return DEFAULT_ORIGIN;
  return origin.replace(/\/+$/, '');
}

function resolveProductImage(product) {
  const candidates = [
    product?.image_url,
    product?.alternativeImage,
    ...(Array.isArray(product?.images) ? product.images : []),
    product?.image,
  ];
  for (const url of candidates) {
    if (typeof url === 'string' && url.startsWith('https://')) {
      return url;
    }
  }
  return DEFAULT_OG_IMAGE;
}

export function buildOrganizationJsonLd(origin = DEFAULT_ORIGIN) {
  const baseOrigin = normalizeOrigin(origin);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Lumina Lab',
    url: `${baseOrigin}/`,
    logo: DEFAULT_OG_IMAGE,
    sameAs: ['https://www.instagram.com/luminalab_co/'],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Medellín',
      addressCountry: 'CO',
    },
  };
}

export function buildProductJsonLd(product, origin = DEFAULT_ORIGIN) {
  if (!product || !product.name) return null;
  const baseOrigin = normalizeOrigin(origin);
  const url = product.slug ? `${baseOrigin}/product/${product.slug}` : `${baseOrigin}/products`;
  const image = resolveProductImage(product);
  const inStock =
    product.in_stock !== undefined ? Boolean(product.in_stock) : product.inStock !== false;
  const numericPrice = Number(product.effective_price ?? product.price ?? 0);

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description:
      product.description ||
      `${product.name} — Lámpara de mesa escultórica con luz LED cálida de Lumina Lab Colombia.`,
    image: [image],
    url,
    brand: {
      '@type': 'Brand',
      name: 'Lumina Lab',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'COP',
      price: Number.isFinite(numericPrice) ? numericPrice : 0,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
      url,
    },
  };
}

export function buildPageSeo({ view = 'home', product = null, origin = DEFAULT_ORIGIN } = {}) {
  const baseOrigin = normalizeOrigin(origin);

  if (view === 'products') {
    const title = 'Catálogo de lámparas de mesa con luz cálida | Lumina Lab';
    const description =
      'Explora el catálogo completo de lámparas de mesa escultóricas y mini con luz LED cálida de Lumina Lab. Envíos a Medellín, Bogotá y toda Colombia.';
    return {
      title,
      description,
      url: `${baseOrigin}/products`,
      type: 'website',
      image: DEFAULT_OG_IMAGE,
      jsonLd: null,
    };
  }

  if (view === 'product-detail') {
    const productName = product?.name?.trim();
    const title = productName
      ? `${productName}, luz cálida | Lumina Lab`
      : 'Lámpara de mesa con luz cálida | Lumina Lab';
    const description = product?.description
      ? `${product.description} Lámpara de mesa con luz LED cálida en Lumina Lab Colombia.`
      : 'Lámpara de mesa escultórica con luz LED cálida diseñada en Medellín. Envío asegurado a toda Colombia.';
    const url = product?.slug
      ? `${baseOrigin}/product/${product.slug}`
      : `${baseOrigin}/products`;

    return {
      title,
      description,
      url,
      type: 'product',
      image: resolveProductImage(product),
      jsonLd: product ? buildProductJsonLd(product, baseOrigin) : null,
    };
  }

  return {
    title: 'Lámparas de mesa en Medellín | Lumina Lab',
    description:
      'Lámparas de mesa de formas escultóricas con luz LED cálida diseñadas en Medellín. Envío asegurado a toda Colombia. Compra online o por WhatsApp en Lumina Lab.',
    url: `${baseOrigin}/`,
    type: 'website',
    image: DEFAULT_OG_IMAGE,
    jsonLd: buildOrganizationJsonLd(baseOrigin),
  };
}

function upsertMeta(doc, attrName, attrValue, content) {
  if (!doc || !doc.head) return;
  let el = doc.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = doc.createElement('meta');
    el.setAttribute(attrName, attrValue);
    doc.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(doc, url) {
  if (!doc || !doc.head) return;
  let link = doc.querySelector('link[rel="canonical"]');
  if (!link) {
    link = doc.createElement('link');
    link.setAttribute('rel', 'canonical');
    doc.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function applySeoToDocument(seo, doc = typeof document !== 'undefined' ? document : null) {
  if (!seo || !doc) return;

  doc.title = seo.title;
  upsertMeta(doc, 'name', 'description', seo.description);
  upsertMeta(doc, 'property', 'og:site_name', 'Lumina Lab');
  upsertMeta(doc, 'property', 'og:type', seo.type || 'website');
  upsertMeta(doc, 'property', 'og:locale', 'es_CO');
  upsertMeta(doc, 'property', 'og:title', seo.title);
  upsertMeta(doc, 'property', 'og:description', seo.description);
  upsertMeta(doc, 'property', 'og:image', seo.image || DEFAULT_OG_IMAGE);
  upsertMeta(doc, 'property', 'og:url', seo.url || `${DEFAULT_ORIGIN}/`);
  upsertMeta(doc, 'name', 'twitter:card', 'summary_large_image');
  upsertMeta(doc, 'name', 'twitter:title', seo.title);
  upsertMeta(doc, 'name', 'twitter:description', seo.description);
  upsertMeta(doc, 'name', 'twitter:image', seo.image || DEFAULT_OG_IMAGE);
  upsertCanonical(doc, seo.url || `${DEFAULT_ORIGIN}/`);

  const existingScripts = doc.querySelectorAll('script[type="application/ld+json"]');
  for (const script of existingScripts) {
    if (script.id !== JSONLD_SCRIPT_ID) {
      script.remove();
    }
  }

  let jsonLdScript = doc.querySelector(`script#${JSONLD_SCRIPT_ID}`);
  if (seo.jsonLd) {
    if (!jsonLdScript) {
      jsonLdScript = doc.createElement('script');
      jsonLdScript.setAttribute('id', JSONLD_SCRIPT_ID);
      jsonLdScript.setAttribute('type', 'application/ld+json');
      doc.head.appendChild(jsonLdScript);
    }
    jsonLdScript.textContent = JSON.stringify(seo.jsonLd);
  } else if (jsonLdScript) {
    jsonLdScript.remove();
  }
}
