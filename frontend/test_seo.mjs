import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

function createMockDocument() {
  const headChildren = [];

  function makeElement(tagName) {
    const attrs = new Map();
    return {
      tagName: tagName.toUpperCase(),
      id: '',
      textContent: '',
      setAttribute(name, value) {
        attrs.set(name, String(value));
        if (name === 'id') this.id = String(value);
      },
      getAttribute(name) {
        return attrs.has(name) ? attrs.get(name) : null;
      },
      remove() {
        const idx = headChildren.indexOf(this);
        if (idx !== -1) headChildren.splice(idx, 1);
      },
    };
  }

  function matchesSelector(el, selector) {
    const tagMatch = selector.match(/^([a-z]+)/i);
    if (tagMatch && el.tagName !== tagMatch[1].toUpperCase()) return false;

    const idMatch = selector.match(/#([a-zA-Z0-9_-]+)/);
    if (idMatch && el.id !== idMatch[1] && el.getAttribute('id') !== idMatch[1]) {
      return false;
    }

    const attrRegex = /\[([a-zA-Z0-9_-]+)=["']([^"']+)["']\]/g;
    let m;
    while ((m = attrRegex.exec(selector)) !== null) {
      if (el.getAttribute(m[1]) !== m[2]) return false;
    }
    return true;
  }

  const head = {
    children: headChildren,
    appendChild(el) {
      headChildren.push(el);
      return el;
    },
    querySelector(selector) {
      return headChildren.find((el) => matchesSelector(el, selector)) || null;
    },
    querySelectorAll(selector) {
      return headChildren.filter((el) => matchesSelector(el, selector));
    },
  };

  return {
    title: 'Lumina Lab',
    head,
    createElement: makeElement,
    querySelector(selector) {
      return head.querySelector(selector);
    },
    querySelectorAll(selector) {
      return head.querySelectorAll(selector);
    },
  };
}

console.log('Running SEO verification tests (027-seo-metadatos-sitemap-whatsapp)...');

// =============================================================================
// 1. R1, R2, R3: Utilidad frontend/src/utils/seo.js y su integración en App.jsx
// =============================================================================
const seoUtilPath = path.join(__dirname, 'src/utils/seo.js');
assert(fs.existsSync(seoUtilPath), 'R1-R3: frontend/src/utils/seo.js must exist');

const { buildPageSeo, buildProductJsonLd, applySeoToDocument } = await import('./src/utils/seo.js');
assert.strictEqual(typeof buildPageSeo, 'function', 'R1: buildPageSeo must be exported');
assert.strictEqual(typeof buildProductJsonLd, 'function', 'R3: buildProductJsonLd must be exported');
assert.strictEqual(typeof applySeoToDocument, 'function', 'R1-R3: applySeoToDocument must be exported');

const ORIGIN = 'https://luminalab-studio.com';
const duneProduct = {
  name: 'O3 DUNE SCULPTED LAMP',
  slug: 'o3-dune-sculpted-lamp',
  price: 100000,
  description: 'Inspirada en las dunas de arena esculpidas por el viento; transforma una esfera en curvas suaves.',
  image_url: 'https://res.cloudinary.com/dja3bhm9j/image/upload/v1774209562/lumina-lab/Leora/O3%20Dune%20Sculpted%20Lamp/Photos/01.jpg',
  inStock: true,
};

// R1: Títulos y descripciones únicos por página
const homeSeo = buildPageSeo({ view: 'home', origin: ORIGIN });
const productsSeo = buildPageSeo({ view: 'products', origin: ORIGIN });
const detailSeo = buildPageSeo({ view: 'product-detail', product: duneProduct, origin: ORIGIN });

assert.strictEqual(
  homeSeo.title,
  'Lámparas de mesa en Medellín | Lumina Lab',
  'R1: Home title must be "Lámparas de mesa en Medellín | Lumina Lab"'
);
assert.strictEqual(
  productsSeo.title,
  'Catálogo de lámparas de mesa con luz cálida | Lumina Lab',
  'R1: Products title must be "Catálogo de lámparas de mesa con luz cálida | Lumina Lab"'
);
assert.strictEqual(
  detailSeo.title,
  'O3 DUNE SCULPTED LAMP, luz cálida | Lumina Lab',
  'R1: Product detail title must be "<Nombre>, luz cálida | Lumina Lab"'
);

assert(homeSeo.description && homeSeo.description.length > 30, 'R1: Home description must be non-empty');
assert(productsSeo.description && productsSeo.description.length > 30, 'R1: Products description must be non-empty');
assert(detailSeo.description && detailSeo.description.includes('dunas'), 'R1: Product detail description must include product description');
assert.notStrictEqual(homeSeo.description, productsSeo.description, 'R1: Home and Products descriptions must differ');
assert.notStrictEqual(homeSeo.description, detailSeo.description, 'R1: Home and Product detail descriptions must differ');
assert.notStrictEqual(productsSeo.description, detailSeo.description, 'R1: Products and Product detail descriptions must differ');

// R2 & R3: Aplicación al DOM simulado (navegación Home -> Products -> Product Detail -> Home -> Products)
const doc = createMockDocument();

// Home
applySeoToDocument(homeSeo, doc);
assert.strictEqual(doc.title, homeSeo.title, 'R1: document.title must update on Home');
assert.strictEqual(
  doc.querySelector('meta[name="description"]')?.getAttribute('content'),
  homeSeo.description,
  'R1: meta description must update on Home'
);
assert.strictEqual(doc.querySelector('meta[property="og:title"]')?.getAttribute('content'), homeSeo.title, 'R2: og:title on Home');
assert.strictEqual(doc.querySelector('meta[property="og:type"]')?.getAttribute('content'), 'website', 'R2: og:type on Home');
assert(doc.querySelector('meta[property="og:image"]')?.getAttribute('content')?.startsWith('https://'), 'R2: og:image must be HTTPS on Home');
assert.strictEqual(doc.querySelector('meta[property="og:url"]')?.getAttribute('content'), 'https://luminalab-studio.com/', 'R2: og:url on Home');
assert.strictEqual(doc.querySelector('meta[name="twitter:card"]')?.getAttribute('content'), 'summary_large_image', 'R2: twitter:card on Home');

const homeJsonLdScripts = doc.querySelectorAll('script[type="application/ld+json"]');
assert.strictEqual(homeJsonLdScripts.length, 1, 'R3: Home must have exactly 1 JSON-LD script');
const homeJsonLd = JSON.parse(homeJsonLdScripts[0].textContent);
assert.strictEqual(homeJsonLd['@type'], 'Organization', 'R3: Home JSON-LD must be Organization');

// Product Detail
const productJsonLd = buildProductJsonLd(duneProduct, ORIGIN);
assert.strictEqual(productJsonLd['@context'], 'https://schema.org', 'R3: Product JSON-LD @context');
assert.strictEqual(productJsonLd['@type'], 'Product', 'R3: Product JSON-LD @type');
assert.strictEqual(productJsonLd.name, duneProduct.name, 'R3: Product JSON-LD name');
assert(productJsonLd.description.includes('dunas'), 'R3: Product JSON-LD description');
assert(
  (Array.isArray(productJsonLd.image) ? productJsonLd.image[0] : productJsonLd.image)?.startsWith('https://'),
  'R3: Product JSON-LD image must be HTTPS'
);
assert.strictEqual(productJsonLd.offers?.['@type'], 'Offer', 'R3: Product JSON-LD offers.@type');
assert.strictEqual(productJsonLd.offers?.priceCurrency, 'COP', 'R3: Product JSON-LD priceCurrency COP');
assert.strictEqual(productJsonLd.offers?.price, 100000, 'R3: Product JSON-LD price 100000');
assert(productJsonLd.offers?.availability?.startsWith('https://schema.org/'), 'R3: Product JSON-LD availability URL');

applySeoToDocument(detailSeo, doc);
assert.strictEqual(doc.title, detailSeo.title, 'R1: document.title must update on Product Detail');
assert.strictEqual(doc.querySelector('meta[property="og:title"]')?.getAttribute('content'), detailSeo.title, 'R2: og:title on Product Detail');
assert.strictEqual(doc.querySelector('meta[property="og:image"]')?.getAttribute('content'), duneProduct.image_url, 'R2: og:image on Product Detail');
assert.strictEqual(
  doc.querySelector('meta[property="og:url"]')?.getAttribute('content'),
  'https://luminalab-studio.com/product/o3-dune-sculpted-lamp',
  'R2: og:url on Product Detail'
);
const detailJsonLdScripts = doc.querySelectorAll('script[type="application/ld+json"]');
assert.strictEqual(detailJsonLdScripts.length, 1, 'R3: Product Detail must have exactly 1 JSON-LD script (no duplicates)');
const parsedDetailLd = JSON.parse(detailJsonLdScripts[0].textContent);
assert.strictEqual(parsedDetailLd['@type'], 'Product', 'R3: DOM JSON-LD must be Product on detail page');
assert.strictEqual(parsedDetailLd.offers?.priceCurrency, 'COP', 'R3: DOM JSON-LD priceCurrency must be COP');

// Back to Products: Product JSON-LD must be removed or replaced without duplicates
applySeoToDocument(productsSeo, doc);
assert.strictEqual(doc.title, productsSeo.title, 'R1: document.title must update on Products');
assert.strictEqual(doc.querySelector('meta[property="og:url"]')?.getAttribute('content'), 'https://luminalab-studio.com/products', 'R2: og:url on Products');
const productsJsonLdScripts = doc.querySelectorAll('script[type="application/ld+json"]');
assert(productsJsonLdScripts.length <= 1, 'R3: Products must not duplicate JSON-LD scripts');
for (const script of productsJsonLdScripts) {
  const parsed = JSON.parse(script.textContent);
  assert.notStrictEqual(parsed['@type'], 'Product', 'R3: Product JSON-LD must be cleaned/replaced on Products');
}

// Back to Home: Organization restored, no duplicates
applySeoToDocument(homeSeo, doc);
const backHomeScripts = doc.querySelectorAll('script[type="application/ld+json"]');
assert.strictEqual(backHomeScripts.length, 1, 'R3: Returning to Home must have exactly 1 JSON-LD script');
assert.strictEqual(JSON.parse(backHomeScripts[0].textContent)['@type'], 'Organization', 'R3: Returning to Home must restore Organization JSON-LD');

// Integration in App.jsx
const appJsxContent = fs.readFileSync(path.join(__dirname, 'src/App.jsx'), 'utf-8');
assert(appJsxContent.includes('buildPageSeo'), 'R1: App.jsx must use buildPageSeo');
assert(appJsxContent.includes('applySeoToDocument'), 'R1: App.jsx must use applySeoToDocument');

// =============================================================================
// 2. R2: Open Graph y metadatos base en frontend/index.html
// =============================================================================
const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
assert(
  indexHtml.includes('<title>Lámparas de mesa en Medellín | Lumina Lab</title>'),
  'R1: index.html must have SEO initial title "Lámparas de mesa en Medellín | Lumina Lab"'
);
assert(/<meta\s+name=["']description["']\s+content=["'][^"']+["']/i.test(indexHtml), 'R1: index.html must include meta description');
assert(/property=["']og:site_name["']/i.test(indexHtml), 'R2: index.html must include og:site_name');
assert(/property=["']og:type["']/i.test(indexHtml), 'R2: index.html must include og:type');
assert(/property=["']og:title["']/i.test(indexHtml), 'R2: index.html must include og:title');
assert(/property=["']og:description["']/i.test(indexHtml), 'R2: index.html must include og:description');
assert(/property=["']og:image["']\s+content=["']https:\/\/[^"']+["']/i.test(indexHtml), 'R2: index.html must include HTTPS og:image');
assert(/property=["']og:url["']\s+content=["']https:\/\/luminalab-studio\.com\/?["']/i.test(indexHtml), 'R2: index.html must include og:url');
assert(/property=["']og:locale["']\s+content=["']es_CO["']/i.test(indexHtml), 'R2: index.html must include og:locale es_CO');
assert(/name=["']twitter:card["']/i.test(indexHtml), 'R2: index.html must include twitter:card');

// =============================================================================
// 3. R4: robots.txt, sitemap.xml y rewrites de vercel.json
// =============================================================================
const robotsPath = path.join(__dirname, 'public/robots.txt');
const sitemapPath = path.join(__dirname, 'public/sitemap.xml');
const vercelPath = path.join(__dirname, 'vercel.json');

assert(fs.existsSync(robotsPath), 'R4: frontend/public/robots.txt must exist');
const robotsTxt = fs.readFileSync(robotsPath, 'utf-8');
assert(robotsTxt.includes('User-agent: *'), 'R4: robots.txt must include User-agent: *');
assert(robotsTxt.includes('Allow: /'), 'R4: robots.txt must include Allow: /');
assert(
  robotsTxt.includes('Sitemap: https://luminalab-studio.com/sitemap.xml'),
  'R4: robots.txt must reference Sitemap: https://luminalab-studio.com/sitemap.xml'
);

assert(fs.existsSync(sitemapPath), 'R4: frontend/public/sitemap.xml must exist');
const sitemapXml = fs.readFileSync(sitemapPath, 'utf-8');
assert(sitemapXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'R4: sitemap.xml must start with XML declaration');
assert(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'R4: sitemap.xml must declare urlset namespace');
assert(sitemapXml.includes('</urlset>'), 'R4: sitemap.xml must close urlset');

const locMatches = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const catalogProducts = JSON.parse(fs.readFileSync(path.join(repoRoot, 'catalogo_leora.json'), 'utf-8'));
assert.strictEqual(catalogProducts.length, 20, 'R4: catalogo_leora.json must have 20 products');
assert.strictEqual(locMatches.length, 22, `R4: sitemap.xml must contain exactly 22 URLs (found ${locMatches.length})`);
assert(locMatches.includes('https://luminalab-studio.com/'), 'R4: sitemap.xml must include /');
assert(locMatches.includes('https://luminalab-studio.com/products'), 'R4: sitemap.xml must include /products');
for (const prod of catalogProducts) {
  const expectedUrl = `https://luminalab-studio.com/product/${prod.slug}`;
  assert(locMatches.includes(expectedUrl), `R4: sitemap.xml must include ${expectedUrl}`);
}

const vercelConfig = JSON.parse(fs.readFileSync(vercelPath, 'utf-8'));
assert(Array.isArray(vercelConfig.rewrites), 'R4: vercel.json must have rewrites array');
const apiRewrite = vercelConfig.rewrites.find((r) => r.source === '/api/:path*');
assert(apiRewrite, 'R4: vercel.json must keep /api/:path* rewrite intact');
const spaRewrite = vercelConfig.rewrites.find((r) => r.destination === '/index.html');
assert(spaRewrite, 'R4: vercel.json must have SPA rewrite to /index.html');

const spaRegex = new RegExp(`^${spaRewrite.source}$`);
assert(!spaRegex.test('/robots.txt'), 'R4: vercel.json SPA rewrite must NOT match /robots.txt');
assert(!spaRegex.test('/sitemap.xml'), 'R4: vercel.json SPA rewrite must NOT match /sitemap.xml');
assert(spaRegex.test('/'), 'R4: vercel.json SPA rewrite must match /');
assert(spaRegex.test('/products'), 'R4: vercel.json SPA rewrite must match /products');
assert(spaRegex.test('/product/o3-dune-sculpted-lamp'), 'R4: vercel.json SPA rewrite must match /product/<slug>');

// Verify dist/ artifacts if dist exists
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  assert(fs.existsSync(path.join(distDir, 'robots.txt')), 'R4: dist/robots.txt must exist after build');
  assert(fs.existsSync(path.join(distDir, 'sitemap.xml')), 'R4: dist/sitemap.xml must exist after build');
}

console.log('All SEO verification tests passed successfully!');
