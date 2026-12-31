"""Create an image folder (images/<year>_<Title>/) for every project that has none yet.

Runs from GitHub Actions after content/projects.json changes (e.g. a new project saved
in Pages CMS). It only adds empty folders (with a .gitkeep) and never moves or deletes files.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
projects = json.load(open(os.path.join(ROOT, 'content', 'projects.json'), encoding='utf-8'))
images = os.path.join(ROOT, 'images')

from project_folders_name import folder_name

def used_folders(p):
    paths = [p.get('cover')] + [g.get('image') for g in (p.get('gallery') or []) if isinstance(g, dict)]
    out = set()
    for x in paths:
        m = re.match(r'^/?images/([^/]+)/', str(x or ''))
        # a folder only counts if it still exists (git drops a folder when its last photo is deleted)
        if m and os.path.isdir(os.path.join(images, m.group(1))):
            out.add(m.group(1))
    return out

def keep(folder):
    """A .gitkeep makes the folder survive when all its photos are deleted."""
    f = os.path.join(images, folder, '.gitkeep')
    if not os.path.exists(f):
        open(f, 'w').close()

made = []
for p in projects if isinstance(projects, list) else []:
    if not str(p.get('title') or '').strip():
        continue
    own = used_folders(p) - {'sin-usar', 'sitio', 'noticias', 'notebook'}
    if own:
        for f in own:
            keep(f)
        continue  # already has its own folder
    name = folder_name(p)
    if not name:
        continue
    if os.path.isdir(os.path.join(images, name)):
        keep(name)
        continue
    os.makedirs(os.path.join(images, name))
    keep(name)
    made.append(name)
print('created:', ', '.join(made) or 'nothing')
