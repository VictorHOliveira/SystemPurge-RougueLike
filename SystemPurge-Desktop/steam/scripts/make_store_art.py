#!/usr/bin/env python3
"""Gera RASCUNHOS das artes da loja Steam e os ícones de conquistas a partir dos assets do jogo.

Uso (na raiz do projeto):  python3 SystemPurge-Desktop/steam/scripts/make_store_art.py
Requer Pillow (pip install pillow). Saída: SystemPurge-Desktop/steam/store-art/ e steam/achievements/icons/.

São rascunhos de layout com os tamanhos exatos exigidos pela Steam; a arte final
(principalmente cápsula principal e library hero) vale a pena ser refeita por um artista.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'SystemPurge-Desktop', 'steam', 'store-art')
ICONS = os.path.join(ROOT, 'SystemPurge-Desktop', 'steam', 'achievements', 'icons')
ACCENT = (0, 255, 136)
BG = (8, 14, 12)

FONT_CANDIDATES = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',
    'C:/Windows/Fonts/consolab.ttf',
    '/System/Library/Fonts/Menlo.ttc',
]

def font(size):
    for f in FONT_CANDIDATES:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()

atlas_img = Image.open(os.path.join(ROOT, 'public', 'atlas', 'atlas.png')).convert('RGBA')
frames = json.load(open(os.path.join(ROOT, 'public', 'atlas', 'atlas.json')))['frames']
menu_bg = Image.open(os.path.join(ROOT, 'public', 'ui', 'menu_bg.webp')).convert('RGBA')

def sprite(name, size):
    f = frames[name]['frame']
    im = atlas_img.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    return im.resize((size, size), Image.NEAREST)

def cover(img, w, h):
    return ImageOps.fit(img, (w, h), Image.LANCZOS)

def glow_text(canvas, xy, text, size, anchor='mm', color=ACCENT, glow=True):
    f = font(size)
    if glow:
        layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        ImageDraw.Draw(layer).text(xy, text, font=f, fill=color + (255,), anchor=anchor)
        canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(max(2, size // 8))))
    ImageDraw.Draw(canvas).text(xy, text, font=f, fill=color + (255,), anchor=anchor)

def background(w, h, darken=0.55):
    im = cover(menu_bg, w, h)
    im = ImageEnhance.Brightness(im).enhance(darken)
    # vinheta
    v = Image.new('L', (w, h), 0)
    ImageDraw.Draw(v).ellipse((-w * 0.2, -h * 0.3, w * 1.2, h * 1.3), fill=255)
    v = v.filter(ImageFilter.GaussianBlur(min(w, h) // 6))
    dark = Image.new('RGBA', (w, h), BG + (255,))
    return Image.composite(im, dark, v)

def heroes(canvas, cx, cy, size, gap):
    names = ['class_muralha_hd', 'class_limpador_hd', 'class_ping_hd', 'class_daemon_hd']
    total = len(names) * size + (len(names) - 1) * gap
    x = int(cx - total / 2)
    for n in names:
        canvas.alpha_composite(sprite(n, size), (x, int(cy - size / 2)))
        x += size + gap

def capsule(w, h, title_size, with_heroes=True, tagline=True, logo_only=False, subtitle=True):
    if logo_only:
        im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    else:
        im = background(w, h)
    vertical = h > w
    ty = h * 0.30 if with_heroes else h / 2
    GOLD = (255, 204, 68)
    if vertical:
        glow_text(im, (w / 2, ty - title_size * 0.6), 'SYSTEM', title_size)
        glow_text(im, (w / 2, ty + title_size * 0.6), 'KNIGHTS', title_size)
        sub_y = ty + title_size * 1.45
    else:
        glow_text(im, (w / 2, ty), 'SYSTEM KNIGHTS', title_size)
        sub_y = ty + title_size * 0.85
    if subtitle:
        glow_text(im, (w / 2, sub_y), 'THE DUNGEON PROTOCOL', max(10, int(title_size * 0.36)), color=GOLD)
        sub_y += title_size * 0.5
    if tagline and not logo_only:
        glow_text(im, (w / 2, sub_y + title_size * 0.1),
                  'A TACTICAL ANTIVIRUS ROGUELIKE', max(10, title_size // 5), color=(160, 220, 190), glow=False)
    if with_heroes:
        size = int(min(w / 6, h * (0.28 if vertical else 0.30)))
        heroes(im, w / 2, h * (0.72 if vertical else 0.78), size, size // 5)
    return im

def save(img, name, fmt='PNG'):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name)
    (img if fmt == 'PNG' else img.convert('RGB')).save(path, fmt, quality=92)
    print('  ', os.path.relpath(path, ROOT), img.size)

def main():
    print('Store art (rascunhos):')
    save(capsule(920, 430, 78), 'header_capsule_920x430.png')
    save(capsule(462, 174, 40, with_heroes=False, tagline=False), 'small_capsule_462x174.png')
    save(capsule(1232, 706, 104), 'main_capsule_1232x706.png')
    save(capsule(748, 896, 110), 'vertical_capsule_748x896.png')
    save(background(1438, 810, 0.35), 'page_background_1438x810.png')
    save(capsule(600, 900, 92, tagline=False), 'library_capsule_600x900.png')
    save(capsule(920, 430, 78, tagline=False), 'library_header_920x430.png')
    hero = background(3840, 1240, 0.6)
    heroes(hero, 1920, 700, 300, 80)
    save(hero, 'library_hero_3840x1240.png')
    save(capsule(1280, 720, 130, with_heroes=False, logo_only=True), 'library_logo_1280x720.png')
    # itch.io: capa 630x500 (proporção ~1.26:1); geramos em 2x para ficar nítida
    itch = os.path.join(ROOT, 'SystemPurge-Desktop', 'itch')
    os.makedirs(itch, exist_ok=True)
    cover = capsule(1260, 1000, 122)
    cover.convert('RGB').save(os.path.join(itch, 'cover_1260x1000.png'))
    cover.resize((630, 500), Image.LANCZOS).convert('RGB').save(os.path.join(itch, 'cover_630x500.png'))
    print('   SystemPurge-Desktop/itch/cover_1260x1000.png / cover_630x500.png')
    # ícones do executável/comunidade
    icon = Image.open(os.path.join(ROOT, 'SystemPurge-Desktop', 'build', 'icon.png')).convert('RGBA')
    save(icon.resize((184, 184), Image.LANCZOS), 'community_icon_184x184.png')
    icon.save(os.path.join(OUT, 'client_icon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])
    print('   client_icon.ico')

    print('Ícones de conquistas (256x256, desbloqueado + bloqueado):')
    os.makedirs(ICONS, exist_ok=True)
    ach = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'achievements', 'achievements.json')))
    for a in ach:
        base = Image.new('RGBA', (256, 256), BG + (255,))
        d = ImageDraw.Draw(base)
        d.rounded_rectangle((8, 8, 248, 248), 28, outline=ACCENT + (255,), width=6)
        spr = sprite(a['sprite'], 160)
        glowl = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
        glowl.alpha_composite(spr, (48, 40))
        base.alpha_composite(glowl.filter(ImageFilter.GaussianBlur(10)))
        base.alpha_composite(spr, (48, 40))
        if a.get('badge'):
            f = font(34)
            d = ImageDraw.Draw(base)
            d.rounded_rectangle((70, 196, 186, 238), 10, fill=(0, 0, 0, 220), outline=ACCENT + (255,), width=3)
            d.text((128, 217), a['badge'], font=f, fill=ACCENT + (255,), anchor='mm')
        on = base.convert('RGB')
        off = ImageEnhance.Brightness(ImageOps.grayscale(on).convert('RGB')).enhance(0.45)
        on.save(os.path.join(ICONS, f"{a['id']}.jpg"), quality=92)
        off.save(os.path.join(ICONS, f"{a['id']}_locked.jpg"), quality=92)
    print(f'   {len(ach)} conquistas -> steam/achievements/icons/')

if __name__ == '__main__':
    sys.exit(main())
