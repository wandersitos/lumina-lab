import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Running unit tests for 026-catalogo-es-coherencia-movil-imagenes...');

const EXPECTED_LEORA = {
  'o1-gravity-sculpted-lamp': ['Lámpara de mesa Gravedad', '17 x 17 x 15,9 cm'],
  'o2-landscape-sculpted-lamp': ['Lámpara de mesa Paisaje', '17 x 17 x 15,9 cm'],
  'o3-dune-sculpted-lamp': ['Lámpara de mesa Duna', '16,9 x 17 x 16,1 cm'],
  'o4-flow-sculpted-lamp': ['Lámpara de mesa Flujo', '16,9 x 17 x 16 cm'],
  'o5-wind-sculpted-lamp': ['Lámpara de mesa Viento', '17 x 17 x 16 cm'],
  'o6-lava-sculpted-lamp': ['Lámpara de mesa Lava', '17 x 17 x 15,8 cm'],
  'o7-coral-sculpted-lamp': ['Lámpara de mesa Coral', '16,8 x 17 x 15,9 cm'],
  'o8-river-sculpted-lamp': ['Lámpara de mesa Río', '17 x 17 x 16 cm'],
  'o9-reef-sculpted-lamp': ['Lámpara de mesa Arrecife', '17 x 16,9 x 16,6 cm'],
  'o10-growth-sculpted-lamp': ['Lámpara de mesa Brote', '17 x 16,8 x 16,3 cm'],
  'o11-s-ocean-petals-sculpted-mini-lamp': ['Mini lámpara Pétalos de Mar', '14,8 x 15,8 x 13 cm'],
  'o12-s-fire-sculpted-mini-lamp': ['Mini lámpara Fuego', '15 x 14,5 x 12 cm'],
  'o13-s-erosion-sculpted-mini-lamp': ['Mini lámpara Erosión', '15 x 15 x 14 cm'],
  'o14-s-plate-coral-mini-lamp': ['Mini lámpara Coral de Placa', '18 x 17,9 x 13,8 cm'],
  'o15-s-biomorphic-mini-lamp': ['Mini lámpara Biomórfica', '14,9 x 14,9 x 13,5 cm'],
  'o16-s-underwater-bloom-mini-lamp': ['Mini lámpara Flor Submarina', '12 x 18,1 x 17,3 cm'],
  'o17-s-beehive-sculpted-mini-lamp': ['Mini lámpara Panal', '14,5 x 14,5 x 14,1 cm'],
  'o18-s-self-organized-mini-lamp': ['Mini lámpara Laberinto', '15 x 14,9 x 13,9 cm'],
  'o19-s-frost-mini-lamp': ['Mini lámpara Escarcha', '15 x 15 x 14,1 cm'],
  'o20-s-magma-mini-lamp': ['Mini lámpara Magma', '13,3 x 14,9 x 14,1 cm'],
};

const { products, categories } = await import('./src/data/luminaProducts.js');

// R1: 20 lámparas Leora en español limpio con slugs intactos y medidas en cm
const leora = products.filter((p) => p.collection === 'leora');
assert.strictEqual(leora.length, 20, 'R1: luminaProducts.js must contain 20 Leora products');

for (const [slug, [expectedName, expectedDims]] of Object.entries(EXPECTED_LEORA)) {
  const prod = leora.find((p) => p.slug === slug);
  assert(prod, `R1: missing product with slug ${slug}`);
  assert.strictEqual(prod.name, expectedName, `R1: unexpected name for ${slug}: ${prod.name}`);
  assert(!/SCULPTED LAMP|MINI LAMP|\bO\d{1,2}(?:-S)?\b/i.test(prod.name), `R1: English/code token in ${prod.name}`);
  assert.strictEqual(prod.dimensions, expectedDims, `R2: unexpected dimensions for ${slug}: ${prod.dimensions}`);
  assert(!/\bmm\b/i.test(prod.dimensions), `R2: mm found in dimensions for ${slug}`);
  assert(prod.description.length > 50, `R3: description too short for ${slug}`);
}

const sculptedCategory = categories.find((c) => c.id === 'Sculpted');
assert(sculptedCategory && sculptedCategory.name === 'Medianas y grandes', 'R1: Sculpted category label must be Medianas y grandes');

// R2: Sin contradicciones en Escarcha, Biomórfica y Viento
const frost = leora.find((p) => p.slug === 'o19-s-frost-mini-lamp');
assert(!/brillo fr[ií]o/i.test(frost.description), 'R2: Escarcha must not mention brillo frío');
assert(/c[aá]lid/i.test(frost.description), 'R2: Escarcha must describe warm light');

const biomorphic = leora.find((p) => p.slug === 'o15-s-biomorphic-mini-lamp');
assert.strictEqual(biomorphic.inStock, false, 'R2: Biomórfica must be Bajo Demanda (inStock: false)');

const wind = leora.find((p) => p.slug === 'o5-wind-sculpted-lamp');
assert(!/mayor escala/i.test(wind.description), 'R2: Viento must not claim mayor escala');

// R1: Filtros en español (ProductFilters.jsx)
const filtersContent = fs.readFileSync(path.join(__dirname, 'src/components/ProductFilters.jsx'), 'utf-8');
assert(filtersContent.includes("id: 'Sculpted'") && filtersContent.includes("label: 'Medianas y grandes'"), 'R1: ProductFilters must map Sculpted to Medianas y grandes');
assert(filtersContent.includes("id: 'Mini'") && filtersContent.includes("label: 'Mini'"), 'R1: ProductFilters must keep Mini');

// R1 & R5: HomePage.jsx formatos en español + imágenes Cloudinary optimizadas
const homeContent = fs.readFileSync(path.join(__dirname, 'src/pages/HomePage.jsx'), 'utf-8');
assert(homeContent.includes('Medianas y grandes'), 'R1: HomePage must display Medianas y grandes in formats section');
assert(!homeContent.includes('Línea Sculpted'), 'R1: HomePage must not display Línea Sculpted');
assert(!homeContent.includes('O4 Flow'), 'R1: HomePage must use clean Spanish name instead of O4 Flow');
assert(!homeContent.includes('O15-S Biomorphic'), 'R1: HomePage must use clean Spanish name instead of O15-S Biomorphic');

const cloudinaryUrls = homeContent.match(/https:\/\/res\.cloudinary\.com\/[^\s'"]+/g) || [];
assert(cloudinaryUrls.length >= 6, `R5: expected at least 6 Cloudinary URLs in HomePage.jsx, found ${cloudinaryUrls.length}`);
for (const url of cloudinaryUrls) {
  assert(
    url.includes('/upload/f_auto,q_auto,w_'),
    `R5: Cloudinary URL in HomePage.jsx must include /upload/f_auto,q_auto,w_<N>/: ${url}`
  );
}

// R2 & R3: ProductDetailPage.jsx envío aclarado, ficha completa, etiquetas en español y normalizador mm->cm
const detailContent = fs.readFileSync(path.join(__dirname, 'src/pages/ProductDetailPage.jsx'), 'utf-8');
assert(
  detailContent.includes('IVA incluido • Envío a toda Colombia, no incluido en el precio'),
  'R3: ProductDetailPage must clarify shipping not included in price'
);
assert(detailContent.includes('Iluminación'), 'R3: Ficha Técnica must include Iluminación');
assert(detailContent.includes('Socket y bombilla'), 'R3: Ficha Técnica must mention Socket y bombilla LED cálida');
assert(detailContent.includes('Espacio recomendado'), 'R3: Ficha Técnica must include Espacio recomendado');
assert(detailContent.includes('Garantía'), 'R3: Ficha Técnica must include Garantía');
assert(detailContent.includes('defectos de fábrica o daños en el transporte'), 'R3: Garantía must specify factory defects or transport damage');
assert(detailContent.includes('formatDimensionsToCm'), 'R2: ProductDetailPage must define/use formatDimensionsToCm');
assert(detailContent.includes('formatCategoryLabel'), 'R1: ProductDetailPage must translate Sculpted category label');

// Verificar función pura formatDimensionsToCm extraída (sin cargar JSX)
const fnMatch = detailContent.match(/export function formatDimensionsToCm\([\s\S]*?\n\}/);
assert(fnMatch, 'R2: formatDimensionsToCm must be exported from ProductDetailPage.jsx');
const formatDimensionsToCm = new Function(
  `${fnMatch[0].replace(/^export\s+/, '')}; return formatDimensionsToCm;`
)();
assert.strictEqual(formatDimensionsToCm('170 x 170 x 159 mm'), '17 x 17 x 16 cm', 'R2: must convert mm to cm');
assert.strictEqual(formatDimensionsToCm('17 x 17 x 16 cm'), '17 x 17 x 16 cm', 'R2: must keep cm unchanged');

// R4 & R2: ProductCard.jsx WhatsApp visible en móvil sin hover y medidas en cm
const cardContent = fs.readFileSync(path.join(__dirname, 'src/components/ProductCard.jsx'), 'utf-8');
assert(cardContent.includes('formatDimensionsToCm'), 'R2: ProductCard must normalize dimensions to cm');
assert(
  /sm:hidden[\s\S]{0,400}WhatsApp|btn-whatsapp-mobile/i.test(cardContent),
  'R4: ProductCard must render a mobile-visible WhatsApp button (sm:hidden, not hidden sm:flex)'
);

console.log('All 026-catalogo-es-coherencia-movil-imagenes tests passed!');
