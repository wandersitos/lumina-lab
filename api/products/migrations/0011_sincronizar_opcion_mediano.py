from django.core.cache import cache
from django.db import migrations
from django.db.models import Q

SLUGS_MEDIANAS_GRANDES = (
    'o1-gravity-sculpted-lamp',
    'o2-landscape-sculpted-lamp',
    'o3-dune-sculpted-lamp',
    'o4-flow-sculpted-lamp',
    'o5-wind-sculpted-lamp',
    'o6-lava-sculpted-lamp',
    'o7-coral-sculpted-lamp',
    'o8-river-sculpted-lamp',
    'o9-reef-sculpted-lamp',
    'o10-growth-sculpted-lamp',
)


def sincronizar_mediano(apps, schema_editor):
    Product = apps.get_model('products', 'Product')
    ProductOptionAssignment = apps.get_model('products', 'ProductOptionAssignment')

    median_filter = Q(option__slug__icontains='median') | Q(option__name__icontains='median')

    for product in Product.objects.filter(slug__in=SLUGS_MEDIANAS_GRANDES):
        regular_val = int(product.original_price) if product.original_price is not None else None
        ProductOptionAssignment.objects.filter(
            product=product,
        ).filter(median_filter).update(
            price_override=int(product.price),
            original_price_override=regular_val,
        )

    try:
        cache.clear()
    except Exception:
        pass


def revertir_mediano(apps, schema_editor):
    ProductOptionAssignment = apps.get_model('products', 'ProductOptionAssignment')

    median_filter = Q(option__slug__icontains='median') | Q(option__name__icontains='median')

    ProductOptionAssignment.objects.filter(
        product__slug__in=SLUGS_MEDIANAS_GRANDES,
    ).filter(median_filter).update(original_price_override=None)

    try:
        cache.clear()
    except Exception:
        pass


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0010_precios_lamparas_grandes'),
    ]

    operations = [
        migrations.RunPython(sincronizar_mediano, revertir_mediano),
    ]
