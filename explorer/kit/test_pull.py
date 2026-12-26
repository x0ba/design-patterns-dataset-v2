"""Run with python3 -I explorer/kit/test_pull.py. All requests stay on loopback."""
import gzip
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class PullTest(unittest.TestCase):
    def test_refresh(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            work = root / 'work'
            work.mkdir()
            script = root / 'explorer/kit/pull.py'
            script.parent.mkdir(parents=True)
            shutil.copyfile(Path(__file__).with_name('pull.py'), script)
            state = b'{"screens":[{"id":1,"image":"abc"}]}\n'
            saved = work / 'state.json'
            saved.write_bytes(b'previous')
            requests = []
            copies = []

            class Dashboard(BaseHTTPRequestHandler):
                def log_message(self, *args):
                    pass

                def do_GET(self):
                    path = urlsplit(self.path).path
                    requests.append((path, self.headers['Accept-Encoding']))
                    self.send_response(200)
                    if path == '/state':
                        copies.append(saved.read_bytes())
                        body = gzip.compress(state)
                        if len(copies) == 1:
                            body = body[:-1]  # Complete HTTP body, truncated gzip trailer.
                        self.send_header('Content-Encoding', 'GZip')
                    elif path.startswith('/screens/'):
                        body = b'jpeg'
                    else:
                        body = b'{}\n'  # A small view or legacy server may ignore gzip.
                    self.send_header('Content-Length', str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)

            with HTTPServer(('127.0.0.1', 0), Dashboard) as server:
                # A local HTTP proxy exercises the remote hostname without DNS.
                env = dict(PATH=os.environ['PATH'], ATLAS_URL='http://dashboard.invalid',
                           ATLAS_EXPLORER_WORK=str(work),
                           http_proxy='http://127.0.0.1:%d' % server.server_port)
                thread = threading.Thread(target=server.serve_forever)
                thread.start()
                try:
                    subprocess.run([sys.executable, '-I', script, '--refresh'], env=env,
                                   capture_output=True, check=True, timeout=15)
                finally:
                    server.shutdown()
                    thread.join()

            self.assertEqual(copies, [b'previous', b'previous'])
            self.assertEqual(saved.read_bytes(), state)
            for name in ('book', 'labels', 'patterns', 'agreement', 'proposals',
                         'raw/screen/1', 'raw/graph/1'):
                self.assertEqual((work / (name + '.json')).read_bytes(), b'{}\n')
            for path, encoding in requests:
                self.assertEqual(encoding, 'identity' if path.startswith('/screens/') else 'gzip')
            images = list(root.rglob('*.jpg'))
            self.assertEqual([f.read_bytes() for f in images], [b'jpeg', b'jpeg'])


if __name__ == '__main__':
    unittest.main()
