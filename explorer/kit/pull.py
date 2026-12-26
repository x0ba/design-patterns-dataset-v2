# Copy an Atlas Lab dashboard's dataset for the explorer, read-only.
#
# Only the dashboard's GET views are used (/state, /book, /labels, /patterns,
# /agreement, /proposals, /screen, /graph and the screenshots); nothing is
# pressed, queued or changed on the dashboard.
#
#   python3 -I pull.py             first copy; skips files already here
#   python3 -I pull.py --refresh   fetch every view and screen again; only
#                                  screenshots not yet here are downloaded
#
# Where from: ATLAS_URL (default http://127.0.0.1:4317, the dashboard this
# repo runs). The address used last is remembered in the work folder, so a
# refresh needs no settings. Unlocking: an existing session cookie in the
# work folder is used first; otherwise ATLAS_PASSCODE, or for the local
# dashboard the passcode file in ../../data/.atlas-passcode.
#
# Work folder (raw JSON and the session cookie, never committed):
# ATLAS_EXPLORER_WORK, default ~/.local/share/atlas-explorer.
# Output: the folder "Design Patterns Dataset data" beside the explorer
# document (it may be a link to somewhere outside the repo).
import gzip, ipaddress, json, os, sys, time, http.cookiejar, urllib.request, urllib.error, urllib.parse
import concurrent.futures as cf

HERE = os.path.dirname(os.path.abspath(__file__))
EXPLORER = os.path.dirname(HERE)
REPO = os.path.dirname(EXPLORER)
WORK = os.path.expanduser(os.environ.get('ATLAS_EXPLORER_WORK', '~/.local/share/atlas-explorer'))
OUT = os.path.join(EXPLORER, 'Design Patterns Dataset data')
REFRESH = '--refresh' in sys.argv

os.makedirs(WORK + '/raw/screen', exist_ok=True)
os.makedirs(WORK + '/raw/graph', exist_ok=True)
os.chmod(WORK, 0o700)
for d in ('img/m', 'img/l'):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)

url_file = os.path.join(WORK, 'url.txt')
B = os.environ.get('ATLAS_URL') or (open(url_file).read().strip() if os.path.exists(url_file) else 'http://127.0.0.1:4317')
B = B.rstrip('/')
open(url_file, 'w').write(B)

jar_file = os.path.join(WORK, 'jar.txt')
jar = http.cookiejar.MozillaCookieJar(jar_file)
if os.path.exists(jar_file):
    jar.load(ignore_discard=True, ignore_expires=True)
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def is_loopback(host):
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return host in ('localhost', 'localhost.')


# Compressing thousands of responses costs more than it saves on loopback.
REMOTE = not is_loopback(urllib.parse.urlparse(B).hostname)


def unlock():
    code = os.environ.get('ATLAS_PASSCODE')
    local = urllib.parse.urlparse(B).hostname in ('127.0.0.1', 'localhost')
    if not code and local:
        f = os.path.join(REPO, 'data', '.atlas-passcode')
        if os.path.exists(f):
            code = open(f).read().strip()
    if not code:
        return False
    req = urllib.request.Request(B + '/', data=urllib.parse.urlencode({'passcode': code}).encode(),
                                 headers={'Content-Type': 'application/x-www-form-urlencoded', 'Origin': B})
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar), NoRedirect)
    try:
        opener.open(req, timeout=30)
    except urllib.error.HTTPError as e:
        if e.code != 303:
            return False
    jar.save(ignore_discard=True, ignore_expires=True)
    os.chmod(jar_file, 0o600)
    return True


def read_json_bytes(response):
    encoding = response.headers.get('Content-Encoding', 'identity').strip().lower()
    if encoding == 'identity':
        return response.read()
    if encoding != 'gzip':
        raise ValueError('unsupported Content-Encoding: ' + encoding)
    data = gzip.decompress(response.read())
    if not data:
        raise ValueError('empty gzip response')
    return data


def get(path, dest, again=False, alt=None):
    for p in (dest, alt):
        if not again and p and os.path.exists(p) and os.path.getsize(p) > 0:
            return 'skip'
    is_json = dest.endswith('.json')
    headers = {'Accept-Encoding': 'gzip'} if is_json and REMOTE else {}
    err = None
    for a in range(4):
        try:
            req = urllib.request.Request(B + path, headers=headers)
            with op.open(req, timeout=120) as r:
                data = read_json_bytes(r) if is_json else r.read()
            tmp = dest + '.part'
            open(tmp, 'wb').write(data)
            os.replace(tmp, dest)
            return 'ok'
        except urllib.error.HTTPError as e:
            if e.code == 401:
                return 'locked'
            err = e
        except Exception as e:
            err = e
        time.sleep(2 + a * 3)
    return 'fail %s %s' % (path, err)


VIEWS = [('state.json', '/state'), ('book.json', '/book'), ('labels.json', '/labels'),
         ('patterns.json', '/patterns'), ('agreement.json', '/agreement'), ('proposals.json', '/proposals')]
first = get(VIEWS[0][1], os.path.join(WORK, VIEWS[0][0]), again=True)
if first == 'locked':
    if not unlock() or get(VIEWS[0][1], os.path.join(WORK, VIEWS[0][0]), again=True) != 'ok':
        print('LOCKED: %s needs unlocking. Set ATLAS_PASSCODE and run again.' % B)
        sys.exit(2)
elif first.startswith('fail'):
    print(first)
    sys.exit(1)
for name, path in VIEWS[1:]:
    r = get(path, os.path.join(WORK, name), again=True)
    if r != 'ok':
        print(r)
        sys.exit(1)

s = json.load(open(os.path.join(WORK, 'state.json')))
ids = [x['id'] for x in s['screens']]
imgs = sorted(set(x['image'] for x in s['screens']))
jobs = []
for i in ids:
    jobs.append(('/screen?id=%d' % i, WORK + '/raw/screen/%d.json' % i, REFRESH, None))
    jobs.append(('/graph?id=%d' % i, WORK + '/raw/graph/%d.json' % i, REFRESH, None))
for h in imgs:
    for size, q in (('m', '?w=480'), ('l', '')):
        jobs.append(('/screens/%s.jpg%s' % (h, q), os.path.join(OUT, 'img', size, h + '.jpg'), False,
                     os.path.join(OUT, 'img', size, h[:16] + '.jpg')))
done = fails = 0
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(lambda j: get(*j), jobs):
        done += 1
        if r == 'locked':
            print('LOCKED: the session ended mid-copy. Set ATLAS_PASSCODE and run again.')
            os._exit(2)
        if r.startswith('fail'):
            fails += 1
            print(r, flush=True)
        if done % 500 == 0:
            print('%d/%d fails=%d' % (done, len(jobs), fails), flush=True)
print('DONE %d jobs, %d fails, %d screens, %d pictures from %s' % (len(jobs), fails, len(ids), len(imgs), B), flush=True)
