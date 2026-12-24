import importlib

from django.apps import apps as django_apps
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from products.admin import ProductOptionAdmin, ProductOptionAssignmentInline
from products.models import (
    Product,
    ProductOption,
    ProductOptionAssignment,
    ProductOptionGroup,
)

EXPECTED_PRECIOS_GRANDES = {
    'o1-gravity-sculpted-lamp': (300000, 360000),
    'o2-landscape-sculpted-lamp': (200000, 220000),
    'o3-dune-sculpted-lamp': (220000, 250000),
    'o4-flow-sculpted-lamp': (220000, 250000),
    'o5-wind-sculpted-lamp': (300000, 360000),
    'o6-lava-sculpted-lamp': (300000, 360000),
    'o7-coral-sculpted-lamp': (300000, 360000),
    'o8-river-sculpted-lamp': (200000, 220000),
    'o9-reef-sculpted-lamp': (300000, 360000),
    'o10-growth-sculpted-lamp': (270000, 330000),
}


class PreciosLamparasGrandesTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def tearDown(self):
        cache.clear()

    def test_r1_modelos_y_admin_tienen_campos_original_price(self):
        """R1: ProductOption.original_price y ProductOptionAssignment.original_price_override existen y están en admin."""
        opt_field = ProductOption._meta.get_field('original_price')
        self.assertTrue(opt_field.null)
        self.assertTrue(opt_field.blank)

        assign_field = ProductOptionAssignment._meta.get_field('original_price_override')
        self.assertTrue(assign_field.null)
        self.assertTrue(assign_field.blank)

        self.assertIn('original_price_override', ProductOptionAssignmentInline.fields)
        self.assertIn('original_price', ProductOptionAdmin.list_display)
        self.assertIn('original_price', ProductOptionAdmin.list_editable)

    def test_r1_migracion_0010_no_crea_registros_en_bd_vacia(self):
        """R1: La migración 0010 solo actualiza asignaciones existentes y no crea registros si la BD está vacía."""
        migration_module = importlib.import_module(
            'products.migrations.0010_precios_lamparas_grandes'
        )
        self.assertIn(
            ('products', '0009_precio_lanzamiento_descuento'),
            migration_module.Migration.dependencies,
        )

        self.assertEqual(ProductOptionAssignment.objects.count(), 0)
        migration_module.aplicar_precios_grandes(django_apps, None)
        self.assertEqual(ProductOptionAssignment.objects.count(), 0)

    def test_r1_r4_migracion_0010_api_y_reversa(self):
        """R1/R4: Migración 0010 actualiza los 10 pares Grande, sincroniza Mediana, expone effective_original_price y revierte limpio."""
        call_command('seed_lumina_catalog')
        mig_0009 = importlib.import_module('products.migrations.0009_precio_lanzamiento_descuento')
        mig_0009.aplicar_precios_lanzamiento(django_apps, None)

        size_group, _ = ProductOptionGroup.objects.get_or_create(
            slug='tamano',
            defaults={'name': 'Tamaño', 'order': 1, 'is_active': True},
        )
        opt_mediana, _ = ProductOption.objects.get_or_create(
            group=size_group,
            slug='mediana',
            defaults={'name': 'Mediana', 'order': 1},
        )
        opt_grande, _ = ProductOption.objects.get_or_create(
            group=size_group,
            slug='grande',
            defaults={'name': 'Grande', 'order': 2},
        )
        opt_grande.original_price = 400000
        opt_grande.save()
        opt_custom_sin_regular, _ = ProductOption.objects.get_or_create(
            group=size_group,
            slug='especial',
            defaults={
                'name': 'Especial',
                'price': 260000,
                'original_price': None,
                'order': 3,
            },
        )

        for slug in EXPECTED_PRECIOS_GRANDES:
            product = Product.objects.get(slug=slug)
            # Simular asignación de Mediana heredada con price_override viejo
            ProductOptionAssignment.objects.update_or_create(
                product=product,
                option=opt_mediana,
                defaults={'price_override': 100000, 'is_visible': True, 'in_stock': True},
            )
            # Simular asignación de Grande existente
            ProductOptionAssignment.objects.update_or_create(
                product=product,
                option=opt_grande,
                defaults={'price_override': 250000, 'is_visible': True, 'in_stock': True},
            )

        # Añadir opción Especial sin original_price en o1 (caso límite R4)
        o1 = Product.objects.get(slug='o1-gravity-sculpted-lamp')
        ProductOptionAssignment.objects.update_or_create(
            product=o1,
            option=opt_custom_sin_regular,
            defaults={'is_visible': True, 'in_stock': True},
        )

        # Añadir otro producto que hereda original_price desde ProductOption (sin override)
        fallback_product = Product.objects.create(
            name='Lámpara Fallback Option',
            slug='lampara-fallback-option',
            description='Prueba fallback effective_original_price',
            price=180000,
            original_price=210000,
            collection='kumo',
            category='sculpted',
            is_active=True,
        )
        ProductOptionAssignment.objects.create(
            product=fallback_product,
            option=opt_grande,
            price_override=310000,
            original_price_override=None,
        )

        migration_module = importlib.import_module(
            'products.migrations.0010_precios_lamparas_grandes'
        )
        migration_module.aplicar_precios_grandes(django_apps, None)

        cache.clear()
        res = self.client.get('/api/products/')
        self.assertEqual(res.status_code, 200)
        by_slug = {p['slug']: p for p in res.json()}

        for slug, (expected_price, expected_orig) in EXPECTED_PRECIOS_GRANDES.items():
            prod_data = by_slug[slug]
            size_groups = [g for g in prod_data['option_groups'] if g['slug'] == 'tamano']
            self.assertEqual(len(size_groups), 1, f'Falta grupo tamano en {slug}')
            opts_by_slug = {o['slug']: o for o in size_groups[0]['options']}

            grande = opts_by_slug['grande']
            self.assertEqual(
                grande['effective_price'],
                expected_price,
                f'R1: effective_price Grande incorrecto en {slug}',
            )
            self.assertEqual(
                grande['effective_original_price'],
                expected_orig,
                f'R1: effective_original_price Grande incorrecto en {slug}',
            )

            mediana = opts_by_slug['mediana']
            self.assertEqual(
                mediana['effective_price'],
                prod_data['price'],
                f'R1: Mediana price_override no sincronizado en {slug}',
            )
            self.assertEqual(
                mediana['effective_original_price'],
                prod_data['original_price'],
                f'R1: Mediana original_price_override no sincronizado en {slug}',
            )

        # Verificar detalle de o1 y caso límite R4 (opción Especial sin original_price)
        detail_res = self.client.get('/api/products/o1-gravity-sculpted-lamp/')
        self.assertEqual(detail_res.status_code, 200)
        detail_tamano = [g for g in detail_res.json()['option_groups'] if g['slug'] == 'tamano'][0]
        detail_opts = {o['slug']: o for o in detail_tamano['options']}
        self.assertEqual(detail_opts['grande']['effective_price'], 300000)
        self.assertEqual(detail_opts['grande']['effective_original_price'], 360000)
        self.assertEqual(detail_opts['especial']['effective_price'], 260000)
        self.assertIsNone(detail_opts['especial']['effective_original_price'])

        # Verificar fallback a option.original_price cuando original_price_override es None
        fallback_tamano = [
            g for g in by_slug['lampara-fallback-option']['option_groups'] if g['slug'] == 'tamano'
        ][0]
        fallback_opts = {o['slug']: o for o in fallback_tamano['options']}
        self.assertEqual(fallback_opts['grande']['effective_original_price'], 400000)

        # Verificar reversa limpia
        migration_module.revertir_precios_grandes(django_apps, None)
        for slug in EXPECTED_PRECIOS_GRANDES:
            assign_grande = ProductOptionAssignment.objects.get(
                product__slug=slug,
                option=opt_grande,
            )
            self.assertIsNone(assign_grande.original_price_override)
            assign_mediana = ProductOptionAssignment.objects.get(
                product__slug=slug,
                option=opt_mediana,
            )
            self.assertIsNone(assign_mediana.original_price_override)
