import importlib
import json
import re
from pathlib import Path

from django.apps import apps as django_apps
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from products.models import Product

EXPECTED_CATALOG = {
    'o1-gravity-sculpted-lamp': ('Lámpara de mesa Gravedad', '17 x 17 x 15,9 cm'),
    'o2-landscape-sculpted-lamp': ('Lámpara de mesa Paisaje', '17 x 17 x 15,9 cm'),
    'o3-dune-sculpted-lamp': ('Lámpara de mesa Duna', '16,9 x 17 x 16,1 cm'),
    'o4-flow-sculpted-lamp': ('Lámpara de mesa Flujo', '16,9 x 17 x 16 cm'),
    'o5-wind-sculpted-lamp': ('Lámpara de mesa Viento', '17 x 17 x 16 cm'),
    'o6-lava-sculpted-lamp': ('Lámpara de mesa Lava', '17 x 17 x 15,8 cm'),
    'o7-coral-sculpted-lamp': ('Lámpara de mesa Coral', '16,8 x 17 x 15,9 cm'),
    'o8-river-sculpted-lamp': ('Lámpara de mesa Río', '17 x 17 x 16 cm'),
    'o9-reef-sculpted-lamp': ('Lámpara de mesa Arrecife', '17 x 16,9 x 16,6 cm'),
    'o10-growth-sculpted-lamp': ('Lámpara de mesa Brote', '17 x 16,8 x 16,3 cm'),
    'o11-s-ocean-petals-sculpted-mini-lamp': ('Mini lámpara Pétalos de Mar', '14,8 x 15,8 x 13 cm'),
    'o12-s-fire-sculpted-mini-lamp': ('Mini lámpara Fuego', '15 x 14,5 x 12 cm'),
    'o13-s-erosion-sculpted-mini-lamp': ('Mini lámpara Erosión', '15 x 15 x 14 cm'),
    'o14-s-plate-coral-mini-lamp': ('Mini lámpara Coral de Placa', '18 x 17,9 x 13,8 cm'),
    'o15-s-biomorphic-mini-lamp': ('Mini lámpara Biomórfica', '14,9 x 14,9 x 13,5 cm'),
    'o16-s-underwater-bloom-mini-lamp': ('Mini lámpara Flor Submarina', '12 x 18,1 x 17,3 cm'),
    'o17-s-beehive-sculpted-mini-lamp': ('Mini lámpara Panal', '14,5 x 14,5 x 14,1 cm'),
    'o18-s-self-organized-mini-lamp': ('Mini lámpara Laberinto', '15 x 14,9 x 13,9 cm'),
    'o19-s-frost-mini-lamp': ('Mini lámpara Escarcha', '15 x 15 x 14,1 cm'),
    'o20-s-magma-mini-lamp': ('Mini lámpara Magma', '13,3 x 14,9 x 14,1 cm'),
}

EXPECTED_0008_CATALOG = {
    'o1-gravity-sculpted-lamp': ('Lámpara de mesa Gravedad', '17 x 17 x 16 cm'),
    'o2-landscape-sculpted-lamp': ('Lámpara de mesa Paisaje', '17 x 17 x 16 cm'),
    'o3-dune-sculpted-lamp': ('Lámpara de mesa Duna', '17 x 17 x 16 cm'),
    'o4-flow-sculpted-lamp': ('Lámpara de mesa Flujo', '17 x 17 x 16 cm'),
    'o5-wind-sculpted-lamp': ('Lámpara de mesa Viento', '17 x 17 x 16 cm'),
    'o6-lava-sculpted-lamp': ('Lámpara de mesa Lava', '17 x 17 x 16 cm'),
    'o7-coral-sculpted-lamp': ('Lámpara de mesa Coral', '17 x 17 x 16 cm'),
    'o8-river-sculpted-lamp': ('Lámpara de mesa Río', '17 x 17 x 16 cm'),
    'o9-reef-sculpted-lamp': ('Lámpara de mesa Arrecife', '17 x 17 x 17 cm'),
    'o10-growth-sculpted-lamp': ('Lámpara de mesa Brote', '17 x 17 x 16 cm'),
    'o11-s-ocean-petals-sculpted-mini-lamp': ('Mini lámpara Pétalos de Océano', '15 x 16 x 13 cm'),
    'o12-s-fire-sculpted-mini-lamp': ('Mini lámpara Fuego', '15 x 15 x 12 cm'),
    'o13-s-erosion-sculpted-mini-lamp': ('Mini lámpara Erosión', '15 x 15 x 14 cm'),
    'o14-s-plate-coral-mini-lamp': ('Mini lámpara Coral Plano', '18 x 18 x 14 cm'),
    'o15-s-biomorphic-mini-lamp': ('Mini lámpara Biomórfica', '15 x 15 x 14 cm'),
    'o16-s-underwater-bloom-mini-lamp': ('Mini lámpara Flor Marina', '12 x 18 x 17 cm'),
    'o17-s-beehive-sculpted-mini-lamp': ('Mini lámpara Panal', '15 x 15 x 14 cm'),
    'o18-s-self-organized-mini-lamp': ('Mini lámpara Armonía', '15 x 15 x 14 cm'),
    'o19-s-frost-mini-lamp': ('Mini lámpara Escarcha', '15 x 15 x 14 cm'),
    'o20-s-magma-mini-lamp': ('Mini lámpara Magma', '13 x 15 x 14 cm'),
}

PREFIX_RE = re.compile(r'\bO\d{1,2}(?:-S)?\b', re.IGNORECASE)


class CatalogoEspanolMigrationAndApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def tearDown(self):
        cache.clear()

    def test_r1_r2_catalogo_leora_json_limpio_en_espanol_y_cm(self):
        """R1/R2: catalogo_leora.json tiene los 20 productos en español limpio, en cm y sin contradicciones."""
        repo_root = Path(__file__).resolve().parents[2]
        json_path = repo_root / 'catalogo_leora.json'
        self.assertTrue(json_path.exists(), f'No se encontró {json_path}')

        items = json.loads(json_path.read_text(encoding='utf-8'))
        self.assertEqual(len(items), 20)

        by_slug = {item['slug']: item for item in items}
        self.assertEqual(set(by_slug.keys()), set(EXPECTED_CATALOG.keys()))

        for slug, (expected_name, expected_dims) in EXPECTED_CATALOG.items():
            item = by_slug[slug]
            self.assertEqual(item['name'], expected_name, f'Nombre incorrecto para {slug}')
            self.assertNotIn('SCULPTED LAMP', item['name'].upper())
            self.assertNotIn('MINI LAMP', item['name'].upper())
            self.assertIsNone(PREFIX_RE.search(item['name']), f'Prefijo prohibido en {item["name"]}')
            self.assertEqual(item['dimensions'], expected_dims, f'Dimensiones incorrectas para {slug}')
            self.assertNotIn('mm', item['dimensions'].lower())
            self.assertIn('cm', item['dimensions'].lower())
            self.assertGreater(len(item['description']), 50, f'Descripción demasiado breve para {slug}')

        # R2: sin contradicciones
        frost_desc = by_slug['o19-s-frost-mini-lamp']['description'].lower()
        self.assertNotIn('brillo frío', frost_desc)
        self.assertNotIn('brillo frio', frost_desc)
        self.assertIn('cálid', frost_desc)

        biomorphic_item = by_slug['o15-s-biomorphic-mini-lamp']
        self.assertFalse(biomorphic_item['in_stock'])

        wind_desc = by_slug['o5-wind-sculpted-lamp']['description'].lower()
        self.assertNotIn('mayor escala', wind_desc)

    def test_r1_r2_migracion_0008_y_api_products(self):
        """R1/R2: La migración 0008 actualiza los 20 productos por slug, /api/products/ responde en español/cm y es reversible."""
        # Poblar los 20 registros previos (con nombres en inglés y mm)
        call_command('seed_lumina_catalog')
        self.assertEqual(Product.objects.filter(collection='leora').count(), 20)

        migration_module = importlib.import_module(
            'products.migrations.0008_catalogo_espanol_y_coherencia'
        )
        self.assertIn(
            ('products', '0007_product_option_details'),
            migration_module.Migration.dependencies,
        )

        # Ejecutar migración hacia adelante
        migration_module.aplicar_catalogo_espanol(django_apps, None)

        cache.clear()
        response = self.client.get('/api/products/')
        self.assertEqual(response.status_code, 200)
        data = response.json()

        leora_items = [p for p in data if p.get('collection') == 'leora']
        self.assertEqual(len(leora_items), 20)

        by_slug = {p['slug']: p for p in leora_items}
        self.assertEqual(set(by_slug.keys()), set(EXPECTED_0008_CATALOG.keys()))

        for slug, (expected_name, expected_dims) in EXPECTED_0008_CATALOG.items():
            prod = by_slug[slug]
            self.assertEqual(prod['name'], expected_name, f'API devolvió nombre incorrecto para {slug}')
            self.assertNotIn('SCULPTED LAMP', prod['name'].upper())
            self.assertNotIn('MINI LAMP', prod['name'].upper())
            self.assertIsNone(PREFIX_RE.search(prod['name']))
            self.assertEqual(prod['dimensions'], expected_dims, f'API devolvió dimensiones incorrectas para {slug}')
            self.assertNotIn('mm', prod['dimensions'].lower())
            self.assertIn('cm', prod['dimensions'].lower())

        # R2 en respuesta de la API
        self.assertNotIn('brillo frío', by_slug['o19-s-frost-mini-lamp']['description'].lower())
        self.assertIn('cálid', by_slug['o19-s-frost-mini-lamp']['description'].lower())
        self.assertNotIn('para cada pedido', by_slug['o15-s-biomorphic-mini-lamp']['description'].lower())
        self.assertNotIn('mayor escala', by_slug['o5-wind-sculpted-lamp']['description'].lower())

        # Verificar rollback limpio
        migration_module.revertir_catalogo_espanol(django_apps, None)

        reverted = Product.objects.get(slug='o1-gravity-sculpted-lamp')
        self.assertEqual(reverted.name, 'O1 GRAVITY SCULPTED LAMP')
        self.assertIn('mm', reverted.dimensions.lower())
