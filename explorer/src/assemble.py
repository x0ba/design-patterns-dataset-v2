# Write "Design Patterns Dataset.mrbl" from the parts in this folder.
#
#   python3 -I assemble.py            writes ../Design Patterns Dataset.mrbl
#   python3 -I assemble.py out.html   writes somewhere else (for a test copy)
#
# The document is one Marble 0.4 app. body.html holds the page and everything
# declared on it (data-marble-part); every <style> and <script> below carries a
# fixed data-marble-id, so a rebuilt file addresses the same elements as the
# last one. Two lists are filled in the app, the marks and the comparison tray,
# and both are carried over from the existing document.
#
# Marble's runtime for parts is carried over too. A file without one gets it
# from Marble itself:  npx @bdhmin/marble parts runtime "<file>"
import os
import re
import sys

SRC = os.path.dirname(os.path.abspath(__file__))
DOC = os.path.join(os.path.dirname(SRC), 'Design Patterns Dataset.mrbl')
OUT = sys.argv[1] if len(sys.argv) > 1 else DOC

STYLES = ['css-base', 'css-views', 'css-panes', 'css-more']
SCRIPTS = ['js-fresh', 'js-core', 'js-draw', 'js-input', 'js-overview', 'js-screens', 'js-screen', 'js-codebook', 'js-trees', 'js-review']
LISTS = ['marks', 'tray']
RUNTIME = re.compile(r'<script\b[^>]*\bdata-marble-runtime="records@2"[^>]*>.*?</script>\n?', re.S)


def items(field):
    # what a list holds: everything between its tag and its template
    return re.compile(r'(<ol\b[^>]*\bdata-marble-field="%s"[^>]*>)(.*?)(<template\b)' % field, re.S)


def read(name):
    with open(os.path.join(SRC, name), encoding='utf-8') as f:
        return f.read()


body = read('body.html')
runtime = ''
if os.path.exists(DOC):
    with open(DOC, encoding='utf-8') as f:
        was = f.read()
    for field in LISTS:
        kept = items(field).search(was)
        if kept and kept.group(2).strip():
            body = items(field).sub(lambda m: m.group(1) + kept.group(2) + m.group(3), body, count=1)
    found = RUNTIME.search(was)
    runtime = found.group(0).rstrip('\n') + '\n' if found else ''

parts = [read('head.html')]
parts += [f'<style data-marble-id="{s}">\n{read(s + ".css")}</style>\n' for s in STYLES]
parts.append('</head>\n')
parts.append(body)
parts += [f'<script data-marble-id="{s}">\n{read(s + ".js")}</script>\n' for s in SCRIPTS]
parts.append(runtime)
parts.append('</body>\n</html>\n')
html = ''.join(parts)

tmp = OUT + '.part'
with open(tmp, 'w', encoding='utf-8') as f:
    f.write(html)
os.replace(tmp, OUT)
print(f'{OUT}: {len(html):,} characters' + ('' if runtime else '; no runtime yet, see the top of this script'))
