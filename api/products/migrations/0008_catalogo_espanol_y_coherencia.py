from django.core.cache import cache
from django.db import migrations

CATALOGO_ESPANOL = [
    {
        'slug': 'o1-gravity-sculpted-lamp',
        'name': 'Lámpara de mesa Gravedad',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Moldeada a partir de simulaciones de fuerzas gravitatorias, sus curvas escultóricas '
            'filtran una luz cálida y envolvente. Ideal para mesas auxiliares de sala, consolas o escritorios.'
        ),
        'old_name': 'O1 GRAVITY SCULPTED LAMP',
        'old_dimensions': '170 x 170 x 159 mm',
        'old_description': 'Moldeada por simulaciones de fuerzas gravitatorias espaciales. Crea curvas únicas que filtran la luz.',
    },
    {
        'slug': 'o2-landscape-sculpted-lamp',
        'name': 'Lámpara de mesa Paisaje',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Contornos fluidos que evocan colinas y valles ondulados, proyectando una iluminación ambiental serena. '
            'Pensada para salas, aparadores, recibidores y estudios.'
        ),
        'old_name': 'O2 LANDSCAPE SCULPTED LAMP',
        'old_dimensions': '170 x 170 x 159 mm',
        'old_description': 'Presenta contornos fluidos que evocan colinas y valles ondulados.',
    },
    {
        'slug': 'o3-dune-sculpted-lamp',
        'name': 'Lámpara de mesa Duna',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Inspirada en las dunas de arena esculpidas por el viento, suaviza el ambiente con pliegues orgánicos '
            'y luz cálida difusa. Perfecta para salas, mesas auxiliares y dormitorios.'
        ),
        'old_name': 'O3 DUNE SCULPTED LAMP',
        'old_dimensions': '169 x 170 x 161 mm',
        'old_description': 'Inspirada en las dunas de arena esculpidas por el viento; transforma una esfera en curvas suaves.',
    },
    {
        'slug': 'o4-flow-sculpted-lamp',
        'name': 'Lámpara de mesa Flujo',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Captura el movimiento continuo del agua en líneas suaves y superficies onduladas que bañan el espacio '
            'con luz cálida. Ideal para consolas, salas y rincones de lectura.'
        ),
        'old_name': 'O4 FLOW SCULPTED LAMP',
        'old_dimensions': '169 x 170 x 160 mm',
        'old_description': 'Captura el movimiento fluido del agua con líneas suaves y superficies onduladas.',
    },
    {
        'slug': 'o5-wind-sculpted-lamp',
        'name': 'Lámpara de mesa Viento',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Inspirada en la fuerza escultórica del viento sobre la materia, sus relieves continuos proyectan '
            'sombras suaves y luz cálida. Ideal para salas, mesas auxiliares y escritorios.'
        ),
        'old_name': 'O5 WIND-SCULPTED LAMP',
        'old_dimensions': '170 x 170 x 160 mm',
        'old_description': 'Diseño de mayor escala inspirado en la fuerza erosiva del viento sobre la materia.',
    },
    {
        'slug': 'o6-lava-sculpted-lamp',
        'name': 'Lámpara de mesa Lava',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Evolución de una esfera hacia contornos estratificados que atenúan el resplandor y crean una atmósfera '
            'acogedora. Recomendada para salas, comedores auxiliares y estudios.'
        ),
        'old_name': 'O6 LAVA SCULPTED LAMP',
        'old_dimensions': '170 x 170 x 158 mm',
        'old_description': 'Evolución de una esfera hacia contornos estratificados que suavizan la luz ambiental.',
    },
    {
        'slug': 'o7-coral-sculpted-lamp',
        'name': 'Lámpara de mesa Coral',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Combina ramificaciones orgánicas y curvas fluidas que evocan la textura del coral con luz cálida '
            'ambiental. Aporta carácter a salas, consolas y mesas principales.'
        ),
        'old_name': 'O7 CORAL SCULPTED LAMP',
        'old_dimensions': '168 x 170 x 159 mm',
        'old_description': 'Mezcla ramificaciones orgánicas con curvas fluidas, imitando la complejidad del coral.',
    },
    {
        'slug': 'o8-river-sculpted-lamp',
        'name': 'Lámpara de mesa Río',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Inspirada en el cauce de un río, sus crestas fluidas dibujan patrones rítmicos de luz y sombra. '
            'Ideal para mesas auxiliares, estudios y espacios de descanso.'
        ),
        'old_name': 'O8 RIVER SCULPTED LAMP',
        'old_dimensions': '170 x 170 x 160 mm',
        'old_description': 'Inspirada en el curso de un río, con crestas fluidas y patrones de sombras rítmicos.',
    },
    {
        'slug': 'o9-reef-sculpted-lamp',
        'name': 'Lámpara de mesa Arrecife',
        'dimensions': '17 x 17 x 17 cm',
        'description': (
            'Evoca formaciones de arrecifes oceánicos con volúmenes convergentes que difunden una luz cálida '
            'equilibrada. Perfecta para salas, aparadores y recibidores.'
        ),
        'old_name': 'O9 REEF SCULPTED LAMP',
        'old_dimensions': '170 x 169 x 166 mm',
        'old_description': 'Evoca formaciones de arrecifes oceánicos con formas convergentes que difunden la luz.',
    },
    {
        'slug': 'o10-growth-sculpted-lamp',
        'name': 'Lámpara de mesa Brote',
        'dimensions': '17 x 17 x 16 cm',
        'description': (
            'Basada en patrones de crecimiento natural, sus crestas orgánicas nacen de una esfera para suavizar '
            'la iluminación. Ideal para escritorios, salas y mesas auxiliares.'
        ),
        'old_name': 'O10 GROWTH SCULPTED LAMP',
        'old_dimensions': '170 x 168 x 163 mm',
        'old_description': 'Basada en simulaciones de crecimiento natural, con crestas orgánicas que nacen de una esfera.',
    },
    {
        'slug': 'o11-s-ocean-petals-sculpted-mini-lamp',
        'name': 'Mini lámpara Pétalos de Océano',
        'dimensions': '15 x 16 x 13 cm',
        'description': (
            'Capas onduladas que evocan el movimiento de una ola y difunden una luz cálida suave. '
            'Su formato compacto es ideal para mesas de noche, repisas y nichos.'
        ),
        'old_name': 'O11-S OCEAN PETALS SCULPTED MINI LAMP',
        'old_dimensions': '148 x 158 x 130 mm',
        'old_description': 'Capas onduladas que parecen haber sido divididas por una ola.',
    },
    {
        'slug': 'o12-s-fire-sculpted-mini-lamp',
        'name': 'Mini lámpara Fuego',
        'dimensions': '15 x 15 x 12 cm',
        'description': (
            'Diseño de contraste cálido con relieve escultórico que proyecta un resplandor íntimo y focalizado. '
            'Ideal para mesas de noche, escritorios y repisas decorativas.'
        ),
        'old_name': 'O12-S FIRE SCULPTED MINI LAMP',
        'old_dimensions': '150 x 145 x 120 mm',
        'old_description': 'Usa dos tipos de PLA (negro/naranja) para crear un brillo cálido focalizado.',
    },
    {
        'slug': 'o13-s-erosion-sculpted-mini-lamp',
        'name': 'Mini lámpara Erosión',
        'dimensions': '15 x 15 x 14 cm',
        'description': (
            'Inspirada en formaciones rocosas milenarias con capas de sombra que suavizan la luz cálida. '
            'Perfecta para mesas de noche, libreros y escritorios compactos.'
        ),
        'old_name': 'O13-S EROSION SCULPTED MINI LAMP',
        'old_dimensions': '150 x 150 x 140 mm',
        'old_description': 'Inspirada en formaciones rocosas milenarias con múltiples capas de sombra.',
    },
    {
        'slug': 'o14-s-plate-coral-mini-lamp',
        'name': 'Mini lámpara Coral Plano',
        'dimensions': '18 x 18 x 14 cm',
        'description': (
            'Inspirada en las formaciones extendidas del coral de placa, crea un patrón envolvente de luz ambiental '
            'cálida. Ideal para repisas amplias, mesas de noche y estudios.'
        ),
        'old_name': 'O14-S PLATE CORAL MINI LAMP',
        'old_dimensions': '180 x 179 x 138 mm',
        'old_description': 'Inspirada en las formaciones planas y extendidas del coral de placa, esta lámpara crea un hermoso patrón de luz ambiental.',
    },
    {
        'slug': 'o15-s-biomorphic-mini-lamp',
        'name': 'Mini lámpara Biomórfica',
        'dimensions': '15 x 15 x 14 cm',
        'description': (
            'Volumen orgánico de geometría biomórfica con pliegues continuos que filtran una luz cálida y relajante. '
            'Ideal para mesas de noche, escritorios y repisas.'
        ),
        'old_name': 'O15-S BIOMORPHIC MINI LAMP',
        'old_dimensions': '149 x 149 x 135 mm',
        'old_description': 'Cada unidad es única; el diseño computacional se genera individualmente para cada pedido.',
    },
    {
        'slug': 'o16-s-underwater-bloom-mini-lamp',
        'name': 'Mini lámpara Flor Marina',
        'dimensions': '12 x 18 x 17 cm',
        'description': (
            'Evoca un florecimiento submarino con silueta estilizada que difunde la luz cálida de forma delicada. '
            'Pensada para mesas de noche, consolas angostas y repisas.'
        ),
        'old_name': 'O16-S UNDERWATER BLOOM MINI LAMP',
        'old_dimensions': '120 x 181 x 173 mm',
        'old_description': 'Captura la magia de un florecimiento submarino con esta delicada lámpara que difunde la luz como rayos de sol en el océano.',
    },
    {
        'slug': 'o17-s-beehive-sculpted-mini-lamp',
        'name': 'Mini lámpara Panal',
        'dimensions': '15 x 15 x 14 cm',
        'description': (
            'Inspirada en la geometría armónica de un panal, aporta calidez visual y orden natural con luz cálida '
            'uniforme. Ideal para mesas de noche, escritorios y rincones de lectura.'
        ),
        'old_name': 'O17-S BEEHIVE SCULPTED MINI LAMP',
        'old_dimensions': '145 x 145 x 141 mm',
        'old_description': 'Inspirada en la intrincada geometría de un panal, esta lámpara aporta calidez y orden natural a tu hogar.',
    },
    {
        'slug': 'o18-s-self-organized-mini-lamp',
        'name': 'Mini lámpara Armonía',
        'dimensions': '15 x 15 x 14 cm',
        'description': (
            'Un tributo a los patrones orgánicos de la naturaleza que crea texturas equilibradas bajo luz cálida. '
            'Perfecta para mesas de noche, repisas y estudios.'
        ),
        'old_name': 'O18-S SELF ORGANIZED MINI LAMP',
        'old_dimensions': '150 x 149 x 139 mm',
        'old_description': 'Un tributo a la belleza de la auto-organización en la naturaleza, creando patrones complejos pero armoniosos.',
    },
    {
        'slug': 'o19-s-frost-mini-lamp',
        'name': 'Mini lámpara Escarcha',
        'dimensions': '15 x 15 x 14 cm',
        'description': (
            'Relieves cristalinos inspirados en la escarcha natural que difunden una luz cálida y serena. '
            'Ideal para mesas de noche, repisas y rincones de descanso.'
        ),
        'old_name': 'O19-S FROST MINI LAMP',
        'old_dimensions': '150 x 150 x 141 mm',
        'old_description': 'Patrones de escarcha cristalina renderizados en forma escultórica, proyectando un brillo frío y etéreo.',
    },
    {
        'slug': 'o20-s-magma-mini-lamp',
        'name': 'Mini lámpara Magma',
        'dimensions': '13 x 15 x 14 cm',
        'description': (
            'Texturas escultóricas inspiradas en el magma volcánico que proyectan una luz cálida con profundidad '
            'visual. Ideal para mesas de noche, escritorios y libreros.'
        ),
        'old_name': 'O20-S MAGMA MINI LAMP',
        'old_dimensions': '133 x 149 x 141 mm',
        'old_description': 'El poder bruto del magma volcánico capturado en forma esculpida: texturas fundidas que brillan con calor interno.',
    },
]


def aplicar_catalogo_espanol(apps, schema_editor):
    Product = apps.get_model('products', 'Product')
    for item in CATALOGO_ESPANOL:
        Product.objects.filter(slug=item['slug']).update(
            name=item['name'],
            dimensions=item['dimensions'],
            description=item['description'],
        )
    try:
        cache.clear()
    except Exception:
        pass


def revertir_catalogo_espanol(apps, schema_editor):
    Product = apps.get_model('products', 'Product')
    for item in CATALOGO_ESPANOL:
        Product.objects.filter(slug=item['slug']).update(
            name=item['old_name'],
            dimensions=item['old_dimensions'],
            description=item['old_description'],
        )
    try:
        cache.clear()
    except Exception:
        pass


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0007_product_option_details'),
    ]

    operations = [
        migrations.RunPython(aplicar_catalogo_espanol, revertir_catalogo_espanol),
    ]
