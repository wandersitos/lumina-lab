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


PRECIOS_VIEJOS_MEDIANO = {
    'o1-gravity-sculpted-lamp': 150000,
    'o2-landscape-sculpted-lamp': 100000,
    'o3-dune-sculpted-lamp': 125000,
    'o4-flow-sculpted-lamp': 125000,
    'o5-wind-sculpted-lamp': 150000,
    'o6-lava-sculpted-lamp': 150000,
    'o7-coral-sculpted-lamp': 150000,
    'o8-river-sculpted-lamp': 100000,
    'o9-reef-sculpted-lamp': 150000,
    'o10-growth-sculpted-lamp': 125000,
}


class SincronizarOpcionMedianoTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def tearDown(self):
        cache.clear()

    def test_r2_migracion_0011_bd_vacia_y_dependencia(self):
        """R2: La migración 0011 depende de 0010 y no falla ni crea registros en BD vacía."""
        migration_module = importlib.import_module(
            'products.migrations.0011_sincronizar_opcion_mediano'
        )
        self.assertIn(
            ('products', '0010_precios_lamparas_grandes'),
            migration_module.Migration.dependencies,
        )

        self.assertEqual(Product.objects.count(), 0)
        self.assertEqual(ProductOptionAssignment.objects.count(), 0)
        migration_module.sincronizar_mediano(django_apps, None)
        self.assertEqual(ProductOptionAssignment.objects.count(), 0)
        migration_module.revertir_mediano(django_apps, None)
        self.assertEqual(ProductOptionAssignment.objects.count(), 0)

    def test_r1_r2_migracion_0011_sincroniza_mediano_api_intactos_y_reversa(self):
        """R1/R2: Migración 0011 sincroniza Mediano (masculino) en O1..O10, expone en /api/products/, deja Grande y Mini intactos y revierte limpio."""
        call_command('seed_lumina_catalog')
        mig_0009 = importlib.import_module('products.migrations.0009_precio_lanzamiento_descuento')
        mig_0009.aplicar_precios_lanzamiento(django_apps, None)

        size_group, _ = ProductOptionGroup.objects.get_or_create(
            slug='tamano',
            defaults={'name': 'Tamaño', 'order': 1, 'is_active': True},
        )
        opt_mediano, _ = ProductOption.objects.get_or_create(
            group=size_group,
            slug='mediano',
            defaults={'name': 'Mediano', 'order': 1},
        )
        opt_grande, _ = ProductOption.objects.get_or_create(
            group=size_group,
            slug='grande',
            defaults={'name': 'Grande', 'order': 2},
        )

        for slug, (grande_price, grande_orig) in EXPECTED_PRECIOS_GRANDES.items():
            product = Product.objects.get(slug=slug)
            # Reproducir escenario exacto de producción: Mediano (masculino) con precio viejo y sin original_price_override
            ProductOptionAssignment.objects.update_or_create(
                product=product,
                option=opt_mediano,
                defaults={
                    'price_override': PRECIOS_VIEJOS_MEDIANO[slug],
                    'original_price_override': None,
                    'is_visible': True,
                    'in_stock': True,
                },
            )
            # Asignación Grande ya actualizada por 0010
            ProductOptionAssignment.objects.update_or_create(
                product=product,
                option=opt_grande,
                defaults={
                    'price_override': grande_price,
                    'original_price_override': grande_orig,
                    'is_visible': True,
                    'in_stock': True,
                },
            )

        mini_products_before = {
            p.slug: (int(p.price), int(p.original_price) if p.original_price is not None else None)
            for p in Product.objects.exclude(slug__in=EXPECTED_PRECIOS_GRANDES.keys())
        }
        self.assertEqual(len(mini_products_before), 10)

        mig_0011 = importlib.import_module('products.migrations.0011_sincronizar_opcion_mediano')
        mig_0011.sincronizar_mediano(django_apps, None)

        # Verificar en BD y en /api/products/ (sin cache.clear manual, la migración limpia caché)
        res = self.client.get('/api/products/')
        self.assertEqual(res.status_code, 200)
        by_slug = {p['slug']: p for p in res.json()}

        for slug, (expected_grande_price, expected_grande_orig) in EXPECTED_PRECIOS_GRANDES.items():
            product = Product.objects.get(slug=slug)
            expected_med_price = int(product.price)
            expected_med_orig = int(product.original_price)

            assign_mediano = ProductOptionAssignment.objects.get(
                product=product,
                option=opt_mediano,
            )
            self.assertEqual(
                assign_mediano.price_override,
                expected_med_price,
                f'R1: price_override Mediano no sincronizado en BD para {slug}',
            )
            self.assertEqual(
                assign_mediano.original_price_override,
                expected_med_orig,
                f'R1: original_price_override Mediano no sincronizado en BD para {slug}',
            )

            prod_data = by_slug[slug]
            size_groups = [g for g in prod_data['option_groups'] if g['slug'] == 'tamano']
            self.assertEqual(len(size_groups), 1, f'Falta grupo tamano en {slug}')
            opts_by_slug = {o['slug']: o for o in size_groups[0]['options']}

            mediano = opts_by_slug['mediano']
            self.assertEqual(
                mediano['effective_price'],
                expected_med_price,
                f'R1: effective_price Mediano incorrecto en API para {slug}',
            )
            self.assertEqual(
                mediano['effective_original_price'],
                expected_med_orig,
                f'R1: effective_original_price Mediano incorrecto en API para {slug}',
            )

            grande = opts_by_slug['grande']
            self.assertEqual(
                grande['effective_price'],
                expected_grande_price,
                f'R2: effective_price Grande alterado en {slug}',
            )
            self.assertEqual(
                grande['effective_original_price'],
                expected_grande_orig,
                f'R2: effective_original_price Grande alterado en {slug}',
            )

        # R2: Productos Mini sin grupo tamano permanecen intactos
        for mini_slug, (price_before, orig_before) in mini_products_before.items():
            mini = Product.objects.get(slug=mini_slug)
            self.assertEqual(int(mini.price), price_before)
            self.assertEqual(
                int(mini.original_price) if mini.original_price is not None else None,
                orig_before,
            )
            self.assertFalse(
                ProductOptionAssignment.objects.filter(
                    product=mini, option__group__slug='tamano'
                ).exists()
            )

        # R2: Reversa limpia restaura original_price_override=None en Mediano y deja Grande intacto
        mig_0011.revertir_mediano(django_apps, None)
        for slug, (expected_grande_price, expected_grande_orig) in EXPECTED_PRECIOS_GRANDES.items():
            assign_mediano = ProductOptionAssignment.objects.get(
                product__slug=slug,
                option=opt_mediano,
            )
            self.assertIsNone(
                assign_mediano.original_price_override,
                f'R2: revertir_mediano no limpió original_price_override en {slug}',
            )
            assign_grande = ProductOptionAssignment.objects.get(
                product__slug=slug,
                option=opt_grande,
            )
            self.assertEqual(assign_grande.price_override, expected_grande_price)
            self.assertEqual(assign_grande.original_price_override, expected_grande_orig)

    def test_r1_migracion_0011_cubre_mediano_sin_price_override(self):
        """R1: También sincroniza asignaciones Mediano cuyo price_override es None."""
        call_command('seed_lumina_catalog')
        mig_0009 = importlib.import_module('products.migrations.0009_precio_lanzamiento_descuento')
        mig_0009.aplicar_precios_lanzamiento(django_apps, None)

        size_group, _ = ProductOptionGroup.objects.get_or_create(
            slug='tamano',
            defaults={'name': 'Tamaño', 'order': 1, 'is_active': True},
        )
        opt_mediano, _ = ProductOption.objects.get_or_create(
            group=size_group,
            slug='mediano',
            defaults={'name': 'Mediano', 'order': 1},
        )
        o1 = Product.objects.get(slug='o1-gravity-sculpted-lamp')
        ProductOptionAssignment.objects.update_or_create(
            product=o1,
            option=opt_mediano,
            defaults={
                'price_override': None,
                'original_price_override': None,
                'is_visible': True,
                'in_stock': True,
            },
        )

        mig_0011 = importlib.import_module('products.migrations.0011_sincronizar_opcion_mediano')
        mig_0011.sincronizar_mediano(django_apps, None)

        assign = ProductOptionAssignment.objects.get(product=o1, option=opt_mediano)
        self.assertEqual(assign.price_override, int(o1.price))
        self.assertEqual(assign.original_price_override, int(o1.original_price))
