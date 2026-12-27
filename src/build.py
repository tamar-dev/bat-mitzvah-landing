"""Builds the four single-file pages of one tenant: python3 src/build.py [tenant]
src/page.html                          -> index.html
src/admin/page.html + css + js         -> admin/index.html
src/rep/page.html + css + js           -> rep/index.html (shares src/admin/style.css)
src/photos/page.html + css + js        -> photos/index.html (shares src/admin/style.css and src/rep/rep.css)
Everything that belongs to one business is in src/tenants/<tenant>/: tenant.json, its page texts and its images.
milka (the default) is written to the root, which is what Netlify publishes. Any other tenant goes to build/<tenant>/."""
import base64,json,pathlib,re,sys
d=pathlib.Path(__file__).parent
name=sys.argv[1] if len(sys.argv)>1 else 'milka'
assert re.fullmatch(r'[a-z0-9-]+',name),'tenant name: a-z, 0-9 and - only'
own=d/'tenants'/name
out=d.parent if name=='milka' else d.parent/'build'/name
C=json.loads((own/'tenant.json').read_text())
FONTS=['rubik-hebrew-wght-normal.woff2','rubik-latin-wght-normal.woff2']

def plain(v,at='tenant.json'):
    """Values are placed inside HTML and inside JS strings, so characters that break out of either are refused."""
    if isinstance(v,dict): [plain(x,f'{at}.{k}') for k,x in v.items()]
    elif isinstance(v,list): [plain(x,f'{at}[{i}]') for i,x in enumerate(v)]
    elif isinstance(v,str): assert not re.search(r'[<>"\'`\\&\n{}]',v),f'{at}: use ״ and ׳, without < > & or quotes: {v}'
plain(C)
P=C['programs']
for p in P: assert re.fullmatch(r'[a-z]+',p['key']),f'program key: a-z only: {p["key"]}'
assert P and C['spots'],'a tenant needs at least one program and one spot'
assert len({p['key'] for p in P})==len(P),'two programs have the same key'

def options():
    """Each program, then the same program with its add-on. The server marks the add-on with a 2 after the key."""
    for p in P:
        yield p['key'],p['name'],p['price'],False
        if 'addon' in p: yield p['key']+'2',p['name']+' + '+p['addon']['label'],p['addon']['price'],True
def page_program(p):
    r={'n':p['name'],'c':'--'+p['color'],'s':p['payName']}
    if 'addon' in p: r.update(s2=p['addon']['payName'],add=p['addon']['ask'],l=' + '+p['addon']['label'])
    return r
JS={'site':C['site'],'spots':C['spots'],'sources':C['sources'],'names':[p['name'] for p in P],
    'payLinks':{k:'' for k,*_ in options()},'prices':{k:v for k,_,v,_ in options()},
    'pagePrograms':{p['key']:page_program(p) for p in P},
    'adminPrograms':{k:{'name':n,'price':v,**({'personal':True} if x else {})} for k,n,v,x in options()}}
def fill(t):
    """{{key}} or {{meta.key}} is a value from tenant.json. {{js.key}} is data for the scripts."""
    def one(m):
        k=m[1]
        if k.startswith('js.'): return json.dumps(JS[k[3:]],ensure_ascii=False)
        v=C
        for x in k.split('.'): v=v[x]
        assert isinstance(v,str),k
        return v
    return re.sub(r'\{\{([\w.]+)\}\}',one,t)
def put(t,mark,s):
    assert t.count(mark)==1,mark
    return t.replace(mark,s)
def embed(t):
    """Fonts, and the images of the tenant, go into the file itself."""
    for f in [d/n for n in FONTS]+sorted(own.glob('*.webp')):
        t=re.sub(r'(?<=[("])'+re.escape(f.name)+r'(?=[)"])',lambda m:f'data:{"font/woff2" if f.suffix==".woff2" else "image/webp"};base64,'+base64.b64encode(f.read_bytes()).decode(),t)
    left=re.search(r'(?<=[("])[\w-]+\.(webp|woff2)(?=[)"])',t)
    assert not left,f'missing image: {left[0]}'
    return t
def save(path,t):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(embed(fill(t)))

t=(d/'page.html').read_text()
for part in ['landing','footer','hours']: t=put(t,f'<!--{part}-->',(own/f'{part}.html').read_text())
t=put(t,'<!--theme-->',';'.join(f'--{k}:{v}' for k,v in C['theme'].items()))
t=put(t,'<!--nav-->',''.join(f'<a href="{a}">{b}</a>' for a,b in C['nav']))
t=put(t,'<!--sources-->',''.join(f'<option>{s}</option>' for s in C['sources']))
t=put(t,'<!--programs-->',''.join(f'<label><input type="checkbox" id="m-{p["key"]}" value="{p["key"]}">{p["name"]}</label>' for p in P))
save(out/'index.html',t)

css=(d/'admin'/'style.css').read_text().strip()
pics=[f'.{p["key"]} {{ background-image: url(admin-{p["key"]}.webp); }}' for p in P if (own/f'admin-{p["key"]}.webp').exists()]
css=put(css,'/*program-images*/','\n'.join(pics))
if not (own/'admin-hero.webp').exists(): css=css.replace('.im.hero-pic { background-image: url(admin-hero.webp); }','.im.hero-pic { display: none; }')
t=put((d/'admin'/'page.html').read_text(),'/*style.css*/',css)
for n in ['demo.js','mails.js','app.js']: t=put(t,f'/*{n}*/',(d/'admin'/n).read_text().strip())
save(out/'admin'/'index.html',t)

css='\n'.join(l for l in css.split('\n') if 'url(admin-' not in l)      # no pictures on the representatives' page
t=put((d/'rep'/'page.html').read_text(),'/*style.css*/',css)
for n in ['rep.css','rep.js']: t=put(t,f'/*{n}*/',(d/'rep'/n).read_text().strip())
save(out/'rep'/'index.html',t)

t=put((d/'photos'/'page.html').read_text(),'/*style.css*/',css)
t=put(t,'/*rep.css*/',(d/'rep'/'rep.css').read_text().strip())
for n in ['photos.css','photos.js']: t=put(t,f'/*{n}*/',(d/'photos'/n).read_text().strip())
save(out/'photos'/'index.html',t)
print('built',name,'->',out)
