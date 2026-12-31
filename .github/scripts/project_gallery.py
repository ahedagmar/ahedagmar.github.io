"""Keep content/auto-gallery.json: photos uploaded to a project's folder, in number order.

Runs from GitHub Actions when files are added under images/ (e.g. uploaded in the Pages CMS
media section), with the added paths as arguments. It never writes content/projects.json
(the file Dagi edits in Pages CMS), so saving there never clashes with this robot.
The site reads auto-gallery.json and, for each project, shows these photos after the gallery
chosen in Pages (and uses the first one as cover if the project has none).
When many photos are uploaded in a row GitHub skips some of the runs, so this also picks up
everything added since the last time the list was saved. If a project has no photos chosen in
Pages, its whole folder is shown.
Photos deleted from images/ are dropped from the list on the next run.
"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from project_folders_name import folder_name
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(ROOT, 'content', 'projects.json')
A = os.path.join(ROOT, 'content', 'auto-gallery.json')
EXT = ('.jpg', '.jpeg', '.png', '.gif', '.webp')

def natural(path):
    nums = re.findall(r'\d+', os.path.basename(path))
    return (int(nums[-1]) if nums else 10**9, os.path.basename(path).lower())

def folder_of(x):
    m = re.match(r'^/?images/([^/]+)/', str(x or ''))
    return m.group(1) if m else None

exists = lambda x: os.path.exists(os.path.join(ROOT, str(x).lstrip('/')))
try:
    auto = json.load(open(A, encoding='utf-8'))
except Exception:
    auto = {}

def added_since_last_save():
    git = lambda *a: subprocess.run(['git', '-c', 'core.quotePath=false', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    try:
        base = git('log', '-1', '--format=%H', '--', 'content/auto-gallery.json').strip()
        return git('diff', '--name-only', '--no-renames', '--diff-filter=A', base, 'HEAD', '--', 'images/').splitlines() if base else []
    except Exception:
        return []

def photos_in(folder):
    d = os.path.join(ROOT, 'images', folder)
    return ['images/%s/%s' % (folder, n) for n in os.listdir(d) if n.lower().endswith(EXT)] if os.path.isdir(d) else []

added = [a for a in dict.fromkeys(sys.argv[1:] + added_since_last_save()) if a.startswith('images/') and a.lower().endswith(EXT) and exists(a)]
projects = json.load(open(P, encoding='utf-8'))
for p in projects:
    if not isinstance(p, dict) or not str(p.get('title') or '').strip():
        continue
    title = p['title'].strip()
    gal = p.get('gallery') if isinstance(p.get('gallery'), list) else []
    folders = {folder_of(p.get('cover'))} | {folder_of(g.get('image')) for g in gal if isinstance(g, dict)}
    folders.discard(None)
    folders -= {'sin-usar', 'sitio', 'noticias', 'notebook'}
    if not folders:
        folders = {folder_name(p)}
    used = {str(p.get('cover') or '').lstrip('/')} | {str(g.get('image') or '').lstrip('/') for g in gal if isinstance(g, dict)}
    e = auto.get(title, {})
    lst = [x for x in e.get('add', []) if exists(x) and x.lstrip('/') not in used]
    new = [a for a in added if folder_of(a) in folders]
    if not any(isinstance(g, dict) and (g.get('image') or g.get('youtube_url')) for g in gal):
        new += [a for f in folders for a in photos_in(f)]
    for a in new:
        if a not in used and '/' + a not in lst:
            lst.append('/' + a)
    lst.sort(key=natural)
    out = {}
    if (not p.get('cover') or not exists(p['cover'])) and lst:
        out['cover'] = lst[0]
    if lst:
        out['add'] = lst[1:] if 'cover' in out else lst
    if out:
        auto[title] = out
    else:
        auto.pop(title, None)
titles = {str(p.get('title') or '').strip() for p in projects if isinstance(p, dict)}
auto = {k: v for k, v in auto.items() if k in titles}
new = json.dumps(auto, ensure_ascii=False, indent=2) + '\n'
old = open(A, encoding='utf-8').read() if os.path.exists(A) else ''
if new != old:
    open(A, 'w', encoding='utf-8').write(new)
print('auto-gallery:', ', '.join(auto) or 'empty')
