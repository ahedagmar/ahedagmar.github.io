"""Night robot: put loose project photos into images/<year>_<Title>/.

A cover or gallery photo uploaded from the project form in Pages CMS lands loose in images/.
This moves it into the project's folder (created if needed) and updates its path in
content/projects.json. It runs at night so it never clashes with Dagi saving in Pages.
It never loses a photo (an identical copy is merged), and skips a photo that another project or page also uses.
"""
import filecmp, glob, json, os, re, subprocess, sys
from urllib.parse import unquote
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from project_folders_name import folder_name

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMAGES = os.path.join(ROOT, 'images')
P = os.path.join(ROOT, 'content', 'projects.json')
SHARED = {'sin-usar', 'sitio', 'noticias', 'notebook'}
KEYS = ('cover', 'hover_cover', 'home_cover')

text = open(P, encoding='utf-8').read()
projects = [p for p in json.loads(text) if isinstance(p, dict)]
others = ''
for f in glob.glob(os.path.join(ROOT, 'content', '*.json')) + glob.glob(os.path.join(ROOT, '*.*')):
    if f != P and f.endswith(('.json', '.html', '.js', '.css')):
        others += open(f, encoding='utf-8').read()

def photos(p):
    gallery = p.get('gallery') if isinstance(p.get('gallery'), list) else []
    found = [p.get(k) for k in KEYS] + [g.get('image') for g in gallery if isinstance(g, dict)]
    return list(dict.fromkeys(str(x) for x in found if x))

def folder_of(x):
    m = re.match(r'^/?images/([^/]+)/', x)
    return m.group(1) if m else None

moved = []
for p in projects:
    if not str(p.get('title') or '').strip():
        continue
    mine = photos(p)
    own = [f for f in map(folder_of, mine) if f and f not in SHARED and os.path.isdir(os.path.join(IMAGES, f))]
    folder = own[0] if own else folder_name(p)
    if not folder:
        continue
    for old in mine:
        m = re.match(r'^(/?images/)([^/]+)$', old)
        if not m:
            continue
        name = m.group(2) if os.path.isfile(os.path.join(IMAGES, m.group(2))) else unquote(m.group(2))
        src = os.path.join(IMAGES, name)
        if not os.path.isfile(src):
            # already moved into the project's folder (e.g. by hand), only the path is old: point to it
            a = json.dumps(old, ensure_ascii=False)
            if os.path.isfile(os.path.join(IMAGES, folder, name)) and a in text:
                text = text.replace(a, json.dumps(f'{m.group(1)}{folder}/{m.group(2)}', ensure_ascii=False))
                moved.append(f'path fixed: {name} -> {folder}/{name}')
            continue
        if m.group(2) in others or name in others or any(old in photos(q) for q in projects if q is not p):
            print('shared, left in place:', old)
            continue
        base, ext = os.path.splitext(name)
        new, n = name, 2
        same = os.path.join(IMAGES, folder, name)
        twin = os.path.isfile(same) and filecmp.cmp(src, same, shallow=False)  # uploaded twice
        while not twin and os.path.exists(os.path.join(IMAGES, folder, new)):
            new, n = f'{base}-{n}{ext}', n + 1
        # keep the path written the way Pages wrote it (plain or %-encoded)
        written = m.group(2) if new == name else new
        a = json.dumps(old, ensure_ascii=False)
        if a not in text:
            print('path not found as written, left in place:', old)
            continue
        text = text.replace(a, json.dumps(f'{m.group(1)}{folder}/{written}', ensure_ascii=False))
        os.makedirs(os.path.join(IMAGES, folder), exist_ok=True)
        os.replace(src, os.path.join(IMAGES, folder, new))
        moved.append(f'{name} -> {folder}/{new}')

if moved:
    json.loads(text)
    open(P, 'w', encoding='utf-8').write(text)

# A folder that has photos doesn't need .gitkeep; without it, the folder disappears with its last photo.
for k in glob.glob(os.path.join(IMAGES, '*', '.gitkeep')):
    d = os.path.dirname(k)
    if os.path.basename(d) not in SHARED and len(os.listdir(d)) > 1:
        os.remove(k)
# An empty folder the day robot made for an old title or year of a project goes away.
wanted = {folder_name(p) for p in projects} | {folder_of(x) for p in projects for x in photos(p)}
for k in glob.glob(os.path.join(IMAGES, '*', '.gitkeep')):
    d = os.path.dirname(k)
    if os.path.basename(d) in SHARED | wanted or len(os.listdir(d)) > 1:
        continue
    who = subprocess.run(['git', 'log', '-1', '--format=%an', '--', k], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    if who == 'github-actions[bot]':
        os.remove(k)
print('moved:', '; '.join(moved) or 'nothing')

# Photos the day robot found in a project's folder (content/auto-gallery.json) also become rows of that
# project's "Fotos y videos" list in Pages, at the end and in number order, so a credit can be added there.
# Rows Dagi already has are never touched or reordered.
A = os.path.join(ROOT, 'content', 'auto-gallery.json')
if os.path.isfile(A):
    try:
        auto = json.load(open(A, encoding='utf-8'))
    except Exception:
        auto = {}
    data = json.loads(open(P, encoding='utf-8').read())
    strip = lambda v: str(v or '').lstrip('/')
    listed = []
    for p in data:
        if not isinstance(p, dict):
            continue
        e = auto.get(str(p.get('title') or '').strip())
        if not isinstance(e, dict):
            continue
        gallery = p.get('gallery') if isinstance(p.get('gallery'), list) else []
        if not p.get('cover') and e.get('cover'):
            p['cover'] = e['cover']
            listed.append(f"{p['title']}: cover")
        have = {strip(p.get('cover'))} | {strip(g.get('image')) for g in gallery if isinstance(g, dict)}
        new = [x for x in (e.get('add') or []) if strip(x) not in have and os.path.isfile(os.path.join(ROOT, strip(x)))]
        if new:
            p['gallery'] = gallery + [{'image': x} for x in new]
            listed.append(f"{p['title']}: +{len(new)}")
    if listed:
        open(P, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=2))
    print('added to Pages lists:', '; '.join(listed) or 'nothing')

# Notebook (¿?) photos uploaded in Pages land loose in images/ too: they go into images/notebook/.
N = os.path.join(ROOT, 'content', 'notebook.json')
if os.path.isfile(N):
    ntext = open(N, encoding='utf-8').read()
    notes = [n for n in json.loads(ntext) if isinstance(n, dict)]
    rest = open(P, encoding='utf-8').read()
    for f in glob.glob(os.path.join(ROOT, 'content', '*.json')) + glob.glob(os.path.join(ROOT, '*.*')):
        if f not in (P, N) and f.endswith(('.json', '.html', '.js', '.css')):
            rest += open(f, encoding='utf-8').read()
    nmoved = []
    for old in dict.fromkeys(str(g.get('image')) for n in notes for g in (n.get('gallery') or []) if isinstance(g, dict) and g.get('image')):
        m = re.match(r'^(/?images/)([^/]+)$', old)
        if not m:
            continue
        name = m.group(2) if os.path.isfile(os.path.join(IMAGES, m.group(2))) else unquote(m.group(2))
        src = os.path.join(IMAGES, name)
        if not os.path.isfile(src):
            continue
        if json.dumps(old, ensure_ascii=False) in rest or ('/' + m.group(2)) in rest:
            print('also used elsewhere, left in place:', old)
            continue
        base, ext = os.path.splitext(name)
        new, n = name, 2
        same = os.path.join(IMAGES, 'notebook', name)
        twin = os.path.isfile(same) and filecmp.cmp(src, same, shallow=False)
        while not twin and os.path.exists(os.path.join(IMAGES, 'notebook', new)):
            new, n = f'{base}-{n}{ext}', n + 1
        written = m.group(2) if new == name else new
        ntext = ntext.replace(json.dumps(old, ensure_ascii=False), json.dumps(f'{m.group(1)}notebook/{written}', ensure_ascii=False))
        os.makedirs(os.path.join(IMAGES, 'notebook'), exist_ok=True)
        os.replace(src, os.path.join(IMAGES, 'notebook', new))
        nmoved.append(f'{name} -> notebook/{new}')
    if nmoved:
        json.loads(ntext)
        open(N, 'w', encoding='utf-8').write(ntext)
    print('notebook moved:', '; '.join(nmoved) or 'nothing')
