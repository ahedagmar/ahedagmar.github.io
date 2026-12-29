"""Folder name for a project: images/<year>_<Title>."""
import re, unicodedata

def folder_name(p):
    t = str(p.get('title') or '').strip()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('Ä', 'Ae'), ('Ö', 'Oe'), ('Ü', 'Ue'), ('ß', 'ss')):
        t = t.replace(a, b)
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    words = re.findall(r'[A-Za-z0-9]+', t)
    name = ''.join(w[:1].upper() + w[1:] for w in words)
    year = re.sub(r'\D', '', str(p.get('year') or ''))[:4]
    return (year + '_' if year else '') + name
