"""Local preview server that never lets the browser cache files,
so every refresh shows the latest version.  Run:  python3 dev-server.py"""
import http.server, functools, os, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5180
ROOT = os.path.dirname(os.path.abspath(__file__))

class NoCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary',
                      '.gltf': 'model/gltf+json', '.hdr': 'application/octet-stream', '.wasm': 'application/wasm'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        super().end_headers()
    def log_message(self, *a):
        pass

handler = functools.partial(NoCache, directory=ROOT)
with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), handler) as s:
    print(f'Trii Homes preview: http://localhost:{PORT}')
    s.serve_forever()
