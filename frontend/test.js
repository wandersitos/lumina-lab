import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Running frontend verification tests (015-home-estudio-iluminacion)...');

const appJsxPath = path.join(__dirname, 'src/App.jsx');
const mainJsxPath = path.join(__dirname, 'src/main.jsx');
const indexPath = path.join(__dirname, 'index.html');
const siteConfigPath = path.join(__dirname, 'src/config/site.js');
const indexCssPath = path.join(__dirname, 'src/index.css');

// 1. Archivos estructurales básicos
assert(fs.existsSync(appJsxPath), 'src/App.jsx must exist');
assert(fs.existsSync(mainJsxPath), 'src/main.jsx must exist');
assert(fs.existsSync(indexPath), 'index.html must exist');
const indexHtml = fs.readFileSync(indexPath, 'utf-8');
assert(/<title>[^<]*Lumina Lab[^<]*<\/title>/i.test(indexHtml), 'index.html must include Lumina Lab in <title>');

// 2. R1: Tokens de diseño e identidad en site.js
assert(fs.existsSync(siteConfigPath), 'R1: src/config/site.js must exist');
const { siteConfig } = await import('./src/config/site.js');
assert(siteConfig, 'R1: siteConfig must be exported');
assert.strictEqual(siteConfig.name, 'Lumina Lab', 'R1: site name must be Lumina Lab');
assert(siteConfig.tagline?.includes('Estudio de Iluminación') || siteConfig.tagline?.includes('Iluminación contemporánea'), 'R1/R4 (015): tagline must reflect Estudio de Iluminación without 3D');
assert(!/3D|PLA|filamento/i.test(siteConfig.tagline || ''), 'R4 (015): siteConfig.tagline must not mention 3D, PLA or filamento');
assert(!/3D|PLA|filamento/i.test(siteConfig.description || ''), 'R4 (015): siteConfig.description must not mention 3D, PLA or filamento');
assert.strictEqual(siteConfig.colors?.primary?.toUpperCase(), '#E07A5F', 'R1: primary color token must be #E07A5F');
assert.strictEqual(siteConfig.colors?.secondary?.toUpperCase(), '#3D405B', 'R1: secondary color token must be #3D405B');
assert.strictEqual(siteConfig.colors?.background?.toUpperCase(), '#FAF9F6', 'R1: background color token must be #FAF9F6');
assert.strictEqual(siteConfig.colors?.text?.toUpperCase(), '#2B2D42', 'R1: text color token must be #2B2D42');

// R2 (002): Canales de contacto en site.js
assert.strictEqual(siteConfig.social?.instagram?.handle, '@luminalab_co', 'R2: instagram handle must be @luminalab_co');
assert.strictEqual(siteConfig.social?.instagram?.url, 'https://www.instagram.com/luminalab_co/', 'R2: instagram url must match');
assert.strictEqual(siteConfig.social?.whatsapp?.number, '+573001234567', 'R2: whatsapp number must be +573001234567');
assert(siteConfig.social?.whatsapp?.url?.includes('573001234567'), 'R2: whatsapp url must include number');

// 3. R3 (003): Componentes de Catálogo
const productCardPath = path.join(__dirname, 'src/components/ProductCard.jsx');
const productGridPath = path.join(__dirname, 'src/components/ProductGrid.jsx');
const productDetailModalPath = path.join(__dirname, 'src/components/ProductDetailModal.jsx');

assert(fs.existsSync(productCardPath), 'R3: src/components/ProductCard.jsx must exist');
assert(fs.existsSync(productGridPath), 'R3: src/components/ProductGrid.jsx must exist');
assert(fs.existsSync(productDetailModalPath), 'R3: src/components/ProductDetailModal.jsx must exist');

// 4. R3 (004): Carrito y Cotización de Envíos
const cartContextPath = path.join(__dirname, 'src/context/CartContext.jsx');
const cartDrawerPath = path.join(__dirname, 'src/components/CartDrawer.jsx');
const shippingCalculatorPath = path.join(__dirname, 'src/components/ShippingCalculator.jsx');

assert(fs.existsSync(cartContextPath), 'R3: src/context/CartContext.jsx must exist');
assert(fs.existsSync(cartDrawerPath), 'R3: src/components/CartDrawer.jsx must exist');
assert(fs.existsSync(shippingCalculatorPath), 'R3: src/components/ShippingCalculator.jsx must exist');

const cartContextContent = fs.readFileSync(cartContextPath, 'utf-8');
assert(cartContextContent.includes('useCart'), 'R3: CartContext must export useCart hook');
assert(cartContextContent.includes('addToCart'), 'R3: CartContext must provide addToCart');
assert(cartContextContent.includes('removeFromCart'), 'R3: CartContext must provide removeFromCart');
assert(cartContextContent.includes('updateQuantity'), 'R3: CartContext must provide updateQuantity');
assert(cartContextContent.includes('localStorage'), 'R3: CartContext must persist cart in localStorage');

const cartDrawerContent = fs.readFileSync(cartDrawerPath, 'utf-8');
assert(!cartDrawerContent.includes('<ShippingCalculator'), 'R1 (020): CartDrawer must not render ShippingCalculator');
assert(!cartDrawerContent.includes('Costo de envío'), 'R2 (020): CartDrawer must not display Costo de envío');
assert(!cartDrawerContent.includes('Calcula tu ciudad'), 'R2 (020): CartDrawer must not display Calcula tu ciudad');
assert(cartDrawerContent.includes('subtotal') || cartDrawerContent.includes('Subtotal'), 'R3: CartDrawer must display subtotal');
assert(cartDrawerContent.includes('total') || cartDrawerContent.includes('Total'), 'R3: CartDrawer must display total');
assert(cartDrawerContent.includes('whatsapp') || cartDrawerContent.includes('WhatsApp'), 'R3: CartDrawer must have WhatsApp order button');

const shippingCalcContent = fs.readFileSync(shippingCalculatorPath, 'utf-8');
assert(shippingCalcContent.includes('/api/shipping/quote/'), 'R3: ShippingCalculator must call /api/shipping/quote/');
assert(shippingCalcContent.includes('Medellín') || shippingCalcContent.includes('Medellin') || shippingCalcContent.includes('Bogotá') || shippingCalcContent.includes('Bogota'), 'R3: ShippingCalculator must list Colombian cities');

const appContent = fs.readFileSync(appJsxPath, 'utf-8');
assert(appContent.includes('CartProvider'), 'R3: App.jsx must wrap application in CartProvider');
assert(appContent.includes('CartDrawer'), 'R3: App.jsx must render CartDrawer');

// 5. R3 (005 / 019): Carrito, pasarela desacoplada y pedidos por WhatsApp
assert(siteConfig.payments, 'R3 (005): siteConfig must have payments section');
assert.strictEqual(siteConfig.payments.gatewayEnabled, false, 'R3 (005): gatewayEnabled must be false by default');
assert.strictEqual(siteConfig.payments.defaultMethod, 'whatsapp', 'R3 (005): defaultMethod must be whatsapp');

assert(cartContextContent.includes('clearCart'), 'R3 (005): CartContext must expose clearCart()');

const checkoutModalPath = path.join(__dirname, 'src/components/CheckoutModal.jsx');
assert(fs.existsSync(checkoutModalPath), 'R3 (005): CheckoutModal.jsx must exist');
const checkoutModalContent = fs.readFileSync(checkoutModalPath, 'utf-8');
assert(checkoutModalContent.includes('/api/checkout/'), 'R3 (005): CheckoutModal must submit to /api/checkout/');
assert(checkoutModalContent.includes('clearCart'), 'R3 (005): CheckoutModal must call clearCart on confirmed order');
assert(checkoutModalContent.includes('wa.me') || checkoutModalContent.includes('WhatsApp'), 'R3 (005): CheckoutModal must include WhatsApp order option');
assert(checkoutModalContent.includes('gatewayEnabled'), 'R3 (005): CheckoutModal must inspect gatewayEnabled setting');

// 019: Checkout temporalmente desmontado del cajón y de la app
assert(!cartDrawerContent.includes('Proceder al Checkout'), 'R2 (019): CartDrawer must not render Proceder al Checkout button');
assert(!appContent.includes('<CheckoutModal'), 'R2 (019): App.jsx must not mount CheckoutModal');
assert(!appContent.includes("import CheckoutModal"), 'R2 (019): App.jsx must not import CheckoutModal');

// =============================================================================
// 6. R1-R3 (008-rediseno-ui): Minimalismo Cálido Nórdico & Elementos de Confianza
// =============================================================================
console.log('Verifying 008-rediseno-ui requirements (Warm Nordic Minimalism)...');

const indexCssContent = fs.readFileSync(indexCssPath, 'utf-8');
const productCardContent = fs.readFileSync(productCardPath, 'utf-8');
const productDetailContent = fs.readFileSync(productDetailModalPath, 'utf-8');

// R1: Navbar flotante con blur translúcido y paleta en index.css
assert(indexCssContent.includes('backdrop-filter') && indexCssContent.includes('blur'), 'R1 (008): index.css must contain backdrop-filter blur for floating glassmorphism navbar/drawers');
assert(indexCssContent.includes('--color-primary: #E07A5F') || indexCssContent.includes('#E07A5F'), 'R1 (008): index.css must define warm terracotta primary color');
assert(indexCssContent.includes('16px'), 'R1 (008): index.css must include 16px soft border-radius scale');

// R1-R3 (015-home-estudio-iluminacion): Navbar, Footer y Home Editorial sin "Estudio de Iluminación"
assert(!appContent.includes('ESTUDIO DE ILUMINACIÓN') && !appContent.includes('Estudio de Iluminación') && !appContent.includes('Estudio de iluminación'), 'App.jsx must not mention Estudio de Iluminación');
assert(!appContent.includes('EDICIONES 3D LIMITADAS'), 'R3 (015): App.jsx topbar must not mention EDICIONES 3D LIMITADAS');
assert(!appContent.includes('STUDIO • 3D LIGHTING'), 'R3 (015): App.jsx navbar must not mention STUDIO • 3D LIGHTING');
assert(appContent.includes('<span>Carrito</span>'), 'R1 (019): App.jsx navbar must show Carrito button text');
assert(appContent.includes('aria-label="Abrir carrito de compra"'), 'R1 (019): App.jsx navbar button must have aria-label="Abrir carrito de compra"');
assert(!appContent.includes('<span>Bolsa</span>'), 'R1 (019): App.jsx navbar must not show Bolsa');

// R1: Footer con información de marca y redes oficiales
assert(appContent.includes('footer') || appContent.includes('Footer') || appContent.includes('site-footer'), 'R1 (008): App.jsx must include structured site footer');
assert(appContent.includes('@luminalab_co'), 'R1 (008): App.jsx footer must include official instagram handle @luminalab_co');

// R2: Badges y estética en tarjetas de producto (opción de colores eliminada por requerimiento)
assert(!productCardContent.includes('color-swatch-btn'), 'R2 (008): ProductCard.jsx must not render color swatches per user request');
assert(productCardContent.includes('Bajo demanda') || productCardContent.includes('Bajo Demanda'), 'R2 (008): ProductCard.jsx must display on-demand badge');
assert(productCardContent.includes('formatCOP') || productCardContent.includes('COP'), 'R2 (008): ProductCard.jsx must format prices in COP');

// R3: Carrito y Checkout con embudo de WhatsApp
assert(cartDrawerContent.includes('whatsapp') || cartDrawerContent.includes('WhatsApp'), 'R3 (008): CartDrawer must have WhatsApp button');
assert(checkoutModalContent.includes('WhatsApp') || checkoutModalContent.includes('wa.me'), 'R3 (008): CheckoutModal must provide WhatsApp order action');

// =============================================================================
// 7. R1-R4 (009-catalogo-astro-lumina): Catálogo Astro Lighting y Datos Lumina Lab
// =============================================================================
console.log('Verifying 009-catalogo-astro-lumina requirements (Astro Lighting & Lumina Catalog)...');

const luminaProductsPath = path.join(__dirname, 'src/data/luminaProducts.js');
const productFiltersPath = path.join(__dirname, 'src/components/ProductFilters.jsx');
const homePagePath = path.join(__dirname, 'src/pages/HomePage.jsx');
const productsPagePath = path.join(__dirname, 'src/pages/ProductsPage.jsx');
const productDetailPagePath = path.join(__dirname, 'src/pages/ProductDetailPage.jsx');

// R1: Navegación limpia y archivos de páginas
assert(fs.existsSync(homePagePath), 'R1 (009): src/pages/HomePage.jsx must exist');
assert(fs.existsSync(productsPagePath), 'R1 (009): src/pages/ProductsPage.jsx must exist');
assert(fs.existsSync(productDetailPagePath), 'R1 (009): src/pages/ProductDetailPage.jsx must exist');
assert(appContent.includes("onNavigate") || appContent.includes("handleNavigate"), 'R1 (009): App.jsx must support navigation between / and /products');
assert(appContent.includes('Inicio'), 'R1 (009): App.jsx navbar must render "Inicio" option');
assert(appContent.includes('Productos'), 'R1 (009): App.jsx navbar must render "Productos" option');
assert(!appContent.includes('href="#bespoke"'), 'R1 (009): App.jsx navbar must not include obsolete bespoke link');

// R2: Componente ProductFilters y vista ProductsPage estilo Astro Lighting
assert(fs.existsSync(productFiltersPath), 'R2 (009): src/components/ProductFilters.jsx must exist');
const productFiltersContent = fs.readFileSync(productFiltersPath, 'utf-8');
assert(productFiltersContent.includes('Colección') || productFiltersContent.includes('coleccion'), 'R2 (009): ProductFilters must filter by collection');
assert(productFiltersContent.includes('Categoría') || productFiltersContent.includes('categoria'), 'R2 (009): ProductFilters must filter by category');
assert(productFiltersContent.includes('Limpiar filtros') || productFiltersContent.includes('btn-clear-filters'), 'R2 (009): ProductFilters must provide clear filters button');

const productsPageContent = fs.readFileSync(productsPagePath, 'utf-8');
assert(productsPageContent.includes('ProductFilters'), 'R2 (009): ProductsPage must render ProductFilters');
assert(productsPageContent.includes('products-count') || productsPageContent.includes('Mostrando'), 'R2 (009): ProductsPage must show dynamic products count');
assert(productsPageContent.includes('sort') || productsPageContent.includes('Ordenar por'), 'R2 (009): ProductsPage must provide sorting');

// R3: Catálogo oficial Lumina Lab importado desde lumina-lab
assert(fs.existsSync(luminaProductsPath), 'R3 (009): src/data/luminaProducts.js must exist');
const { products: luminaProducts, collections: luminaColls } = await import('./src/data/luminaProducts.js');
assert(Array.isArray(luminaColls) && luminaColls.length >= 2, 'R3 (009): collections must contain Leora and Kumo');
assert(luminaColls.some(c => c.id === 'leora'), 'R3 (009): collections must include leora');
assert(luminaColls.some(c => c.id === 'kumo'), 'R3 (009): collections must include kumo');

assert(Array.isArray(luminaProducts) && luminaProducts.length >= 35, 'R3 (009): catalog must contain at least 35 official products');

// Validar lámparas emblemáticas de Leora
const o1Gravity = luminaProducts.find(p => p.slug === 'o1-gravity-sculpted-lamp');
assert(o1Gravity, 'R3 (009): O1 Gravity Sculpted Lamp must exist in catalog');
assert.strictEqual(o1Gravity.price, 160000, 'R1 (028): O1 Gravity launch price must be 160.000 COP');
assert.strictEqual(o1Gravity.category, 'Sculpted', 'R3 (009): O1 Gravity category must be Sculpted');
assert.strictEqual(o1Gravity.collection, 'leora', 'R3 (009): O1 Gravity collection must be leora');

const o11Ocean = luminaProducts.find(p => p.slug === 'o11-s-ocean-petals-sculpted-mini-lamp');
assert(o11Ocean, 'R3 (009): O11-S Ocean Petals Mini Lamp must exist');
assert.strictEqual(o11Ocean.price, 160000, 'R1 (028): O11-S launch price must be 160.000 COP');
assert.strictEqual(o11Ocean.category, 'Mini', 'R3 (009): O11-S category must be Mini');

const o12Fire = luminaProducts.find(p => p.slug === 'o12-s-fire-sculpted-mini-lamp');
assert(o12Fire, 'R3 (009): O12-S Fire Mini Lamp must exist');
assert.strictEqual(o12Fire.price, 140000, 'R1 (028): O12-S launch price must be 140.000 COP');

// Validar productos Kumo
const baseArch = luminaProducts.find(p => p.slug === 'base-arch');
assert(baseArch, 'R3 (009): Base Arch must exist in Kumo series');
assert.strictEqual(baseArch.price, 180000, 'R3 (009): Base Arch price must be 180.000 COP');

// R4: Integración con Bolsa y WhatsApp
assert(productCardContent.includes('addToCart'), 'R4 (009): ProductCard must connect to addToCart');
assert(productCardContent.includes('WhatsApp') || productCardContent.includes('wa.me'), 'R4 (009): ProductCard must provide direct WhatsApp purchase option');
assert(productsPageContent.includes('ProductCard'), 'R4 (009): ProductsPage must render ProductCard in catalog grid');

// =============================================================================
// 8. R1-R4 (010-catalogo-api-django): Catálogo y Filtros Servidos desde API Django
// =============================================================================
console.log('Verifying 010-catalogo-api-django requirements (API Django Catalog & Dynamic Filters)...');

const updatedProductsPageContent = fs.readFileSync(productsPagePath, 'utf-8');
const updatedProductFiltersContent = fs.readFileSync(productFiltersPath, 'utf-8');

// R1/R3: ProductsPage debe conectarse a /api/products/ mediante fetch y manejar loading/error/fallback
assert(updatedProductsPageContent.includes('/api/products/'), 'R3 (010): ProductsPage must fetch /api/products/');
assert(updatedProductsPageContent.includes('loading') || updatedProductsPageContent.includes('isLoading'), 'R3 (010): ProductsPage must handle loading state');
assert(updatedProductsPageContent.includes('officialProducts') || updatedProductsPageContent.includes('fallback') || updatedProductsPageContent.includes('luminaProducts'), 'R3 (010): ProductsPage must maintain fallback to luminaProducts for resilience');

// R4: ProductFilters debe atenuar o deshabilitar opciones cuando el conteo es 0 (count === 0)
assert(updatedProductFiltersContent.includes('count === 0') || updatedProductFiltersContent.includes('count <= 0'), 'R4 (010): ProductFilters must check if count === 0');
assert(updatedProductFiltersContent.includes('opacity-') || updatedProductFiltersContent.includes('disabled') || updatedProductFiltersContent.includes('pointer-events-none'), 'R4 (010): ProductFilters must dim or disable options when count === 0');

// =============================================================================
// 9. BUG 011 (011-productos-desincronizados-bd): Sincronización exacta con BD Django y Proxy
// =============================================================================
console.log('Verifying 011-productos-desincronizados-bd (Vite proxy and DB sync)...');

const viteConfigPath = path.join(__dirname, 'vite.config.js');
assert(fs.existsSync(viteConfigPath), 'vite.config.js must exist');
const viteConfigContent = fs.readFileSync(viteConfigPath, 'utf-8');

// R1: vite.config.js debe configurar proxy para /api hacia http://127.0.0.1:8000 (o localhost:8000)
assert(viteConfigContent.includes('proxy'), 'BUG 011: vite.config.js must configure proxy for /api');
assert(viteConfigContent.includes('/api'), 'BUG 011: vite.config.js proxy must include /api path');
assert(viteConfigContent.includes('8000'), 'BUG 011: vite.config.js proxy must target backend at port 8000');

// R2: ProductsPage.jsx debe resolver la URL del backend dinámicamente y no inicializar con hardcoded 35 productos
assert(!updatedProductsPageContent.includes('useState(officialProducts)'), 'BUG 011: ProductsPage must not initialize state with hardcoded officialProducts');
assert(updatedProductsPageContent.includes('getApiBaseUrl') || updatedProductsPageContent.includes('8000') || updatedProductsPageContent.includes('API_BASE') || updatedProductsPageContent.includes('VITE_API_URL'), 'BUG 011: ProductsPage must resolve API base url');

// =============================================================================
// 10. R1-R4 (015-home-estudio-iluminacion): Rediseño Editorial Estudio de Iluminación
// =============================================================================
console.log('Verifying 015-home-estudio-iluminacion requirements...');

const homePageContent = fs.readFileSync(homePagePath, 'utf-8');
const siteConfigContent = fs.readFileSync(siteConfigPath, 'utf-8');

// R1 & R3: Eliminación total de referencias a 3D, PLA, filamento, 2700K, almidón de maíz u origen vegetal
const forbiddenTerms = [
  /impresi[oó]n\s*3d/i,
  /impresas\s*en\s*3d/i,
  /\bpla\b/i,
  /filamento/i,
  /2700k/i,
  /almid[oó]n\s*de\s*ma[ií]z/i,
  /origen\s*vegetal/i,
];

for (const [fileName, content] of [
  ['HomePage.jsx', homePageContent],
  ['App.jsx', appContent],
  ['site.js', siteConfigContent],
]) {
  for (const term of forbiddenTerms) {
    assert(!term.test(content), `R1/R3 (015): ${fileName} must not contain forbidden term ${term}`);
  }
}

// R1: Hero con galería en grid de 3 fotos y título editorial
assert(homePageContent.includes('Leora-Floral-May-2025_4_ue6skw.jpg'), 'R1 (015): HomePage.jsx must include first Hero photo');
assert(homePageContent.includes('Leora-Floral-May-2025_14_sx1wrx.jpg'), 'R1 (015): HomePage.jsx must include second Hero photo');
assert(homePageContent.includes('Leora-Floral-May-2025_41_fd1yxk.jpg'), 'R1 (015): HomePage.jsx must include third Hero photo');
assert(homePageContent.includes('Iluminación contemporánea de formas escultóricas.'), 'R1 (015): HomePage.jsx must include new Hero title');

// R2: Secciones de portada y FAQ de bombilla LED de luz cálida (sin inalámbricas)
assert(homePageContent.includes('Lámparas de Mesa'), 'R2 (015): HomePage.jsx must include Lámparas de Mesa section');
assert(homePageContent.includes('Medianas y grandes'), 'R1 (026): HomePage.jsx must include Medianas y grandes');
assert(homePageContent.includes('Mini'), 'R1 (026): HomePage.jsx must include Mini');
assert(homePageContent.includes('Proyectos y asesoría'), 'R2 (015): HomePage.jsx must include Proyectos y asesoría section');
assert(homePageContent.includes('Lista para Conectar'), 'R2 (015): HomePage.jsx must include Lista para Conectar pillar');
assert(homePageContent.includes('<details'), 'R2 (015): HomePage.jsx must include <details> FAQ accordion');
assert(!/inal[aá]mbric[oa]/i.test(homePageContent), 'HomePage.jsx must not mention inalámbrico/inalámbrica');
assert(homePageContent.includes('luz cálida'), 'HomePage.jsx must mention luz cálida');

// R4: index.html debe incluir <meta name="description">
assert(/<meta\s+name=["']description["']\s+content=/i.test(indexHtml), 'R4 (015): index.html must include <meta name="description">');

// =============================================================================
// 11. R1-R3 (016-ajustes-envio-stock-social): Sin envío gratis, sin filtro de stock y redes dinámicas
// =============================================================================
console.log('Verifying 016-ajustes-envio-stock-social requirements...');

// R1: App.jsx no debe contener ENVÍO SIN COSTO ni 180.000 en la barra superior
assert(!/ENV[IÍ]O\s+SIN\s+COSTO/i.test(appContent), 'R1 (016): App.jsx must not contain ENVÍO SIN COSTO');
assert(!appContent.includes('180.000'), 'R1 (016): App.jsx must not contain 180.000 in top bar');

// R2: ProductFilters.jsx y ProductsPage.jsx no deben contener En Stock, Disponibilidad ni inStockOnly
assert(!updatedProductFiltersContent.includes('Disponibilidad'), 'R2 (016): ProductFilters.jsx must not contain Disponibilidad');
assert(!updatedProductFiltersContent.includes('En Stock'), 'R2 (016): ProductFilters.jsx must not contain En Stock');
assert(!updatedProductFiltersContent.includes('inStockOnly'), 'R2 (016): ProductFilters.jsx must not contain inStockOnly');
assert(!updatedProductsPageContent.includes('inStockOnly'), 'R2 (016): ProductsPage.jsx must not contain inStockOnly');
assert(!updatedProductsPageContent.includes("params.get('in_stock')") && !updatedProductsPageContent.includes("params.set('in_stock'"), 'R2 (016): ProductsPage.jsx must not contain in_stock query param');

// R3: updateSiteConfigFromContent debe actualizar WhatsApp e Instagram (y derivar instagram.url si solo llega instagram_handle)
const { updateSiteConfigFromContent } = await import('./src/config/site.js');
assert(typeof updateSiteConfigFromContent === 'function', 'R3 (016): updateSiteConfigFromContent must be exported');

updateSiteConfigFromContent({
  whatsapp_number: '+573119998877',
  instagram_handle: '@test_lumina',
  instagram_url: 'https://www.instagram.com/test_lumina/',
});
assert.strictEqual(siteConfig.social.whatsapp.number, '+573119998877', 'R3 (016): whatsapp.number must update from content');
assert(siteConfig.social.whatsapp.url.includes('573119998877'), 'R3 (016): whatsapp.url must update from content');
assert.strictEqual(siteConfig.social.instagram.handle, '@test_lumina', 'R3 (016): instagram.handle must update from content');
assert.strictEqual(siteConfig.social.instagram.url, 'https://www.instagram.com/test_lumina/', 'R3 (016): instagram.url must update from content');

// Si solo llega instagram_handle, debe derivar instagram.url
updateSiteConfigFromContent({
  instagram_handle: '@otro_estudio',
});
assert.strictEqual(siteConfig.social.instagram.handle, '@otro_estudio', 'R3 (016): instagram.handle must update when only handle is provided');
assert.strictEqual(siteConfig.social.instagram.url, 'https://www.instagram.com/otro_estudio/', 'R3 (016): instagram.url must be derived from instagram_handle when instagram_url is omitted');

// App.jsx (incluyendo menú móvil) no debe hardcodear Instagram @luminalab_co
assert(!appContent.includes('Instagram @luminalab_co'), 'R3 (016): App.jsx mobile menu must use siteConfig.social.instagram.handle instead of hardcoded @luminalab_co');

// =============================================================================
// 12. R1-R2 (022-tecnologia-luz-led-y-zoom-imagen): Tecnología LED y encuadre cuadrado
// =============================================================================
console.log('Verifying 022-tecnologia-luz-led-y-zoom-imagen requirements...');

const detailPageContent = fs.readFileSync(productDetailPagePath, 'utf-8');
const detailModalPath = path.join(__dirname, 'src/components/ProductDetailModal.jsx');
const detailModalContent = fs.readFileSync(detailModalPath, 'utf-8');

// R1: Tecnología de luz debe ser LED (sin E27)
assert(!detailPageContent.includes('E27'), 'R1 (022): ProductDetailPage.jsx must not mention E27');
assert(!detailModalContent.includes('E27'), 'R1 (022): ProductDetailModal.jsx must not mention E27');
assert(detailPageContent.includes('>LED<'), 'R1 (022): ProductDetailPage.jsx must display LED');
assert(detailModalContent.includes('>LED<'), 'R1 (022): ProductDetailModal.jsx must display LED');

// R2: Imagen principal en formato cuadrado estándar igual al listado (aspect-square + object-cover sin zoom hover)
assert(!detailPageContent.includes('sm:aspect-[4/5]'), 'R2 (022): ProductDetailPage.jsx must use standard square aspect-square instead of sm:aspect-[4/5]');
assert(!detailPageContent.includes('group-hover:scale-105'), 'R2 (022): ProductDetailPage.jsx must not zoom main image with group-hover:scale-105');
assert(detailPageContent.includes('object-cover object-center'), 'R2 (022): ProductDetailPage.jsx main image must use object-cover object-center');

// =============================================================================
// 13. R1-R2 (023-tamanos-precio-tiempo-dimensiones-y-sin-material): Sin Material y detalles por tamaño
// =============================================================================
console.log('Verifying 023-tamanos-precio-tiempo-dimensiones-y-sin-material requirements...');

// R1: Sin texto Material en ProductDetailPage.jsx ni ProductDetailModal.jsx
assert(!/material/i.test(detailPageContent), 'R1 (023): ProductDetailPage.jsx must not contain Material');
assert(!/material/i.test(detailModalContent), 'R1 (023): ProductDetailModal.jsx must not contain Material');

// R2: Uso de effective_price, effective_dimensions y effective_production_time
for (const [name, content] of [
  ['ProductDetailPage.jsx', detailPageContent],
  ['ProductDetailModal.jsx', detailModalContent],
]) {
  assert(content.includes('effective_price'), `R2 (023): ${name} must use effective_price`);
  assert(content.includes('effective_dimensions'), `R2 (023): ${name} must use effective_dimensions`);
  assert(content.includes('effective_production_time'), `R2 (023): ${name} must use effective_production_time`);
}

assert(productCardContent.includes('effective_price'), 'R2 (023): ProductCard.jsx must support effective_price');
assert(cartContextContent.includes('productionTime'), 'R2 (023): CartContext.jsx must store productionTime');
assert(cartDrawerContent.includes('productionTime'), 'R2 (023): CartDrawer.jsx must display productionTime');

// =============================================================================
// 14. R1-R4 (024-carrusel-imagenes-producto): Carrusel de imágenes y sin "Elegir opciones"
// =============================================================================
console.log('Verifying 024-carrusel-imagenes-producto requirements...');

assert(productCardContent.includes('snap-x') && productCardContent.includes('snap-mandatory'), 'R1-R2 (024): ProductCard.jsx must support horizontal touch scroll-snap');
assert(productCardContent.includes('Imagen anterior') && productCardContent.includes('Siguiente imagen'), 'R1 (024): ProductCard.jsx must include prev/next arrow buttons');
assert(!productCardContent.includes('Elegir opciones') && !productCardContent.includes('btn-choose-options'), 'R4 (024): ProductCard.jsx must not render Elegir opciones button');

assert(detailPageContent.includes('snap-x') && detailPageContent.includes('snap-mandatory'), 'R1-R2 (024): ProductDetailPage.jsx must support horizontal touch scroll-snap');
assert(detailPageContent.includes('Imagen anterior') && detailPageContent.includes('Siguiente imagen'), 'R1 (024): ProductDetailPage.jsx must include prev/next arrow buttons');

// =============================================================================
// 15. R1-R3 (025-tamanos-seleccionables-en-card): Selector de tamaño en ProductCard
// =============================================================================
console.log('Verifying 025-tamanos-seleccionables-en-card requirements...');

assert(productCardContent.includes('selectedSizeSlug'), 'R1 (025): ProductCard.jsx must manage selectedSizeSlug state');
assert(productCardContent.includes('aria-pressed'), 'R1 (025): ProductCard.jsx size buttons must expose aria-pressed');
assert(productCardContent.indexOf('const hasPriceRange') < productCardContent.indexOf('const displayPriceText'), 'R3 (025): hasPriceRange must be declared before displayPriceText (no TDZ)');
assert(productCardContent.includes('Boolean(selectedSizeOption)'), 'R2 (025): ProductCard.jsx must allow + Añadir a la Bolsa when size option is selected');
assert(productCardContent.includes('effectiveDimensions'), 'R2 (025): ProductCard.jsx must compute effectiveDimensions for selected size');
assert(productCardContent.includes('selectedOptionsPayload'), 'R2 (025): ProductCard.jsx must pass selectedOptionsPayload to addToCart');

console.log('All frontend verification tests passed successfully!');
