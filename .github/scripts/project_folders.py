"""Create an image folder (images/<year>_<Title>/) for every project that has none yet.

Runs from GitHub Actions after content/projects.json changes (e.g. a new project saved
in Pages CMS). It only adds empty folders (with a .gitkeep) and never moves or deletes files.
"""
import json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
projects = json.load(open(os.path.join(ROOT, 'content', 'projects.json'), encoding='utf-8'))
images = os.path.join(ROOT, 'images')

def folder_name(p):
    t = str(p.get('title') or '').strip()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('Ä', 'Ae'), ('Ö', 'Oe'), ('Ü', 'Ue'), ('ß', 'ss')):
        t = t.replace(a, b)
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    words = re.findall(r'[A-Za-z0-9]+', t)
    name = ''.join(w[:1].upper() + w[1:] for w in words)
    year = re.sub(r'\D', '', str(p.get('year') or ''))[:4]
    return (year + '_' if year else '') + name

def used_folders(p):
    paths = [p.get('cover')] + [g.get('image') for g in (p.get('gallery') or []) if isinstance(g, dict)]
    out = set()
    for x in paths:
        m = re.match(r'^/?images/([^/]+)/', str(x or ''))
        if m:
            out.add(m.group(1))
    return out

made = []
for p in projects if isinstance(projects, list) else []:
    if not str(p.get('title') or '').strip():
        continue
    if used_folders(p) - {'sin-usar', 'sitio', 'noticias', 'notebook'}:
        continue  # already has its own folder
    name = folder_name(p)
    if not name or os.path.isdir(os.path.join(images, name)):
        continue
    os.makedirs(os.path.join(images, name))
    open(os.path.join(images, name, '.gitkeep'), 'w').close()
    made.append(name)
print('created:', ', '.join(made) or 'nothing')
