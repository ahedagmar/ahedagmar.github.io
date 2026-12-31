"""Day robot: create images/<year>_<Title>/ within a minute of saving a project in Pages CMS.

It creates the folder when the project is new (last 24 hours) or when one of its photos is
still loose in images/. It never writes content/projects.json and never moves photos (the
night robot does that), so it can't clash with Dagi editing. Older projects without photos
get no folder, and a folder whose photos were deleted is not brought back.
"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from project_folders_name import folder_name

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMAGES = os.path.join(ROOT, 'images')
SHARED = {'sin-usar', 'sitio', 'noticias', 'notebook'}
title = lambda p: str(p.get('title') or '').strip()

def titles_yesterday():
    git = lambda *a: subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    try:
        base = git('rev-list', '-1', '--before=24 hours ago', 'HEAD').strip()
        return {title(p) for p in json.loads(git('show', base + ':content/projects.json')) if isinstance(p, dict)}
    except Exception:
        return None  # unknown: treat no project as new

projects = [p for p in json.load(open(os.path.join(ROOT, 'content', 'projects.json'), encoding='utf-8')) if isinstance(p, dict)]
before = titles_yesterday()
made = []
for p in projects:
    if not title(p):
        continue
    gallery = p.get('gallery') if isinstance(p.get('gallery'), list) else []
    photos = [str(x) for x in [p.get('cover')] + [g.get('image') for g in gallery if isinstance(g, dict)] if x]
    own = {m.group(1) for m in (re.match(r'^/?images/([^/]+)/', x) for x in photos) if m} - SHARED
    if any(os.path.isdir(os.path.join(IMAGES, f)) for f in own):
        continue
    loose = any(re.match(r'^/?images/[^/]+$', x) for x in photos)
    new = before is not None and title(p) not in before
    name = folder_name(p)
    if not name or not (loose or new) or os.path.isdir(os.path.join(IMAGES, name)):
        continue
    os.makedirs(os.path.join(IMAGES, name))
    open(os.path.join(IMAGES, name, '.gitkeep'), 'w').close()
    made.append(name)
print('created:', ', '.join(made) or 'nothing')
