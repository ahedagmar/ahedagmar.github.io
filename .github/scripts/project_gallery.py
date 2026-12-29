"""Add newly uploaded photos to their project's gallery, in number order.

Runs from GitHub Actions when files are added under images/ (e.g. uploaded in the Pages
CMS media section). Takes the added file paths as arguments. For each project whose folder
received new photos:
- if the project has no cover yet, the photo with the lowest number becomes the cover;
- the other new photos are appended to the end of the gallery, sorted by their number
  (2 before 10). Photos already in the gallery keep their place, and photos you removed
  from a gallery are never put back (only files added in this upload are used).
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(ROOT, 'content', 'projects.json')
EXT = ('.jpg', '.jpeg', '.png', '.gif', '.webp')

def folder_name(p):
    from project_folders_name import folder_name as f
    return f(p)

def natural(path):
    name = os.path.basename(path)
    nums = re.findall(r'\d+', name)
    return (int(nums[-1]) if nums else 10**9, name.lower())

def folder_of(x):
    m = re.match(r'^/?images/([^/]+)/', str(x or ''))
    return m.group(1) if m else None

added = [a for a in sys.argv[1:] if a.startswith('images/') and a.lower().endswith(EXT) and os.path.exists(os.path.join(ROOT, a))]
if not added:
    print('no new photos'); sys.exit(0)
raw = open(P, encoding='utf-8').read()
projects = json.loads(raw)
changed = []
for p in projects:
    if not isinstance(p, dict) or not str(p.get('title') or '').strip():
        continue
    gal = p.get('gallery') if isinstance(p.get('gallery'), list) else []
    folders = {folder_of(p.get('cover'))} | {folder_of(g.get('image')) for g in gal if isinstance(g, dict)}
    folders.discard(None)
    folders -= {'sin-usar', 'sitio', 'noticias', 'notebook'}
    if not folders:
        folders = {folder_name(p)}
    used = {str(p.get('cover') or '').lstrip('/')} | {str(g.get('image') or '').lstrip('/') for g in gal if isinstance(g, dict)}
    new = sorted([a for a in added if folder_of(a) in folders and a not in used], key=natural)
    if not new:
        continue
    cover_file = str(p.get('cover') or '').lstrip('/')
    if not cover_file or not os.path.exists(os.path.join(ROOT, cover_file)):
        p['cover'] = '/' + new.pop(0)
    gal = gal + [{'image': '/' + a} for a in new]
    p['gallery'] = gal
    changed.append(p['title'].strip())
if changed:
    open(P, 'w', encoding='utf-8').write(json.dumps(projects, ensure_ascii=False, indent=2) + '\n')
print('updated:', ', '.join(changed) or 'nothing')
