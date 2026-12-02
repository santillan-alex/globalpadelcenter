"""Keep all static pages in sync with partials/footer.html.
Run python3 scripts/sync-footer.py after editing the shared footer.
Run with --check to verify without changing files.
"""
from pathlib import Path
import re
import sys
root = Path(__file__).resolve().parent.parent
from urllib.parse import quote
source = (root / 'partials/footer.html').read_text().strip()
GENERAL_WA = 'https://wa.me/543417560704?text=' + quote('Hola Global, tengo una consulta.')
# Static fallback (works without JS): same number and message as commercial.js for each service page.
SERVICE_WA = {
    'eventos/index.html': ('5493417828537', 'Hola Global, quiero cotizar un evento. Somos unas __ personas y la fecha sería __.'),
    'bar/index.html': ('5493417828537', 'Hola Global, quiero reservar una mesa en el bar.'),
    'viandas/index.html': ('5493417828537', 'Hola Global, quiero pedir viandas. ¿Me pasan el menú de esta semana?'),
    'padel/index.html': ('543417560704', 'Hola Global, quiero consultar turnos disponibles para jugar al pádel.'),
}
assert GENERAL_WA in source, 'partials/footer.html: general WhatsApp link not found'
def footer_for(name):
    if name not in SERVICE_WA:
        return source
    phone, text = SERVICE_WA[name]
    return source.replace(GENERAL_WA, f'https://wa.me/{phone}?text=' + quote(text, safe=''))
pages = ['index.html', 'B/index.html'] + [f'{name}/index.html' for name in ['eventos', 'viandas', 'bar', 'padel', 'privacidad', 'cookies', 'terminos']]
errors = []
for name in pages:
    path = root / name
    text = path.read_text()
    matches = re.findall(r'<footer\b.*?</footer>', text, re.S)
    if len(matches) != 1:
        errors.append(f'{name}: expected exactly one footer')
        continue
    if '--check' in sys.argv:
        if matches[0] != footer_for(name):
            errors.append(f'{name}: footer differs')
    else:
        path.write_text(re.sub(r'<footer\b.*?</footer>', lambda _: footer_for(name), text, count=1, flags=re.S))
if errors:
    raise SystemExit('\n'.join(errors))
print('Footer idéntico en todas las páginas.')
