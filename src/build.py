"""Builds the three single-file pages: python3 src/build.py
src/page.html                          -> index.html
src/admin/page.html + css + js + webp  -> admin/index.html
src/rep/page.html + css + js           -> rep/index.html (shares src/admin/style.css)"""
import base64,pathlib
d=pathlib.Path(__file__).parent
FONTS=['rubik-hebrew-wght-normal.woff2','rubik-latin-wght-normal.woff2']
def embed(t,folder,names):
    for n in names:
        t=t.replace(n,f'data:{"font/woff2" if n.endswith("woff2") else "image/webp"};base64,'+base64.b64encode((folder/n).read_bytes()).decode())
    return t
t=embed((d/'page.html').read_text(),d,FONTS+['hero.webp','prog-keter.webp','prog-shia.webp','prog-zehut.webp'])
(d.parent/'index.html').write_text(t)
a=d/'admin'
t=(a/'page.html').read_text()
for n in ['style.css','demo.js','mails.js','app.js']:
    mark=f'/*{n}*/'
    assert t.count(mark)==1,mark
    t=t.replace(mark,(a/n).read_text().strip())
t=embed(embed(t,d,FONTS),a,['hero.webp','keter.webp','shia.webp','zehut.webp'])
(d.parent/'admin'/'index.html').write_text(t)
r=d/'rep'
t=(r/'page.html').read_text()
for n,folder in [('style.css',a),('rep.css',r),('rep.js',r)]:
    mark=f'/*{n}*/'
    assert t.count(mark)==1,mark
    t=t.replace(mark,(folder/n).read_text().strip())
(d.parent/'rep').mkdir(exist_ok=True)
(d.parent/'rep'/'index.html').write_text(embed(t,d,FONTS))
