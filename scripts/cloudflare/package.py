"""Build separate static and review packages from the verified Pages build."""
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / 'dist'
OUT = ROOT / '.wrangler/trial'
WORKSHOP = '45bce31784ee221b19b130e99101b656ad784f25'
REFRESH = re.compile(rb'<meta http-equiv="refresh" content="0; *url=([^"]+)"', re.I)
GA = re.compile(rb'<script async src="https://www\.googletagmanager\.com/gtag/js\?id=G-[A-Z0-9]+"></script>\s*<script>\s*window\.dataLayer\b[^<]*?</script>')
TRACKER = re.compile(rb'googletagmanager\.com|google-analytics\.com|gtag\s*\(|static\.cloudflareinsights\.com|data-cf-beacon', re.I)
SECRET = re.compile(rb'-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:ghp_|github_pat_|sk_live_)[a-zA-Z0-9_]{24,}|AKIA[A-Z0-9]{16}|CLOUDFLARE_API_TOKEN\s*=\s*[A-Za-z0-9_-]{20,}')
FINGERPRINT = re.compile(r'^_astro/[^/]+\.[a-zA-Z0-9_-]{8}\.(?:js|css)$')
BASE_HEADERS = """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()
"""


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def inventory(folder):
    return {p.relative_to(folder).as_posix(): digest(p.read_bytes())
            for p in sorted(folder.rglob('*')) if p.is_file()}


def fingerprint(files):
    return digest(json.dumps(files, sort_keys=True, separators=(',', ':')).encode())


def workshop():
    # Fetch only a pinned public revision. Never execute workshop code or install its tools.
    repo = OUT.parent / 'cce-source'
    if not repo.exists():
        subprocess.run(['git', 'clone', '--no-checkout', '--quiet', '--depth=1',
                        'https://github.com/nimdvir/cce-2026.git', str(repo)], check=True, timeout=100)
    def git(*args):
        return subprocess.check_output(['git', '-C', str(repo), *args], timeout=90)
    check(git('remote', 'get-url', 'origin').strip() == b'https://github.com/nimdvir/cce-2026.git',
          'Unexpected workshop origin')
    if git('rev-parse', 'HEAD').decode().strip() != WORKSHOP:
        git('fetch', '--quiet', '--depth=1', 'origin', WORKSHOP)
    for line in git('ls-tree', '-r', WORKSHOP + ':docs').decode().splitlines():
        meta, key = line.split('\t')
        if key in ['.nojekyll', 'build.py', 'template.html', 'assets/images/README.md'] or key.startswith('content/'):
            continue
        check(meta.startswith('100') and (key.startswith(('assets/', 'examples/')) or
              ('/' not in key and key.endswith('.html'))), 'Unexpected workshop asset')
        yield 'cce-2026/' + key, git('cat-file', 'blob', meta.split()[-1])


def portfolio_anchors(pages):
    # A browser carries the old hash across a 301. The server never receives it.
    stub = (DIST / 'portfolio/index.html').read_text()
    anchors = dict(re.findall(r"'(#h\.[a-z0-9]+)': '(/[a-z/-]+(?:#[a-z-]+)?)'", stub))
    check(len(anchors) == 4, 'Review legacy portfolio fragments')
    for dest in anchors.values():
        check(dest.partition('#')[0][1:] + 'index.html' in pages, 'Missing hash target')
    handler = ('<script>{const to=' + json.dumps(anchors) +
               '[location.hash];if(to){const next=new URL(to,location.origin);'
               'next.search=location.search;location.replace(next.href)}}</script>')
    key = 'research/index.html'
    pages[key] = pages[key].replace(b'</head>', handler.encode() + b'</head>', 1)


def build(out):
    candidate, preview = out / 'candidate', out / 'preview'
    sources, redirects, changed, excluded = {}, {}, [], []
    for path in sorted(DIST.rglob('*')):
        check(not path.is_symlink(), 'Unexpected link in dist')
        if not path.is_file():
            continue
        key = path.relative_to(DIST).as_posix()
        # A separate Pages project owns /dima-publishing/. The local legacy lab is not served there.
        if key.startswith(('share/', 'design/', 'dima-publishing/')) or key in {'.nojekyll', 'CNAME'}:
            excluded.append(key)
            continue
        data = path.read_bytes()
        match = key.endswith('.html') and REFRESH.search(data)
        if match:
            check(key.endswith('/index.html') and len(data) < 2048, 'Review redirect ' + key)
            redirects['/' + key[:-11]] = match[1].decode()
        else:
            check(b'http-equiv="refresh"' not in data.lower(), 'Unknown redirect ' + key)
            sources[key] = data
    check('cce-2026/index.html' not in sources, 'Workshop already in build')
    portfolio_anchors(sources)
    sources.update(workshop())
    check(len(sources) <= 20000, 'Free plan file limit exceeded')
    sitemap = {urlsplit(item.text).path for path in DIST.glob('sitemap-*.xml')
               for item in ElementTree.parse(path).iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
    rules = []
    for src, dest in sorted(redirects.items()):
        target = urlsplit(dest)
        check(dest.startswith('/') and not target.netloc and not target.query, 'Non-local redirect ' + src)
        page = target.path.lstrip('/') + 'index.html'
        check(page in sources and target.path.endswith('/'), 'Missing target ' + dest)
        if target.fragment:
            check(('id="' + target.fragment + '"').encode() in sources[page], 'Missing fragment ' + dest)
        for suffix in ('', '/', '/index.html'):
            route = src + suffix
            check(route not in sitemap and route.lstrip('/') not in sources, 'Route collision ' + src)
            rules.append(f'{route} {dest} 301')
    check(redirects.get('/projects') == '/research/#projects' and redirects.get('/news') == '/blog/', 'Missing core redirects')
    headers = ''
    check(not any((DIST / path).exists() for path in ('_headers', '_redirects')), 'Unexpected Pages controls')
    for key, data in sorted(sources.items()):
        check(all(part and not part.startswith('.') for part in key.split('/')), 'Hidden asset')
        check(Path(key).suffix.lower() in {'.html', '.jpg', '.webp', '.svg', '.png', '.gif', '.js',
              '.css', '.txt', '.xml', '.pdf', '.md', '.diff', '.example'}, 'Review file type ' + key)
        check(len(data) <= 25 * 1024 * 1024 and not SECRET.search(data), 'Flagged asset ' + key)
        if FINGERPRINT.fullmatch(key):
            headers += f'/{key}\n  Cache-Control: public, max-age=31536000, immutable\n'
        masked, count = GA.subn(b'', data) if key.endswith('.html') else (data, 0)
        check(not TRACKER.search(masked), 'Unreviewed analytics ' + key)
        if count:
            changed.append(key)
        for folder, content in [(candidate, data), (preview, masked)]:
            dest = folder / key
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(content)
    check({'index.html', 'business-analytics-certificate/index.html'} <= set(changed), 'Expected GA4 in normal pages')
    for key in ('robots.txt', 'llms.txt', 'llms-full.txt'):
        headers += f'/{key}\n  Content-Type: text/plain; charset=utf-8\n'
    for folder in [candidate, preview]:
        flag = '  X-Robots-Tag: noindex, nofollow\n' if folder == preview else ''
        (folder / '_headers').write_text(BASE_HEADERS + flag + headers)
        (folder / '_redirects').write_text('\n'.join(rules) + '\n')
    a, b = inventory(candidate), inventory(preview)
    check(a.keys() == b.keys() and {k for k in a if a[k] != b[k]} == set(changed) | {'_headers'}, 'Unexpected preview delta')
    manifest = dict(redirects=redirects, excluded=excluded, analytics_removed=changed, workshop=WORKSHOP,
                    candidate=fingerprint(a), preview=fingerprint(b), files=b, pages=fingerprint(inventory(DIST)))
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'{len(sources)} assets, {len(redirects)} redirects, {len(rules)} rules, {len(changed)} GA4 removals')
    print('Candidate SHA256', manifest['candidate'])
    print('Preview SHA256', manifest['preview'])


if __name__ == '__main__':
    OUT.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=OUT.parent) as tmp:
        staging = Path(tmp) / 'trial'
        build(staging)
        if OUT.exists():
            check((OUT / 'manifest.json').is_file() and not OUT.is_symlink(), 'Unrecognized staging directory')
            OUT.rename(Path(tmp) / 'previous')
        staging.rename(OUT)
