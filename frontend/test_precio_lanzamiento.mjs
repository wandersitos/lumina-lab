import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

console.log('Running unit tests for 028-precio-lanzamiento-descuento...');

const EXPECTED_SHEET = {
  'o1-gravity-sculpted-lamp': {
    name: 'Lámpara de mesa Gravedad',
    price: 160000,
    original_price: 220000,
    dimensions: '17 x 17 x 15,9 cm',
    inStock: false,
    description: 'Curvas profundas que se abren y dejan ver la luz desde adentro. Una pieza protagonista para la sala o una consola.',
    discount: 27,
  },
  'o2-landscape-sculpted-lamp': {
    name: 'Lámpara de mesa Paisaje',
    price: 120000,
    original_price: 130000,
    dimensions: '17 x 17 x 15,9 cm',
    inStock: true,
    description: 'Relieves sutiles que recuerdan colinas y valles. Sencilla, cálida y fácil de combinar.',
    discount: 8,
  },
  'o3-dune-sculpted-lamp': {
    name: 'Lámpara de mesa Duna',
    price: 130000,
    original_price: 150000,
    dimensions: '16,9 x 17 x 16,1 cm',
    inStock: true,
    description: 'Ondas suaves inspiradas en la arena que mueve el viento. Calma y calidez para tu mesa de noche.',
    discount: 13,
  },
  'o4-flow-sculpted-lamp': {
    name: 'Lámpara de mesa Flujo',
    price: 130000,
    original_price: 150000,
    dimensions: '16,9 x 17 x 16 cm',
    inStock: false,
    description: 'Líneas que recorren la esfera como agua en movimiento. Luz cálida para una sala acogedora.',
    discount: 13,
  },
  'o5-wind-sculpted-lamp': {
    name: 'Lámpara de mesa Viento',
    price: 160000,
    original_price: 220000,
    dimensions: '17 x 17 x 16 cm',
    inStock: false,
    description: 'Pliegues verticales que parecen moldeados por el viento. Crea líneas de luz y sombra que visten cualquier rincón.',
    discount: 27,
  },
  'o6-lava-sculpted-lamp': {
    name: 'Lámpara de mesa Lava',
    price: 160000,
    original_price: 220000,
    dimensions: '17 x 17 x 15,8 cm',
    inStock: true,
    description: 'Capas amplias que se envuelven entre sí y dejan escapar un brillo cálido. Escultórica incluso apagada.',
    discount: 27,
  },
  'o7-coral-sculpted-lamp': {
    name: 'Lámpara de mesa Coral',
    price: 160000,
    original_price: 220000,
    dimensions: '16,8 x 17 x 15,9 cm',
    inStock: true,
    description: 'Decenas de ramas que rodean la luz como un coral vivo. La pieza que todos van a querer mirar de cerca.',
    discount: 27,
  },
  'o8-river-sculpted-lamp': {
    name: 'Lámpara de mesa Río',
    price: 120000,
    original_price: 130000,
    dimensions: '17 x 17 x 16 cm',
    inStock: false,
    description: 'Trazos finos que siguen el curso de un río. Una luz pareja y tranquila para descansar.',
    discount: 8,
  },
  'o9-reef-sculpted-lamp': {
    name: 'Lámpara de mesa Arrecife',
    price: 160000,
    original_price: 220000,
    dimensions: '17 x 16,9 x 16,6 cm',
    inStock: false,
    description: 'Textura orgánica inspirada en los arrecifes del océano. Cada relieve cambia con la luz.',
    discount: 27,
  },
  'o10-growth-sculpted-lamp': {
    name: 'Lámpara de mesa Brote',
    price: 160000,
    original_price: 200000,
    dimensions: '17 x 16,8 x 16,3 cm',
    inStock: false,
    description: 'Ondas entrelazadas, inspiradas en la forma en que crece la naturaleza. Luz suave con mucho movimiento.',
    discount: 20,
  },
  'o11-s-ocean-petals-sculpted-mini-lamp': {
    name: 'Mini lámpara Pétalos de Mar',
    price: 160000,
    original_price: 200000,
    dimensions: '14,8 x 15,8 x 13 cm',
    inStock: true,
    description: 'Capas onduladas con toques de color, abiertas como una flor marina. Un detalle especial para regalar.',
    discount: 20,
  },
  'o12-s-fire-sculpted-mini-lamp': {
    name: 'Mini lámpara Fuego',
    price: 140000,
    original_price: 170000,
    dimensions: '15 x 14,5 x 12 cm',
    inStock: true,
    description: 'Exterior negro y un interior naranja que se enciende como una brasa. Carácter fuerte en formato pequeño.',
    discount: 18,
  },
  'o13-s-erosion-sculpted-mini-lamp': {
    name: 'Mini lámpara Erosión',
    price: 120000,
    original_price: 140000,
    dimensions: '15 x 15 x 14 cm',
    inStock: true,
    description: 'Capas inspiradas en rocas talladas por el tiempo. Pequeña y con mucha textura.',
    discount: 14,
  },
  'o14-s-plate-coral-mini-lamp': {
    name: 'Mini lámpara Coral de Placa',
    price: 160000,
    original_price: 200000,
    dimensions: '18 x 17,9 x 13,8 cm',
    inStock: true,
    description: 'Láminas que se extienden como un coral y dibujan sombras delicadas. Ideal para una repisa o mesa auxiliar.',
    discount: 20,
  },
  'o15-s-biomorphic-mini-lamp': {
    name: 'Mini lámpara Biomórfica',
    price: 140000,
    original_price: 170000,
    dimensions: '14,9 x 14,9 x 13,5 cm',
    inStock: false,
    description: 'Su diseño se genera para cada pedido, así que la tuya será única.',
    discount: 18,
  },
  'o16-s-underwater-bloom-mini-lamp': {
    name: 'Mini lámpara Flor Submarina',
    price: 160000,
    original_price: 200000,
    dimensions: '12 x 18,1 x 17,3 cm',
    inStock: true,
    description: 'Una silueta que florece hacia arriba, como si la moviera la corriente. Distinta desde cualquier ángulo.',
    discount: 20,
  },
  'o17-s-beehive-sculpted-mini-lamp': {
    name: 'Mini lámpara Panal',
    price: 140000,
    original_price: 170000,
    dimensions: '14,5 x 14,5 x 14,1 cm',
    inStock: false,
    description: 'Cientos de celdas inspiradas en un panal llenan la luz de textura.',
    discount: 18,
  },
  'o18-s-self-organized-mini-lamp': {
    name: 'Mini lámpara Laberinto',
    price: 120000,
    original_price: 140000,
    dimensions: '15 x 14,9 x 13,9 cm',
    inStock: true,
    description: 'Un patrón continuo, como los que forma la naturaleza por sí sola. Tono cálido y envolvente.',
    discount: 14,
  },
  'o19-s-frost-mini-lamp': {
    name: 'Mini lámpara Escarcha',
    price: 120000,
    original_price: 140000,
    dimensions: '15 x 15 x 14,1 cm',
    inStock: true,
    description: 'Relieve delicado inspirado en los cristales de hielo, con luz cálida y suave.',
    discount: 14,
  },
  'o20-s-magma-mini-lamp': {
    name: 'Mini lámpara Magma',
    price: 140000,
    original_price: 170000,
    dimensions: '13,3 x 14,9 x 14,1 cm',
    inStock: true,
    description: 'Una forma negra que se abre para mostrar su centro encendido. Perfecta para un estudio o escritorio.',
    discount: 18,
  },
};

// R1: luminaProducts.js y catalogo_leora.json sincronizados con el Sheet
const { products } = await import('./src/data/luminaProducts.js');
const leora = products.filter((p) => p.collection === 'leora');
assert.strictEqual(leora.length, 20, 'R1: luminaProducts.js must contain 20 Leora products');

const jsonCatalog = JSON.parse(fs.readFileSync(path.join(repoRoot, 'catalogo_leora.json'), 'utf-8'));
assert.strictEqual(jsonCatalog.length, 20, 'R1: catalogo_leora.json must contain 20 products');

for (const [slug, expected] of Object.entries(EXPECTED_SHEET)) {
  const jsProd = leora.find((p) => p.slug === slug);
  assert(jsProd, `R1: missing ${slug} in luminaProducts.js`);
  assert.strictEqual(jsProd.name, expected.name, `R1: luminaProducts.js name mismatch for ${slug}`);
  assert.strictEqual(jsProd.price, expected.price, `R1: luminaProducts.js price mismatch for ${slug}`);
  assert.strictEqual(jsProd.original_price, expected.original_price, `R1: luminaProducts.js original_price mismatch for ${slug}`);
  assert.strictEqual(jsProd.dimensions, expected.dimensions, `R1: luminaProducts.js dimensions mismatch for ${slug}`);
  assert.strictEqual(jsProd.inStock, expected.inStock, `R1: luminaProducts.js inStock mismatch for ${slug}`);
  assert.strictEqual(jsProd.description, expected.description, `R1: luminaProducts.js description mismatch for ${slug}`);

  const jsonProd = jsonCatalog.find((p) => p.slug === slug);
  assert(jsonProd, `R1: missing ${slug} in catalogo_leora.json`);
  assert.strictEqual(jsonProd.name, expected.name, `R1: catalogo_leora.json name mismatch for ${slug}`);
  assert.strictEqual(Number(jsonProd.price), expected.price, `R1: catalogo_leora.json price mismatch for ${slug}`);
  assert.strictEqual(Number(jsonProd.original_price), expected.original_price, `R1: catalogo_leora.json original_price mismatch for ${slug}`);
  assert.strictEqual(jsonProd.dimensions, expected.dimensions, `R1: catalogo_leora.json dimensions mismatch for ${slug}`);
  assert.strictEqual(jsonProd.in_stock, expected.inStock, `R1: catalogo_leora.json in_stock mismatch for ${slug}`);
  assert.strictEqual(jsonProd.description, expected.description, `R1: catalogo_leora.json description mismatch for ${slug}`);
}

// R2, R3, R4: computeLaunchDiscount en ProductDetailPage.jsx
const detailContent = fs.readFileSync(path.join(__dirname, 'src/pages/ProductDetailPage.jsx'), 'utf-8');
const cardContent = fs.readFileSync(path.join(__dirname, 'src/components/ProductCard.jsx'), 'utf-8');

const fnMatch = detailContent.match(/export function computeLaunchDiscount\([\s\S]*?\n\}/);
assert(fnMatch, 'R2/R3/R4: computeLaunchDiscount must be exported from ProductDetailPage.jsx');
const computeLaunchDiscount = new Function(
  `${fnMatch[0].replace(/^export\s+/, '')}; return computeLaunchDiscount;`
)();

for (const [slug, expected] of Object.entries(EXPECTED_SHEET)) {
  const res = computeLaunchDiscount(expected.price, expected.original_price);
  assert.strictEqual(res.hasDiscount, true, `R2/R3: expected discount for ${slug}`);
  assert.strictEqual(res.discountPercent, expected.discount, `R2/R3: unexpected discount% for ${slug}`);
  assert.strictEqual(res.originalPrice, expected.original_price, `R2/R3: unexpected originalPrice for ${slug}`);
}

// R4: casos límite (null, undefined, igual, menor que effectivePrice)
assert.strictEqual(computeLaunchDiscount(160000, null).hasDiscount, false, 'R4: null original_price must not show discount');
assert.strictEqual(computeLaunchDiscount(160000, undefined).hasDiscount, false, 'R4: undefined original_price must not show discount');
assert.strictEqual(computeLaunchDiscount(160000, 160000).hasDiscount, false, 'R4: equal original_price must not show 0% discount');
assert.strictEqual(computeLaunchDiscount(250000, 220000).hasDiscount, false, 'R4: higher effectivePrice (size option) must not show negative discount');

// R2: ProductCard.jsx muestra tachado, descuento y referencia de lanzamiento hasta el 1 de febrero
assert(cardContent.includes('computeLaunchDiscount'), 'R2: ProductCard must use computeLaunchDiscount');
assert(cardContent.includes('line-through'), 'R2: ProductCard must render line-through for original_price');
assert(cardContent.includes('1 de feb'), 'R2: ProductCard must reference launch period until Feb 1');

// R3: ProductDetailPage.jsx muestra tachado, descuento, aviso exacto, sin "Envío asegurado", sin 3D/PLA/material
assert(detailContent.includes('computeLaunchDiscount'), 'R3: ProductDetailPage must use computeLaunchDiscount');
assert(detailContent.includes('line-through'), 'R3: ProductDetailPage must render line-through for original_price');
assert(detailContent.includes('Precio de lanzamiento hasta el 1 de febrero'), 'R3: ProductDetailPage must display exact launch notice');
assert(
  detailContent.includes('IVA incluido • Envío a toda Colombia, no incluido en el precio'),
  'R3: ProductDetailPage must display updated shipping notice under price'
);
assert(!detailContent.includes('Envío asegurado'), 'R3: ProductDetailPage must not mention Envío asegurado');
assert(!/\b3D\b/i.test(detailContent), 'R3: ProductDetailPage must not mention 3D');
assert(!/\bPLA\b/i.test(detailContent), 'R3: ProductDetailPage must not mention PLA');
assert(!/material/i.test(detailContent), 'R3: ProductDetailPage must not mention material');
assert(detailContent.includes('>LED<'), 'R3: ProductDetailPage must keep >LED< invariant');
assert(/socket con cable/i.test(detailContent), 'R3: ProductDetailPage must mention socket con cable');

console.log('All 028-precio-lanzamiento-descuento tests passed!');
