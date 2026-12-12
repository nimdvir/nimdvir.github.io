"""GET-based acceptance checks. Check the password-free static preview without following redirects."""
import json
import os
import secrets
import socket
import subprocess
import sys
import time
from contextlib import contextmanager
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, urljoin, unquote
from urllib.request import Request, build_opener, HTTPRedirectHandler
from html.parser import HTMLParser

from package import OUT, DIST, ROOT, TRACKER, FINGERPRINT, check, digest, inventory, fingerprint

REMOTE = 'https://nimdvir-com-preview.ndvir.workers.dev'
QUERY = '?ref=trial%20link&x=1'
AGENT = 'NimDvir-Preview-Verification/1.0'


class FirstHop(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for name in ('href', 'src', 'poster'):
            if attrs.get(name):
                self.values.append(attrs[name])


def audit():
    config = json.loads((ROOT / 'wrangler.preview.jsonc').read_text())
    check(config['name'] == 'nimdvir-com-preview' and 'main' not in config
          and config['workers_dev'] is True and config['preview_urls'] is False
          and not any(k in config for k in ('route', 'routes', 'env', 'triggers', 'account_id'))
          and 'run_worker_first' not in config['assets'] and 'binding' not in config['assets']
          and config['assets']['directory'] == './.wrangler/trial/preview', 'Unsafe preview configuration')
    m = json.loads((OUT / 'manifest.json').read_text())
    for stage in ['candidate', 'preview']:
        check(fingerprint(inventory(OUT / stage)) == m[stage], stage + ' differs from manifest')
    check(fingerprint(inventory(DIST)) == m['pages'], 'Pages build changed')
    check('noindex' not in (OUT / 'candidate/_headers').read_text(), 'Preview policy leaked')
    root = OUT / 'preview'
    check(not any(key.startswith(('design/', 'share/', 'dima-publishing/')) for key in m['files']),
          'Unlisted or shadowed file in preview')
    links = 0
    for p in root.rglob('*.html'):
        key = p.relative_to(root).as_posix()
        doc = Links()
        doc.feed(p.read_text())
        for href in doc.values:
            path = urlsplit(urljoin('/' + key, href))
            if path.scheme or path.netloc or not path.path.startswith('/'):
                continue
            target = unquote(path.path[1:])
            if not target or target.endswith('/'):
                target += 'index.html'
            check(target in m['files'] or target + '/index.html' in m['files'] or
                  '/' + target.removesuffix('index.html').rstrip('/') in m['redirects'],
                  f'Missing asset {target} on {key}')
            links += 1
    print('PASS package digests, normal headers and', links, 'internal references')
    return m


@contextmanager
def runtime():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    origin = f'http://127.0.0.1:{port}'
    with (OUT / 'runtime.log').open('w') as log:
        proc = subprocess.Popen([
            'node', 'node_modules/wrangler/bin/wrangler.js', 'dev', '-c', 'wrangler.preview.jsonc',
            '--local', '--ip', '127.0.0.1', '--port', str(port), '--inspector-port', '0',
            '--show-interactive-dev-session=false',
        ], cwd=ROOT, stdout=log, stderr=log, env={**os.environ, 'WRANGLER_SEND_METRICS': 'false'})
        try:
            for _ in range(120):
                check(proc.poll() is None, 'Wrangler stopped. See .wrangler/trial/runtime.log')
                try:
                    with socket.create_connection(('127.0.0.1', port), timeout=.2):
                        break
                except OSError:
                    time.sleep(.2)
            else:
                raise TimeoutError('Wrangler did not bind in time')
            yield origin
        finally:
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=8)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()
def verify(origin, m):
    root = OUT / 'preview'
    opener = build_opener(FirstHop())
    total = 0

    def get(path, code=200):
        nonlocal total
        check(path.startswith('/') and not path.startswith('//'), 'Unexpected path')
        headers = {'User-Agent': AGENT, 'Accept-Encoding': 'identity'}
        req = Request(origin + path, headers=headers)
        for attempt in range(3):
            try:
                response = opener.open(req, timeout=12)
            except HTTPError as exc:
                response = exc
            except (URLError, TimeoutError):
                if attempt == 2:
                    raise
                continue
            if response.status < 500 or attempt == 2:
                break
            response.close()
            time.sleep(.5)
        with response:
            status, h, body = response.status, response.headers, response.read()
        check(status == code, f'{path}: got {status}, expected {code}')
        check(h.get('WWW-Authenticate') is None, f'Unexpected password prompt on {path}')
        # Static _redirects and HTML normalization run before Cloudflare applies _headers.
        if code in (301, 307):
            total += 1
            return body, h
        for key, value in {'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff',
                           'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN',
                           'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'}.items():
            check(h.get_all(key) == [value], f'{path}: unexpected {key}')
        hashed = FINGERPRINT.fullmatch(path[1:]) and code == 200
        policy = 'public, max-age=31536000, immutable' if hashed else 'public, max-age=0, must-revalidate'
        check(h.get_all('Cache-Control') == [policy], f'{path}: incorrect cache policy')
        total += 1
        return body, h

    def asset(path, key=None, mime='text/html'):
        key = key or path[1:] + ('index.html' if path.endswith('/') else '')
        body, h = get(path)
        check(digest(body) == m['files'][key], 'Unexpected bytes ' + path)
        check(len(h.get_all('Content-Type', [])) == 1, 'Missing or duplicate MIME type ' + path)
        check(h.get_content_type() in mime.split('|'), f"{path}: {h.get_content_type()}")
        if mime.startswith('text/') or mime.startswith('application/xml'):
            check(h.get_content_charset('utf-8') == 'utf-8', 'Encoding ' + path)
            body.decode('utf-8')
        if mime == 'text/html':
            check(not TRACKER.search(body), 'Analytics on ' + path)
            if not path.startswith('/cce-2026/'):
                check(b'rel="canonical" href="https://nimdvir.com/' in body, 'Canonical ' + path)
                if not path.startswith('/business-analytics-certificate/'):
                    check(b'application/ld+json' in body, 'Structured data ' + path)

    def redirect(path, code, target):
        _, h = get(path, code)
        check(urljoin(origin + path, h.get('Location', '')) == origin + target,
              'Incorrect first hop ' + path + ' -> ' + str(h.get('Location')))

    fingerprinted = next('/' + key for key in m['files'] if FINGERPRINT.fullmatch(key) and key.endswith('.css'))
    pages = ['/', '/cv/', '/research/', '/media/', '/blog/', '/teaching/', '/articles/jim-carrey/',
             '/journalism/', '/work-with-me/', '/speaking/', '/contact/', '/articles/jennifer-lopez/',
             '/projects/costco-mobile-app/', '/business-analytics-certificate/', '/tags/review/', '/tags/content-strategy/',
             '/publications/when-less-is-more/', '/publications/words-that-stick/', '/articles/spike-lee/',
             '/tags/hci/', '/cce-2026/', '/cce-2026/examples/syllabus/']
    for path in pages:
        asset(path)
    redirect('/cv', 307, '/cv/')
    redirect('/cce-2026/lecture.html', 307, '/cce-2026/lecture')
    asset('/cce-2026/lecture', 'cce-2026/lecture.html')
    for path, mime in [('/cce-2026/assets/site.css', 'text/css'),
                        ('/cce-2026/assets/cce-2026-slides.pdf', 'application/pdf'),
                        ('/publications/ways-of-words/paper.pdf', 'application/pdf'),
                        ('/images/nim-dvir-cce.jpg', 'image/jpeg'), ('/js/site.js', 'text/javascript|application/javascript'),
                        ('/styles/site.css', 'text/css'), (fingerprinted, 'text/css')]:
        asset(path, mime=mime)
    for name in ['robots.txt', 'llms.txt', 'llms-full.txt', 'rss.xml', 'sitemap.xml', 'sitemap-index.xml', 'sitemap-0.xml']:
        asset('/' + name, mime='text/plain' if name.endswith('.txt') else 'application/xml|text/xml|application/rss+xml')
    for path in ['/missing-' + secrets.token_hex(10), '/design/', '/dima-publishing/']:
        missing = get(path, 404)[0]
        check(missing == (root / '404.html').read_bytes() and b'Dima looked everywhere' in missing, 'Wrong 404')
    print('PASS pages, assets, canonical URLs, discovery files, workshop, cache, headers, GA4 isolation and 404')
    destinations = set()
    for src, dest in m['redirects'].items():
        path, sep, fragment = dest.partition('#')
        for suffix in ('', '/', '/index.html'):
            query = '' if suffix == '/index.html' else QUERY
            redirect(src + suffix + query, 301, path + query + sep + fragment)
        if path not in destinations:
            asset(path)
            check(get(path + QUERY)[0] == (root / path[1:] / 'index.html').read_bytes(), 'Query destination ' + path)
            destinations.add(path)
    print(f'PASS {len(m["redirects"])} mappings, {3*len(m["redirects"])} first hops, {len(destinations)} destinations with and without queries')
    print(f'PASS {total} GETs on {origin}')


if __name__ == '__main__':
    manifest = audit()
    if sys.argv[1:] == ['--remote']:
        verify(REMOTE, manifest)
    elif not sys.argv[1:]:
        with runtime() as session:
            verify(session, manifest)
    else:
        sys.exit('Use no argument for local checks, or --remote for the fixed review host')
