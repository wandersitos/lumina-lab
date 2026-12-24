import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Running unit tests for 029-precios-lamparas-grandes...');

const detailContent = fs.readFileSync(
  path.join(__dirname, 'src/pages/ProductDetailPage.jsx'),
  'utf-8'
);
const cardContent = fs.readFileSync(
  path.join(__dirname, 'src/components/ProductCard.jsx'),
  'utf-8'
);

const discountMatch = detailContent.match(/export function computeLaunchDiscount\([\s\S]*?\n\}/);
assert(discountMatch, 'computeLaunchDiscount must be exported from ProductDetailPage.jsx');
const computeLaunchDiscount = new Function(
  `${discountMatch[0].replace(/^export\s+/, '')}; return computeLaunchDiscount;`
)();

const resolveMatch = detailContent.match(/export function resolveEffectiveOriginalPrice\([\s\S]*?\n\}/);
assert(
  resolveMatch,
  'R2/R3/R4: resolveEffectiveOriginalPrice must be exported from ProductDetailPage.jsx'
);
const resolveEffectiveOriginalPrice = new Function(
  `${resolveMatch[0].replace(/^export\s+/, '')}; return resolveEffectiveOriginalPrice;`
)();

// R2/R3: Los 4 niveles de precios Grandes (Principal, Destacada, Texturizada, Esencial)
const TIERS = [
  { label: 'Principal (O1/O5/O6/O7/O9)', price: 300000, original: 360000, expectedPercent: 17 },
  { label: 'Destacada (O10 Brote)', price: 270000, original: 330000, expectedPercent: 18 },
  { label: 'Texturizada (O3/O4)', price: 220000, original: 250000, expectedPercent: 12 },
  { label: 'Esencial (O2/O8)', price: 200000, original: 220000, expectedPercent: 9 },
];

const baseProduct = {
  slug: 'o1-gravity-sculpted-lamp',
  price: 160000,
  original_price: 220000,
};

for (const tier of TIERS) {
  const grandeOpt = {
    slug: 'grande',
    name: 'Grande',
    effective_price: tier.price,
    effective_original_price: tier.original,
    price_delta: 0,
  };
  const resolvedOrig = resolveEffectiveOriginalPrice(baseProduct, [grandeOpt], grandeOpt, 0);
  assert.strictEqual(
    resolvedOrig,
    tier.original,
    `R2/R3: expected originalPrice ${tier.original} for ${tier.label}`
  );
  const disc = computeLaunchDiscount(tier.price, resolvedOrig);
  assert.strictEqual(disc.hasDiscount, true, `R2/R3: expected discount for ${tier.label}`);
  assert.strictEqual(
    disc.discountPercent,
    tier.expectedPercent,
    `R2/R3: expected -${tier.expectedPercent}% for ${tier.label}, got -${disc.discountPercent}%`
  );
  assert.strictEqual(disc.originalPrice, tier.original);
}

// Con extraDelta de otra opción (ej. conexión +10.000)
const grandePrincipal = {
  slug: 'grande',
  effective_price: 300000,
  effective_original_price: 360000,
};
assert.strictEqual(
  resolveEffectiveOriginalPrice(baseProduct, [grandePrincipal], grandePrincipal, 10000),
  370000,
  'R3: resolveEffectiveOriginalPrice must add extraDelta when option has effective_original_price'
);

// R4: Opción con effective_price propio pero SIN effective_original_price NO hereda product.original_price
const ownPriceNoOriginal = {
  slug: 'especial',
  effective_price: 260000,
  effective_original_price: null,
};
const resolvedNoOrig = resolveEffectiveOriginalPrice(
  baseProduct,
  [ownPriceNoOriginal],
  ownPriceNoOriginal,
  0
);
assert.strictEqual(
  resolvedNoOrig,
  null,
  'R4: option with own effective_price and null effective_original_price must return null'
);
assert.strictEqual(
  computeLaunchDiscount(260000, resolvedNoOrig).hasDiscount,
  false,
  'R4: option without effective_original_price must not show discount'
);

// R4: Opción con effective_original_price <= effective_price no muestra descuento
const equalOrigOpt = {
  slug: 'grande',
  effective_price: 300000,
  effective_original_price: 300000,
};
assert.strictEqual(
  computeLaunchDiscount(
    300000,
    resolveEffectiveOriginalPrice(baseProduct, [equalOrigOpt], equalOrigOpt, 0)
  ).hasDiscount,
  false,
  'R4: equal effective_original_price must not show 0% discount'
);

// Sin opción con precio propio: hereda product.original_price
assert.strictEqual(
  resolveEffectiveOriginalPrice(baseProduct, [], null, 0),
  220000,
  'Product without ownPriceOption must fall back to product.original_price'
);

// R2: ProductCard.jsx usa resolveEffectiveOriginalPrice y renderiza descuento + aviso
assert(
  cardContent.includes('resolveEffectiveOriginalPrice'),
  'R2: ProductCard.jsx must import and use resolveEffectiveOriginalPrice'
);
assert(cardContent.includes('line-through'), 'R2: ProductCard.jsx must render line-through');
assert(cardContent.includes('1 de feb'), 'R2: ProductCard.jsx must render launch date notice');

// R3: ProductDetailPage.jsx usa resolveEffectiveOriginalPrice, preserva invariantes editoriales
assert(
  detailContent.includes('resolveEffectiveOriginalPrice('),
  'R3: ProductDetailPage.jsx must call resolveEffectiveOriginalPrice'
);
assert(
  detailContent.includes('Precio de lanzamiento hasta el 1 de febrero'),
  'R3: ProductDetailPage.jsx must render exact launch notice'
);
assert(detailContent.includes('>LED<'), 'ProductDetailPage.jsx must preserve >LED<');
assert(!/\b3D\b/i.test(detailContent), 'ProductDetailPage.jsx must not mention 3D');
assert(!/\bPLA\b/i.test(detailContent), 'ProductDetailPage.jsx must not mention PLA');
assert(!/material/i.test(detailContent), 'ProductDetailPage.jsx must not mention material');
assert(
  !detailContent.includes('Envío asegurado'),
  'ProductDetailPage.jsx must not mention Envío asegurado'
);

console.log('All 029-precios-lamparas-grandes tests passed!');
