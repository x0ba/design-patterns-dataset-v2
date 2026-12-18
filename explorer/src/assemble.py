# Write "Design Patterns Dataset.mrbl" from the parts in this folder.
#
#   python3 -I assemble.py            writes ../Design Patterns Dataset.mrbl
#   python3 -I assemble.py out.html   writes somewhere else (for a test copy)
#
# The document is one Marble app: every <style> and <script> below carries a
# fixed data-marble-id, so a rebuilt file addresses the same elements as the
# last one. The Marks list is the only content a person adds in the app, so
# it is carried over from the existing document rather than reset.
#
# Write over the document only while nobody has it open in Marble; on an
# open page, change it with Marble's own edits instead.
import os
import re
import sys

SRC = os.path.dirname(os.path.abspath(__file__))
DOC = os.path.join(os.path.dirname(SRC), 'Design Patterns Dataset.mrbl')
OUT = sys.argv[1] if len(sys.argv) > 1 else DOC

STYLES = ['css-base', 'css-views', 'css-panes', 'css-more']
SCRIPTS = ['js-core', 'js-draw', 'js-input', 'js-overview', 'js-screens', 'js-screen', 'js-codebook', 'js-trees', 'js-review']
MARKS = re.compile(r'(<ol class="marks" data-marble-id="marks-list">)(.*?)(</ol>)', re.S)


def read(name):
    with open(os.path.join(SRC, name), encoding='utf-8') as f:
        return f.read()


body = read('body.html')
if os.path.exists(DOC):
    kept = MARKS.search(open(DOC, encoding='utf-8').read())
    if kept and kept.group(2).strip():
        body = MARKS.sub(lambda m: m.group(1) + kept.group(2) + m.group(3), body, count=1)

parts = [read('head.html')]
parts += [f'<style data-marble-id="{s}">\n{read(s + ".css")}</style>\n' for s in STYLES]
parts.append('</head>\n')
parts.append(body)
parts += [f'<script data-marble-id="{s}">\n{read(s + ".js")}</script>\n' for s in SCRIPTS]
parts.append(f'<script data-marble-id="affordances-js">\n{read("affordances.js")}\n</script>\n')
parts.append('</body>\n</html>\n')
html = ''.join(parts)

tmp = OUT + '.part'
with open(tmp, 'w', encoding='utf-8') as f:
    f.write(html)
os.replace(tmp, OUT)
print(f'{OUT}: {len(html):,} characters')
