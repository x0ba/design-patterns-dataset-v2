# Build the explorer's data files from the copy pull.py made.
#
#   uv run --with pillow --with numpy --with scikit-learn python -I build.py
#
# Reads the work folder (ATLAS_EXPLORER_WORK, default
# ~/.local/share/atlas-explorer) and writes core.json, labels.json,
# trees.json, agreement.json, proposals.json, manifest.json and
# screens/<id>.json into "Design Patterns Dataset data" beside the explorer
# document. Screenshots are renamed to their first 16 hex digits.
#
# What it derives, beyond reshaping:
# - one parent per region from the inferred graph (the smallest container;
#   a region with the same bounds as a broader one hangs under it)
# - whole-tree similarity between screens (entries, parent>child pairs and
#   three-step paths weighted by rarity, cosine), the 40 nearest per screen
# - a 2-D map of screens by that similarity (t-SNE) and its spanning tree
# - rater agreement per level, per rater pair and per entry, and the pairs of
#   entries raters put on the same region
import json, os, glob, math, time, collections, hashlib, re

C = os.path.expanduser(os.environ.get('ATLAS_EXPLORER_WORK', '~/.local/share/atlas-explorer'))
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'Design Patterns Dataset data')
os.makedirs(D + '/screens', exist_ok=True)

def load(name):
    return json.load(open(os.path.join(C, name)))

state = load('state.json')
book_raw = load('book.json')
labels_raw = load('labels.json')
patterns_raw = load('patterns.json')
agree_raw = load('agreement.json')
props_raw = load('proposals.json')

LEVELS = ['archetype', 'pattern', 'component', 'unknown']
LV = {k: i for i, k in enumerate(LEVELS)}

# ---- codebook
book = []
E = {}
DIM = {}  # (entry, key) -> (dim index, {value: index})
for i, b in enumerate(book_raw):
    E[b['id']] = i
    dims = []
    for j, d in enumerate(b.get('dims') or []):
        dims.append([d['key'], d['name'], 1 if d.get('sel') == 'many' else 0, d['values']])
        DIM[(b['id'], d['key'])] = (j, {v: k for k, v in enumerate(d['values'])})
    book.append([b['id'], b['name'], LV.get(b['level'], 3), b.get('def') or '', b.get('unit') or '', dims])

def pentry(v):
    # accepted proposals carry their new entry as JSON text; merged ones point at a group
    if isinstance(v, str):
        try: v = json.loads(v)
        except Exception: return eidx(v)
    if isinstance(v, dict) and v.get('id'): return eidx(v['id'])
    return -2

EXTRA, XI = [], {}   # entries named in votes that the current codebook no longer has
def eidx(x):
    if x is None or x == '∅' or x == '': return -2
    if x == '?': return -1
    if x in E: return E[x]
    if x not in XI:
        XI[x] = len(EXTRA); EXTRA.append(x)
    return -100 - XI[x]

# ---- screens
screens = state['screens']
screens.sort(key=lambda s: s['id'])
SI = {s['id']: i for i, s in enumerate(screens)}
repos, topics = [], []
RI, TI = {}, {}
def intern(table, index, v):
    if v not in index:
        index[v] = len(table); table.append(v)
    return index[v]

batches = sorted({s['batch'] for s in screens})
binfo = {b['batch']: b for b in state['batches']}
BI = {b: i for i, b in enumerate(batches)}
sources = state.get('catalog') or []
SRC = {s['id']: i for i, s in enumerate(sources)}

def origin(s):
    if s.get('sourceId'): return 3
    kind = (binfo.get(s['batch']) or {}).get('kind')
    if kind == 'legacy' or '[v1 ' in (s.get('route') or ''):
        return 0 if (s['repo'] or '').startswith('gen-') else 1
    return 2

QUAL = {None: 0, 'passed': 1, 'held': 2, 'pending': 3}
exported = {x['screen'] for x in labels_raw}

def route_clean(r):
    # v1 imports carry "[v1 batch/page n/m]" on the route; keep the route and
    # move the page position into its own field.
    m = re.match(r'^(.*?)\s*\[v1 ([^\]]*?)(?:\s+(\d+)/(\d+))?\]\s*$', r or '')
    if not m: return r or '', None
    pos = [int(m.group(3)), int(m.group(4))] if m.group(3) else None
    return m.group(1) or '/', pos

# average colour of each screenshot, for the tile shown before its picture
try:
    from PIL import Image
except Exception:
    Image = None
colour_cache_file = C + '/colours.json'
colours = json.load(open(colour_cache_file)) if os.path.exists(colour_cache_file) else {}
def colour(h):
    if h in colours: return colours[h]
    p = D + '/img/m/' + h[:16] + '.jpg'
    if not os.path.exists(p): p = D + '/img/m/' + h + '.jpg'
    if Image is None or not os.path.exists(p): return None
    im = Image.open(p).convert('RGB').resize((1, 1), Image.BOX)
    r, g, b = im.getpixel((0, 0))
    colours[h] = '%02x%02x%02x' % (r, g, b)
    return colours[h]

# rename screenshots to their short hash (keeps core.json small); idempotent
for size in ('m', 'l'):
    for f in glob.glob(D + '/img/%s/*.jpg' % size):
        base = os.path.basename(f)[:-4]
        if len(base) == 64:
            dst = D + '/img/%s/%s.jpg' % (size, base[:16])
            if not os.path.exists(dst): os.rename(f, dst)
            else: os.remove(f)

# ---- labels (current labels, exportable screens)
names = []          # names given to unclassified regions
NI = {}
labels = [0] * len(screens)
def box_of(p):
    xs = [q[0] for q in p]; ys = [q[1] for q in p]
    x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
    return [round(x0), round(y0), round(x1 - x0), round(y1 - y0)]
def rect(p):
    if len(p) != 4: return False
    xs = sorted({round(q[0]) for q in p}); ys = sorted({round(q[1]) for q in p})
    return len(xs) <= 2 and len(ys) <= 2

graphs = {}
for f in glob.glob(C + '/raw/graph/*.json'):
    try:
        g = json.load(open(f))
        graphs[g['screen']] = g
    except Exception:
        pass

level_counts = collections.Counter()
entry_regions = collections.Counter()
entry_screens = collections.defaultdict(set)
attr_counts = collections.defaultdict(collections.Counter)  # (entry, dim) -> value counts
for row in labels_raw:
    sid = row['screen']
    if sid not in SI: continue
    g = graphs.get(sid)
    gname = {}
    if g:
        for n in g['nodes']:
            gname[n['index']] = n.get('name')
    out = []
    for k, l in enumerate(row['labels']):
        e = eidx(l['id'])
        b = box_of(l['p'])
        attrs = []
        if e >= 0:
            for key, vals in (l.get('attrs') or {}).items():
                d = DIM.get((l['id'], key))
                if not d: continue
                vi = [d[1][v] for v in vals if v in d[1]]
                if vi:
                    attrs.append([d[0]] + vi)
                    for v in vi: attr_counts[(e, d[0])][v] += 1
            level_counts[book[e][2]] += 1
            entry_regions[e] += 1
            entry_screens[e].add(sid)
        else:
            level_counts[3] += 1
        nm = -1
        if e < 0:
            n = (l.get('gap') or {}).get('name') if isinstance(l.get('gap'), dict) else None
            n = n or gname.get(k)
            if n and n != '?': nm = intern(names, NI, n)
        poly = None if rect(l['p']) else [round(c) for q in l['p'] for c in q]
        out.append([e] + b + [attrs, nm] + ([poly] if poly else []))
    labels[SI[sid]] = out

# ---- trees: one parent per region, from the inferred graph
PEER = ['adjacent to', 'aligned with', 'precedes', 'repeats', 'overlaps', 'shares bounds with']
PI = {k: i for i, k in enumerate(PEER)}
def rank_of(e):
    return 3 if e < 0 else book[e][2]

par = [0] * len(screens)
same = [0] * len(screens)
peers = [0] * len(screens)
for sid, g in graphs.items():
    if sid not in SI or not labels[SI[sid]]: continue
    regs = labels[SI[sid]]
    n = len(regs)
    nid = {x['id']: x['index'] for x in g['nodes']}
    area = lambda i: max(1, regs[i][3] * regs[i][4])
    parents = [-1] * n
    cands = collections.defaultdict(list)
    shared = collections.defaultdict(list)
    pe = []
    for ed in g['edges']:
        a, b = nid.get(ed['from']), nid.get(ed['to'])
        if a is None or b is None or a >= n or b >= n: continue
        if ed['type'] == 'contains':
            cands[b].append(a)
        elif ed['type'] == 'shares bounds with':
            shared[a].append(b); shared[b].append(a)
            pe += [PI[ed['type']], a, b]
        elif ed['type'] in PI:
            pe += [PI[ed['type']], a, b]
    for b, cs in cands.items():
        parents[b] = min(cs, key=area)
    flag = []
    # a region with exactly the bounds of a broader one hangs under it
    for b in range(n):
        for a in shared.get(b, []):
            if rank_of(regs[a][0]) < rank_of(regs[b][0]) and parents[b] in (-1, parents[a]) and parents[a] != b:
                parents[b] = a; flag.append(b); break
    # break any cycle
    for b in range(n):
        seen, x = set(), b
        while x != -1 and x not in seen:
            seen.add(x); x = parents[x]
        if x != -1: parents[b] = -1
    par[SI[sid]] = parents
    same[SI[sid]] = flag
    peers[SI[sid]] = pe

# Release the raw graph and label trees before building similarity vectors.
graph_count = len(graphs)
del graphs, labels_raw

def children_of(parents):
    ch = collections.defaultdict(list)
    for i, p in enumerate(parents):
        ch[p].append(i)
    return ch

# ---- recurring subtrees, as queries the app's matcher can run
def pattern_query(pg):
    nodes = {x['id']: x for x in pg['nodes']}
    kids = collections.defaultdict(list); has_parent = set()
    for ed in pg['edges']:
        if ed['type'] in ('contains', 'shares bounds with'):
            kids[ed['from']].append(ed['to']); has_parent.add(ed['to'])
    roots = [k for k in nodes if k not in has_parent] or list(nodes)[:1]
    def q(k, seen):
        if k in seen: return None
        seen = seen | {k}
        return [eidx(nodes[k]['entry']), [c for c in (q(x, seen) for x in kids[k]) if c]]
    return q(roots[0], frozenset()), roots[0]

rep = []
for p in patterns_raw:
    qry, root = pattern_query(p['graph'])
    ex = []
    for x in p['examples']:
        try: ex.append([x['screen'], int(x['node'][1:])])
        except Exception: pass
    rep.append([p['name'], p['count'], p['screens'], qry, ex])

# ---- whole-tree similarity: entries, parent>child pairs and three-step paths,
# weighted by rarity; cosine; the strongest neighbours of each screen
feats = {}
for i, s in enumerate(screens):
    regs = labels[i]; parents = par[i]
    if not regs or not parents: continue
    f = collections.Counter()
    ent = lambda k: regs[k][0]
    for k in range(len(regs)):
        e = ent(k)
        f[('e', e)] += 1
        p = parents[k]
        if p >= 0:
            f[('p', ent(p), e)] += 1
            gp = parents[p]
            if gp >= 0: f[('g', ent(gp), ent(p), e)] += 1
    feats[i] = f
df = collections.Counter()
for f in feats.values():
    for k in f: df[k] += 1
N = max(1, len(feats))
vec = {}
for i, f in feats.items():
    v = {}
    for k, c in f.items():
        if k[0] == 'e' and k[1] < 0: w = 0.15
        else: w = math.log((N + 1) / (df[k] + 0.5))
        if k[0] == 'p': w *= 1.5
        if k[0] == 'g': w *= 1.8
        v[k] = math.sqrt(c) * w
    nrm = math.sqrt(sum(x * x for x in v.values())) or 1
    vec[i] = {k: x / nrm for k, x in v.items()}
del feats
inv = collections.defaultdict(list)
for i, v in vec.items():
    for k, x in v.items(): inv[k].append((i, x))
nb = [0] * len(screens)
for i, v in vec.items():
    acc = collections.defaultdict(float)
    for k, x in v.items():
        if df[k] > 400: continue  # too common to tell screens apart
        for j, y in inv[k]:
            if j != i: acc[j] += x * y
    # same image elsewhere is a duplicate, not a neighbour
    img = screens[i]['image']
    best = sorted(((s, j) for j, s in acc.items() if screens[j]['image'] != img), reverse=True)[:40]
    nb[i] = [x for sj in best for x in (sj[1], round(sj[0] * 100))]

del inv

# 2-D map of screens by tree similarity, with a spanning tree of nearest links
mapxy = [0] * len(screens)
mst = []
try:
    import numpy as np
    from sklearn.manifold import TSNE
    keys = sorted(vec)
    vocab = {}
    for i in keys:
        for k in vec[i]:
            if df[k] >= 2: vocab.setdefault(k, len(vocab))
    X = np.zeros((len(keys), len(vocab)), dtype=np.float32)
    for r, i in enumerate(keys):
        for k, x in vec[i].items():
            if k in vocab: X[r, vocab[k]] = x
    Y = TSNE(n_components=2, metric='cosine', init='pca', perplexity=30, random_state=7).fit_transform(X)
    Y -= Y.min(0); Y /= (Y.max(0) + 1e-9)
    for r, i in enumerate(keys):
        mapxy[i] = [round(float(Y[r, 0]) * 1000), round(float(Y[r, 1]) * 1000)]
    # Prim over cosine distance, on the vectors already normalised
    S = X @ X.T
    n = len(keys)
    intree = np.zeros(n, bool); intree[0] = True
    best = 1 - S[0].copy(); frm = np.zeros(n, int)
    for _ in range(n - 1):
        best[intree] = np.inf
        j = int(np.argmin(best)); intree[j] = True
        mst.append([keys[int(frm[j])], keys[j]])
        d = 1 - S[j]
        upd = d < best
        best[upd] = d[upd]; frm[upd] = j
except Exception as ex:
    print('map skipped:', ex)

# ---- agreement: from every screen's report
def rlabels(r):
    for k in ('labels', 'raw'):
        v = r.get(k)
        if isinstance(v, list) and v and isinstance(v[0], dict): return v
    return []
pair_lv = collections.defaultdict(lambda: [0, 0])     # (level, a, b) -> [agree, total]
dissent = collections.defaultdict(collections.Counter)  # level -> kind
entry_ag = collections.defaultdict(lambda: [0, 0, 0, 0])  # e -> [groups, unanimous, majority, no winner]
confuse = collections.Counter()
confuse_at = collections.defaultdict(list)
# pull.py writes one file per screen. Remember the paths, not the decoded
# histories and vote trees. Finish all agreement and proposal indexing before
# loading details again so that legacy entry IDs keep their original order.
screen_detail = {}
for f in glob.glob(C + '/raw/screen/*.json'):
    try: s = json.load(open(f))
    except Exception: continue
    sid = s['id']
    screen_detail[sid] = f
    rep_ = s.get('report') or {}
    ratings = s.get('ratings') or []
    rl = {r['rater']: rlabels(r) for r in ratings}
    for ui, u in enumerate(rep_.get('units') or []):
        v = u['votes']
        if len(v) != 3: continue
        ev = [eidx(x) for x in v]
        named = [x for x in ev if x >= 0]
        lvls = {book[x][2] for x in named}
        lv = min(lvls) if lvls else 3
        c = collections.Counter(x for x in ev if x != -2)
        top = c.most_common(1)[0][1] if c else 0
        kind = 'unanimous' if top == 3 else 'majority' if top == 2 else 'divided'
        dissent[lv][kind] += 1
        for a, b in ((0, 1), (0, 2), (1, 2)):
            pr = pair_lv[(lv, a, b)]
            pr[1] += 1
            if ev[a] == ev[b]: pr[0] += 1
        for x in set(named):
            ea = entry_ag[x]
            ea[0] += 1
            n_x = ev.count(x)
            if n_x == 3: ea[1] += 1
            elif n_x == 2: ea[2] += 1
            else: ea[3] += 1
        uniq = sorted({x for x in ev if x != -2})
        if len(uniq) >= 2:
            for a in range(len(uniq)):
                for b in range(a + 1, len(uniq)):
                    key = (uniq[a], uniq[b])
                    confuse[key] += 1
                    if len(confuse_at[key]) < 60:
                        # the box of the first rater who voted either side
                        bx = None
                        for r in range(3):
                            if ev[r] in key and u['indices'][r] is not None:
                                lab = rl.get(r + 1) or []
                                ii = u['indices'][r]
                                if isinstance(ii, int) and ii < len(lab): bx = box_of(lab[ii]['p']); break
                        if bx: confuse_at[key].append([sid] + bx)

conf = [[a, b, n, confuse_at[(a, b)]] for (a, b), n in confuse.most_common(160) if not (a < 0 and b < 0)]
agreement = {
    'n': agree_raw['n'], 'observed': agree_raw['observed'], 'alpha': agree_raw['alpha'],
    'classified': agree_raw.get('classified'), 'unclassified': agree_raw.get('unclassified'),
    'versions': [[v['name'], v['n'], v['observed'], v['alpha']] for v in agree_raw.get('versions') or []],
    'dims': [[d['name'], d['n'], d['observed'], d['alpha']] for d in agree_raw.get('dimensions') or []],
    'pairs': {'%d' % lv: [pair_lv[(lv, a, b)] for a, b in ((0, 1), (0, 2), (1, 2))] for lv in range(4)},
    'dissent': {'%d' % lv: [dissent[lv]['unanimous'], dissent[lv]['majority'], dissent[lv]['divided']] for lv in range(4)},
    'entries': {'%d' % e: v for e, v in entry_ag.items()},
    'confusions': conf,
}

# ---- proposals, grouped as the dashboard groups them
groups = []
for g in props_raw:
    reps = [g] + list(g.get('related') or [])
    rr, scr = [], set()
    for r in reps:
        reg = r.get('region')
        if isinstance(reg, str):
            try: reg = json.loads(reg)
            except Exception: reg = None
        if not reg: continue
        if r['screen'] not in SI: continue
        scr.add(r['screen'])
        rr.append([r['screen']] + box_of(reg) + [r.get('rater') or 0])
    groups.append([g['id'], g.get('name') or '', g.get('reason') or '', g.get('state') or 'open',
                   pentry(g.get('entry')), len(scr), rr])

# ---- per-screen detail, read when a screen opens
def compact_setup(st):
    if not st: return None
    keep = {}
    for k in ('command', 'install', 'port', 'routes', 'reason', 'mocked', 'python', 'database', 'services', 'patches', 'mocks', 'serverMocks', 'extra', 'omit', 'root'):
        v = st.get(k)
        if v in (None, '', [], {}, False) and k not in ('mocked',): continue
        if k in ('patches',): v = len(v)
        if k in ('mocks', 'serverMocks'): v = sorted(v)[:20] if isinstance(v, dict) else v
        if k == 'database' and isinstance(v, dict): v = v.get('name') or True
        keep[k] = v
    return keep

written = 0
for sid, path in screen_detail.items():
    if sid not in SI: continue
    with open(path) as f:
        s = json.load(f)
    rep_ = s.get('report') or {}
    units = []
    for u in rep_.get('units') or []:
        units.append([eidx(x) for x in u['votes']] + [x if isinstance(x, int) else -1 for x in u['indices']])
    raters = []
    for r in sorted(s.get('ratings') or [], key=lambda r: r['rater']):
        ls = rlabels(r)
        raters.append([[eidx(l['id'])] + box_of(l['p']) for l in ls if l.get('p')])
    dims = {}
    for k, d in (rep_.get('dimensions') or {}).items():
        rows = [[json.loads(c) if isinstance(c, str) else c for c in row] for row in d.get('rows') or []]
        dims[k] = [d.get('n'), d.get('observed'), d.get('alpha'), rows]
    q = s.get('quality') or {}
    hist = []
    for h in (s.get('history') or [])[:20]:
        hist.append({k: h.get(k) for k in ('at', 'time', 'kind', 'note', 'reviewer', 'source') if h.get(k) is not None})
    props = []
    for p in s.get('proposals') or []:
        reg = p.get('region')
        if isinstance(reg, str):
            try: reg = json.loads(reg)
            except Exception: reg = None
        props.append([p.get('id'), p.get('rater'), box_of(reg) if reg else None, p.get('name') or '', p.get('reason') or '', p.get('state') or '', pentry(p.get('entry')), p.get('root')])
    nodes = []
    for n in s.get('nodes') or []:
        if isinstance(n, list) and len(n) >= 6:
            nodes.append([n[0], (n[1] or '')[:80], round(n[2]), round(n[3]), round(n[4]), round(n[5])])
    out = {
        'id': sid, 'sha': s.get('sha'), 'license': s.get('license'), 'version': (s.get('version') or '')[:12],
        'setup': compact_setup(s.get('setup')),
        'quality': {'state': q.get('state'), 'score': q.get('score'), 'details': q.get('details')} if q else None,
        'models': s.get('labelModels') or [], 'source': s.get('labelSource'),
        'units': units, 'raters': raters, 'n': rep_.get('n'), 'observed': rep_.get('observed'), 'alpha': rep_.get('alpha'),
        'dims': dims, 'history': hist, 'changes': len(s.get('changes') or []), 'assisted': len(s.get('assisted') or []),
        'imports': len(s.get('imports') or []), 'proposals': props, 'nodes': nodes,
        'capture': s.get('capture'), 'web': s.get('source') if isinstance(s.get('source'), dict) else None,
    }
    js = json.dumps(out, separators=(',', ':'))
    p = D + '/screens/%d.json' % sid
    if not os.path.exists(p) or open(p).read() != js:
        open(p + '.part', 'w').write(js); os.replace(p + '.part', p); written += 1

# ---- core
rows = []
for i, s in enumerate(screens):
    route, pos = route_clean(s['route'])
    flags = (1 if s.get('excluded') else 0) | (2 if s.get('done') else 0) | (4 if s.get('mocked') else 0) \
        | (8 if s.get('assisted') else 0) | (16 if s['id'] in exported else 0) | (32 if s['id'] in screen_detail else 0)
    nl = len(labels[i]) if labels[i] else 0
    nu = sum(1 for r in labels[i] if r[0] < 0) if labels[i] else 0
    rows.append([
        s['id'], origin(s), BI[s['batch']], intern(repos, RI, s['repo'] or ''), route, s.get('title') or '',
        s['image'][:16], intern(topics, TI, s.get('topic') or ''), QUAL.get(s.get('quality'), 0), s.get('score'),
        flags, None if s.get('alpha') is None else round(s['alpha'], 3),
        None if s.get('observed') is None else round(s['observed'], 3), nl, nu, s.get('gaps') or 0,
        SRC.get(s.get('sourceId'), -1), colour(s['image']), pos,
    ])
json.dump(colours, open(colour_cache_file, 'w'))

stamp = hashlib.sha1(json.dumps([rows, labels, par], separators=(',', ':')).encode()).hexdigest()[:10]
core = {
    'stamp': stamp, 'built': time.strftime('%Y-%m-%d %H:%M'), 'snapshot': time.strftime('%Y-%m-%d'),
    'levels': LEVELS, 'book': book,
    'origins': ['Generated sites (v1)', 'Repository projects (v1)', 'GitHub captures', 'Public web apps'],
    'batches': [[b, (binfo.get(b) or {}).get('kind') or ''] for b in batches],
    'repos': repos, 'topics': topics,
    'sources': [[s['id'], s.get('company') or '', s.get('product') or '', s.get('url') or ''] for s in sources],
    'names': names, 'extra': EXTRA, 'screens': rows,
    'totals': {
        'regions': sum(level_counts.values()), 'levels': [level_counts[k] for k in range(4)],
        'proposals': len(props_raw), 'reports': sum(len(g[6]) for g in groups),
    },
    'entryRegions': {'%d' % e: n for e, n in entry_regions.items()},
    'entryScreens': {'%d' % e: len(v) for e, v in entry_screens.items()},
    'attrCounts': {'%d/%d' % k: dict(v) for k, v in attr_counts.items()},
}
def dump(name, obj):
    js = json.dumps(obj, separators=(',', ':'), ensure_ascii=False)
    open(D + '/' + name + '.part', 'w').write(js); os.replace(D + '/' + name + '.part', D + '/' + name)
    return len(js)
sizes = {
    'core.json': dump('core.json', core),
    'labels.json': dump('labels.json', {'stamp': stamp, 'labels': labels}),
    'trees.json': dump('trees.json', {'stamp': stamp, 'par': par, 'same': same, 'peers': peers, 'peerTypes': PEER,
                                       'rep': rep, 'nb': nb, 'map': mapxy, 'mst': mst}),
    'agreement.json': dump('agreement.json', agreement),
    'proposals.json': dump('proposals.json', {'groups': groups}),
}
dump('manifest.json', {'stamp': stamp, 'built': core['built'], 'files': sizes,
                       'screens': len(rows), 'details': len(screen_detail)})
print('stamp', stamp, 'details written', written, 'of', len(screen_detail))
print(json.dumps(sizes))
print('origins', collections.Counter(r[1] for r in rows))
print('levels', [level_counts[k] for k in range(4)], 'graphs', graph_count)
