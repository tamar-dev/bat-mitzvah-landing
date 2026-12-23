"""Embeds fonts and image into one file: python3 build.py -> ../index.html"""
import base64,pathlib
d=pathlib.Path(__file__).parent
t=(d/'page.html').read_text()
for n,m in{'rubik-hebrew-wght-normal.woff2':'font/woff2','rubik-latin-wght-normal.woff2':'font/woff2','hero.webp':'image/webp','prog-keter.webp':'image/webp','prog-shia.webp':'image/webp','prog-zehut.webp':'image/webp'}.items():
    t=t.replace(n,f'data:{m};base64,'+base64.b64encode((d/n).read_bytes()).decode())
(d.parent/'index.html').write_text(t)
