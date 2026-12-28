"""Write a small list mark into each project and notebook note so Pages CMS can show it
in the list: '>' when "Mostrar en la web" is on, '..........' when it is off, plus ' (S)'
when a project is "Seleccionado" (home page). Pages CMS list titles can't do if/else, so
this runs from GitHub Actions after content/projects.json or content/notebook.json change."""
import json, os
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
for name in ('projects.json', 'notebook.json'):
    p = os.path.join(root, 'content', name)
    if not os.path.exists(p):
        continue
    raw = open(p, encoding='utf-8').read()
    data = json.loads(raw)
    for x in data:
        if not isinstance(x, dict):
            continue
        m = '>' if x.get('published', True) is not False else '..........'
        if name == 'projects.json' and x.get('selected'):
            m += ' (S)'
        x['marca'] = m
    new = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    if new != raw:
        open(p, 'w', encoding='utf-8').write(new)
        print(name, 'marks updated')
    else:
        print(name, 'marks unchanged')
