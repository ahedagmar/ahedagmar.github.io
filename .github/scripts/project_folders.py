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
