# Write "Design Patterns Dataset.mrbl" from the parts in this folder.
#
#   python3 -I assemble.py            writes ../Design Patterns Dataset.mrbl
#   python3 -I assemble.py out.html   writes somewhere else (for a test copy)
#   python3 -I assemble.py --standalone out.html   for a static site without Marble
#
# The document is one Marble 0.4 app. body.html holds the page and everything
# declared on it (data-marble-part); every <style> and <script> below carries a
# fixed data-marble-id, so a rebuilt file addresses the same elements as the
# last one. Two lists are filled in the app, the marks and the comparison tray,
# and both are carried over from the existing document.
#
# Marble's runtime for parts is carried over too. A file without one gets it
# from Marble itself:  npx @bdhmin/marble parts runtime "<file>"
import argparse
import os
import re

SRC = os.path.dirname(os.path.abspath(__file__))
DOC = os.path.join(os.path.dirname(SRC), 'Design Patterns Dataset.mrbl')
parser = argparse.ArgumentParser()
parser.add_argument('output', nargs='?', default=DOC)
parser.add_argument('--standalone', action='store_true', help='read data/ immediately, without a Marble host')
args = parser.parse_args()
OUT = args.output
if args.standalone and not OUT.endswith('.html'):
    parser.error('--standalone requires a separate .html output file')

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
    # A static export should not include someone's saved notes or comparison tray.
    for field in ([] if args.standalone else LISTS):
        kept = items(field).search(was)
        if kept and kept.group(2).strip():
            body = items(field).sub(lambda m: m.group(1) + kept.group(2) + m.group(3), body, count=1)
    found = RUNTIME.search(was)
    runtime = found.group(0).rstrip('\n') + '\n' if found else ''

parts = [read('head.html')]
if args.standalone:
    parts.append('<meta name="dpd-standalone" content="true">\n')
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
