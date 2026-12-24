from django.core.cache import cache
from django.db import migrations, models
from django.db.models import Q

PRECIOS_GRANDES = {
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


def aplicar_precios_grandes(apps, schema_editor):
    Product = apps.get_model('products', 'Product')
    ProductOptionAssignment = apps.get_model('products', 'ProductOptionAssignment')

    grande_filter = Q(option__slug__icontains='grande') | Q(option__name__icontains='grande')
    mediana_filter = Q(option__slug__icontains='mediana') | Q(option__name__icontains='mediana')

    for slug, (launch_price, regular_price) in PRECIOS_GRANDES.items():
        ProductOptionAssignment.objects.filter(
            product__slug=slug,
        ).filter(grande_filter).update(
            price_override=launch_price,
            original_price_override=regular_price,
        )

    for product in Product.objects.filter(slug__in=PRECIOS_GRANDES.keys()):
        regular_val = int(product.original_price) if product.original_price is not None else None
        ProductOptionAssignment.objects.filter(
            product=product,
            price_override__isnull=False,
        ).filter(mediana_filter).update(
            price_override=int(product.price),
            original_price_override=regular_val,
        )

    try:
        cache.clear()
    except Exception:
        pass


def revertir_precios_grandes(apps, schema_editor):
    ProductOptionAssignment = apps.get_model('products', 'ProductOptionAssignment')

    size_filter = (
        Q(option__slug__icontains='grande')
        | Q(option__name__icontains='grande')
        | Q(option__slug__icontains='mediana')
        | Q(option__name__icontains='mediana')
    )
    ProductOptionAssignment.objects.filter(
        product__slug__in=PRECIOS_GRANDES.keys(),
    ).filter(size_filter).update(original_price_override=None)

    try:
        cache.clear()
    except Exception:
        pass


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0009_precio_lanzamiento_descuento'),
    ]

    operations = [
        migrations.AddField(
            model_name='productoption',
            name='original_price',
            field=models.IntegerField(blank=True, null=True, verbose_name='Precio regular (COP)'),
        ),
        migrations.AddField(
            model_name='productoptionassignment',
            name='original_price_override',
            field=models.IntegerField(
                blank=True,
                null=True,
                verbose_name='Precio regular específico (COP)',
            ),
        ),
        migrations.RunPython(aplicar_precios_grandes, revertir_precios_grandes),
    ]
