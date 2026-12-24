import importlib
import json
from pathlib import Path

from django.apps import apps as django_apps
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from products.models import Product

# Datos exactos del Google Sheet "Lista para la web" (20 modelos Colección Leora)
EXPECTED_SHEET_PRODUCTS = {
    'o1-gravity-sculpted-lamp': {
        'name': 'Lámpara de mesa Gravedad',
        'price': 160000,
        'original_price': 220000,
        'dimensions': '17 x 17 x 15,9 cm',
        'in_stock': False,
        'description': 'Curvas profundas que se abren y dejan ver la luz desde adentro. Una pieza protagonista para la sala o una consola.',
    },
    'o2-landscape-sculpted-lamp': {
        'name': 'Lámpara de mesa Paisaje',
        'price': 120000,
        'original_price': 130000,
        'dimensions': '17 x 17 x 15,9 cm',
        'in_stock': True,
        'description': 'Relieves sutiles que recuerdan colinas y valles. Sencilla, cálida y fácil de combinar.',
    },
    'o3-dune-sculpted-lamp': {
        'name': 'Lámpara de mesa Duna',
        'price': 130000,
        'original_price': 150000,
        'dimensions': '16,9 x 17 x 16,1 cm',
        'in_stock': True,
        'description': 'Ondas suaves inspiradas en la arena que mueve el viento. Calma y calidez para tu mesa de noche.',
    },
    'o4-flow-sculpted-lamp': {
        'name': 'Lámpara de mesa Flujo',
        'price': 130000,
        'original_price': 150000,
        'dimensions': '16,9 x 17 x 16 cm',
        'in_stock': False,
        'description': 'Líneas que recorren la esfera como agua en movimiento. Luz cálida para una sala acogedora.',
    },
    'o5-wind-sculpted-lamp': {
        'name': 'Lámpara de mesa Viento',
        'price': 160000,
        'original_price': 220000,
        'dimensions': '17 x 17 x 16 cm',
        'in_stock': False,
        'description': 'Pliegues verticales que parecen moldeados por el viento. Crea líneas de luz y sombra que visten cualquier rincón.',
    },
    'o6-lava-sculpted-lamp': {
        'name': 'Lámpara de mesa Lava',
        'price': 160000,
        'original_price': 220000,
        'dimensions': '17 x 17 x 15,8 cm',
        'in_stock': True,
        'description': 'Capas amplias que se envuelven entre sí y dejan escapar un brillo cálido. Escultórica incluso apagada.',
    },
    'o7-coral-sculpted-lamp': {
        'name': 'Lámpara de mesa Coral',
        'price': 160000,
        'original_price': 220000,
        'dimensions': '16,8 x 17 x 15,9 cm',
        'in_stock': True,
        'description': 'Decenas de ramas que rodean la luz como un coral vivo. La pieza que todos van a querer mirar de cerca.',
    },
    'o8-river-sculpted-lamp': {
        'name': 'Lámpara de mesa Río',
        'price': 120000,
        'original_price': 130000,
        'dimensions': '17 x 17 x 16 cm',
        'in_stock': False,
        'description': 'Trazos finos que siguen el curso de un río. Una luz pareja y tranquila para descansar.',
    },
    'o9-reef-sculpted-lamp': {
        'name': 'Lámpara de mesa Arrecife',
        'price': 160000,
        'original_price': 220000,
        'dimensions': '17 x 16,9 x 16,6 cm',
        'in_stock': False,
        'description': 'Textura orgánica inspirada en los arrecifes del océano. Cada relieve cambia con la luz.',
    },
    'o10-growth-sculpted-lamp': {
        'name': 'Lámpara de mesa Brote',
        'price': 160000,
        'original_price': 200000,
        'dimensions': '17 x 16,8 x 16,3 cm',
        'in_stock': False,
        'description': 'Ondas entrelazadas, inspiradas en la forma en que crece la naturaleza. Luz suave con mucho movimiento.',
    },
    'o11-s-ocean-petals-sculpted-mini-lamp': {
        'name': 'Mini lámpara Pétalos de Mar',
        'price': 160000,
        'original_price': 200000,
        'dimensions': '14,8 x 15,8 x 13 cm',
        'in_stock': True,
        'description': 'Capas onduladas con toques de color, abiertas como una flor marina. Un detalle especial para regalar.',
    },
    'o12-s-fire-sculpted-mini-lamp': {
        'name': 'Mini lámpara Fuego',
        'price': 140000,
        'original_price': 170000,
        'dimensions': '15 x 14,5 x 12 cm',
        'in_stock': True,
        'description': 'Exterior negro y un interior naranja que se enciende como una brasa. Carácter fuerte en formato pequeño.',
    },
    'o13-s-erosion-sculpted-mini-lamp': {
        'name': 'Mini lámpara Erosión',
        'price': 120000,
        'original_price': 140000,
        'dimensions': '15 x 15 x 14 cm',
        'in_stock': True,
        'description': 'Capas inspiradas en rocas talladas por el tiempo. Pequeña y con mucha textura.',
    },
    'o14-s-plate-coral-mini-lamp': {
        'name': 'Mini lámpara Coral de Placa',
        'price': 160000,
        'original_price': 200000,
        'dimensions': '18 x 17,9 x 13,8 cm',
        'in_stock': True,
        'description': 'Láminas que se extienden como un coral y dibujan sombras delicadas. Ideal para una repisa o mesa auxiliar.',
    },
    'o15-s-biomorphic-mini-lamp': {
        'name': 'Mini lámpara Biomórfica',
        'price': 140000,
        'original_price': 170000,
        'dimensions': '14,9 x 14,9 x 13,5 cm',
        'in_stock': False,
        'description': 'Su diseño se genera para cada pedido, así que la tuya será única.',
    },
    'o16-s-underwater-bloom-mini-lamp': {
        'name': 'Mini lámpara Flor Submarina',
        'price': 160000,
        'original_price': 200000,
        'dimensions': '12 x 18,1 x 17,3 cm',
        'in_stock': True,
        'description': 'Una silueta que florece hacia arriba, como si la moviera la corriente. Distinta desde cualquier ángulo.',
    },
    'o17-s-beehive-sculpted-mini-lamp': {
        'name': 'Mini lámpara Panal',
        'price': 140000,
        'original_price': 170000,
        'dimensions': '14,5 x 14,5 x 14,1 cm',
        'in_stock': False,
        'description': 'Cientos de celdas inspiradas en un panal llenan la luz de textura.',
    },
    'o18-s-self-organized-mini-lamp': {
        'name': 'Mini lámpara Laberinto',
        'price': 120000,
        'original_price': 140000,
        'dimensions': '15 x 14,9 x 13,9 cm',
        'in_stock': True,
        'description': 'Un patrón continuo, como los que forma la naturaleza por sí sola. Tono cálido y envolvente.',
    },
    'o19-s-frost-mini-lamp': {
        'name': 'Mini lámpara Escarcha',
        'price': 120000,
        'original_price': 140000,
        'dimensions': '15 x 15 x 14,1 cm',
        'in_stock': True,
        'description': 'Relieve delicado inspirado en los cristales de hielo, con luz cálida y suave.',
    },
    'o20-s-magma-mini-lamp': {
        'name': 'Mini lámpara Magma',
        'price': 140000,
        'original_price': 170000,
        'dimensions': '13,3 x 14,9 x 14,1 cm',
        'in_stock': True,
        'description': 'Una forma negra que se abre para mostrar su centro encendido. Perfecta para un estudio o escritorio.',
    },
}


class PrecioLanzamientoDescuentoTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def tearDown(self):
        cache.clear()

    def test_r1_modelo_tiene_campo_original_price_opcional(self):
        """R1/R4: Product tiene el campo opcional original_price (null=True, blank=True)."""
        field = Product._meta.get_field('original_price')
        self.assertTrue(field.null)
        self.assertTrue(field.blank)

    def test_r1_catalogo_leora_json_sincronizado_con_sheet(self):
        """R1: catalogo_leora.json coincide exactamente con los 20 productos del Sheet Lista para la web."""
        repo_root = Path(__file__).resolve().parents[2]
        json_path = repo_root / 'catalogo_leora.json'
        items = json.loads(json_path.read_text(encoding='utf-8'))
        self.assertEqual(len(items), 20)

        by_slug = {item['slug']: item for item in items}
        self.assertEqual(set(by_slug.keys()), set(EXPECTED_SHEET_PRODUCTS.keys()))

        for slug, expected in EXPECTED_SHEET_PRODUCTS.items():
            item = by_slug[slug]
            self.assertEqual(item['name'], expected['name'], f'Nombre incorrecto en JSON para {slug}')
            self.assertEqual(int(item['price']), expected['price'], f'Precio incorrecto en JSON para {slug}')
            self.assertEqual(
                int(item['original_price']),
                expected['original_price'],
                f'original_price incorrecto en JSON para {slug}',
            )
            self.assertEqual(item['dimensions'], expected['dimensions'], f'Dimensiones incorrectas en JSON para {slug}')
            self.assertEqual(item['in_stock'], expected['in_stock'], f'in_stock incorrecto en JSON para {slug}')
            self.assertEqual(item['description'], expected['description'], f'Descripción incorrecta en JSON para {slug}')

    def test_r1_r4_migracion_0009_api_y_reversa(self):
        """R1/R4: La migración 0009 actualiza los 20 modelos, /api/products/ y /api/products/<slug>/ exponen original_price entero o null y es reversible."""
        call_command('seed_lumina_catalog')
        self.assertEqual(Product.objects.filter(collection='leora').count(), 20)

        migration_module = importlib.import_module(
            'products.migrations.0009_precio_lanzamiento_descuento'
        )
        self.assertIn(
            ('products', '0008_catalogo_espanol_y_coherencia'),
            migration_module.Migration.dependencies,
        )

        # Aplicar datos de la migración 0009
        migration_module.aplicar_precios_lanzamiento(django_apps, None)

        # Crear un producto adicional sin descuento (caso límite R4)
        Product.objects.create(
            name='Lámpara Sin Descuento',
            slug='lampara-sin-descuento-test',
            description='Prueba sin precio regular',
            price=180000,
            original_price=None,
            collection='kumo',
            category='Bases',
            is_active=True,
        )

        cache.clear()
        list_res = self.client.get('/api/products/')
        self.assertEqual(list_res.status_code, 200)
        data = list_res.json()

        by_slug = {p['slug']: p for p in data}

        for slug, expected in EXPECTED_SHEET_PRODUCTS.items():
            self.assertIn(slug, by_slug, f'Falta {slug} en /api/products/')
            prod = by_slug[slug]
            self.assertEqual(prod['name'], expected['name'], f'API nombre incorrecto para {slug}')
            self.assertEqual(prod['price'], expected['price'], f'API price incorrecto para {slug}')
            self.assertIsInstance(prod['price'], int)
            self.assertEqual(
                prod['original_price'],
                expected['original_price'],
                f'API original_price incorrecto para {slug}',
            )
            self.assertIsInstance(prod['original_price'], int)
            self.assertEqual(prod['dimensions'], expected['dimensions'], f'API dimensions incorrectas para {slug}')
            self.assertEqual(prod['in_stock'], expected['in_stock'], f'API in_stock incorrecto para {slug}')
            self.assertEqual(prod['description'], expected['description'], f'API description incorrecta para {slug}')

        # R4: producto sin descuento devuelve original_price: null
        sin_desc = by_slug['lampara-sin-descuento-test']
        self.assertIsNone(sin_desc['original_price'])

        # Detalle /api/products/<slug>/ también devuelve original_price como entero
        detail_res = self.client.get('/api/products/o1-gravity-sculpted-lamp/')
        self.assertEqual(detail_res.status_code, 200)
        detail_data = detail_res.json()
        self.assertEqual(detail_data['price'], 160000)
        self.assertEqual(detail_data['original_price'], 220000)
        self.assertIsInstance(detail_data['original_price'], int)

        # Verificar rollback limpio
        migration_module.revertir_precios_lanzamiento(django_apps, None)
        reverted_o1 = Product.objects.get(slug='o1-gravity-sculpted-lamp')
        self.assertIsNone(reverted_o1.original_price)
        self.assertEqual(int(reverted_o1.price), 150000)
        reverted_o15 = Product.objects.get(slug='o15-s-biomorphic-mini-lamp')
        self.assertTrue(reverted_o15.in_stock)
