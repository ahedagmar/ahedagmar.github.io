"""Write a small list mark into each project so Pages CMS can show it in the list:
'>' when "Mostrar en la web" is on, '..........' when it is off, plus ' (S)' when
"Seleccionado" (home page) is on. Pages CMS list titles can't do if/else, so this runs
from GitHub Actions after content/projects.json changes."""
import json, os
p = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'content', 'projects.json')
raw = open(p, encoding='utf-8').read()
data = json.loads(raw)
for x in data:
    if not isinstance(x, dict):
        continue
    m = ('>' if x.get('published', True) is not False else '..........') + (' (S)' if x.get('selected') else '')
    x['marca'] = m
new = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
if new != raw:
    open(p, 'w', encoding='utf-8').write(new)
    print('marks updated')
else:
    print('marks unchanged')
