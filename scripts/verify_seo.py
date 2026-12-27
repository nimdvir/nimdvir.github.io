"""Audit built SEO metadata, scholarly records, feeds, and internal URLs.
Run after npm run build. Uses only the Python standard library.
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1] / 'dist'
SITE = 'https://nimdvir.com'
INTERNAL_HOSTS = {'nimdvir.com', 'www.nimdvir.com', 'nimdvir.github.io'}
CORE_TOPICS = {
    'information-engagement', 'computational-linguistics', 'ux-research', 'decision-making',
    'content-strategy', 'nlp', 'ai-literacy', 'behavioral-design', 'consumer-behavior',
    'databases', 'hci',
}
CORE_ROUTES = ('/', '/media/', '/work-with-me/', '/speaking/', '/research/',
               '/teaching/', '/blog/', '/cv/', '/contact/')


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.meta = {}; self.links = []; self.anchors = []; self.ids = set(); self.schemas = []
        self.title = ''; self.h1 = 0; self.main = 0; self.base = False
        self._title = False; self._schema = None
        self.headings = []; self.tags = set(); self.heading = ""; self.in_h1 = False
        self.analytics = []; self.refresh = None
        self.html = path.read_text(encoding='utf-8')
        self.feed(self.html)
        self.close()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title': self._title = True
        self.tags.add(tag)
        if re.fullmatch('h[1-6]', tag): self.headings.append(int(tag[1]))
        if tag == 'h1': self.h1 += 1; self.in_h1 = True
        if tag == 'meta' and a.get('http-equiv', '').lower() == 'refresh': self.refresh = a.get('content', '')
        if tag == 'script' and urlsplit(a.get('src', '')).path == '/js/analytics.js': self.analytics.append(a)
        if tag == 'main': self.main += 1
        if tag == 'base' and a.get('target') == '_blank': self.base = True
        if a.get('id'): self.ids.add(a['id'])
        if tag == 'meta': self.meta.setdefault(a.get('name', a.get('property', '')), []).append(a.get('content', ''))
        if tag in ('a', 'link') and a.get('href'): self.links.append(a)
        if tag == 'a' and a.get('href'): self.anchors.append(a['href'])
        if tag == 'script' and a.get('type') == 'application/ld+json': self._schema = ''
    def handle_data(self, data):
        if self._title: self.title += data
        if self.in_h1: self.heading += data
        if self._schema is not None: self._schema += data
    def handle_endtag(self, tag):
        if tag == 'title': self._title = False
        if tag == 'h1': self.in_h1 = False
        if tag == 'script' and self._schema is not None:
            payload = json.loads(self._schema)
            if payload.get('@context') != 'https://schema.org' or not isinstance(payload.get('@graph'), list):
                raise ValueError('Expected a Schema.org @graph')
            self.schemas.extend(payload['@graph'])
            self._schema = None
    def one(self, key):
        values = self.meta.get(key, [])
        return values[0] if len(values) == 1 else None

if not ROOT.exists(): sys.exit('Build dist/ first.')
for artifact in ('robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', '404.html'):
    if not (ROOT / artifact).is_file() or not (ROOT / artifact).read_text(encoding='utf-8').strip():
        sys.exit(f'Missing or empty {artifact}')
docs = {}
for file in sorted(ROOT.rglob('*.html')):
    # Google ownership challenges must contain only the exact verification line.
    if re.fullmatch(r'google[0-9a-f]+\.html', file.name) and file.parent == ROOT:
        if file.read_text().strip() != f'google-site-verification: {file.name}':
            sys.exit('Invalid Google ownership file')
        continue
    try:
        docs[file.resolve()] = Document(file)
    except ValueError as error:
        sys.exit(f'{file}: invalid structured data: {error}')
errors = []; titles = {}; descriptions = {}; indexed = {}; publications = []
def require(ok, message):
    if not ok: errors.append(message)
def target(value):
    path = ROOT / unquote(urlsplit(value).path).lstrip('/')
    return path / 'index.html' if path.is_dir() else path

def check_google(doc, label):
    # Check actual output too, including any page that bypasses the main layout.
    require('googletagmanager.com/gtag/js' not in doc.html and not re.search(r"gtag\s*\(", doc.html),
            f'{label}: direct GA embed bypasses the production guard')
    require(len(doc.analytics) <= 1, f'{label}: duplicate GA loader')
    for tag in doc.analytics:
        code = tag.get('data-measurement-id', '')
        require(re.fullmatch(r'G-[A-Z0-9]{10}', code) and not placeholder.match(code[2:]),
                f'{label}: malformed or placeholder GA4 ID')
    values = doc.meta.get('google-site-verification', [])
    require(len(values) <= 1 and all(re.fullmatch(r'[\w-]{20,256}', v) and not placeholder.match(v) for v in values),
            f'{label}: invalid Search Console verification')
    if doc.one('generator') or label == 'business-analytics-certificate/index.html':
        home = docs[ROOT / 'index.html']
        require(doc.analytics == home.analytics and values == home.meta.get('google-site-verification', []),
                f'{label}: inconsistent Google configuration')
    else:
        require(not doc.analytics and not values, f'{label}: unexpected tracking on a utility or redirect')

placeholder = re.compile(r'^(([A-Z0-9])\2+$|0123456789|1234567890|ABCDEF1234|ABCDEFGHIJ|ABC123DEF4|ABC1234567|A1B2C3D4E5|TEST|FAKE|SAMPLE|EXAMPLE|DUMMY|REPLACE|PLACEHOLDER|YOUR[_-]?)', re.I)
redirects = 0
for file, doc in docs.items():
    label = str(file.relative_to(ROOT)); noindex = 'noindex' in (doc.one('robots') or '')
    canon = [link['href'] for link in doc.links if link.get('rel') == 'canonical']
    require(not doc.base, f'{label}: global new-tab default')
    check_google(doc, label)
    require(doc.title.strip() and (doc.one('description') or '').strip(), f'{label}: missing title or description')
    require(len(canon) == 1 and canon[0].startswith(SITE + '/'), f'{label}: canonical domain')
    if not canon: continue
    canonical = canon[0]
    if doc.refresh is not None:
        redirects += 1
        move = re.fullmatch(r'0;\s*url=(/[^"]*)', doc.refresh, re.I)
        require(doc.one('robots') == 'noindex, follow' and move, f'{label}: redirect metadata')
        if move:
            destination = urlsplit(urljoin(SITE, move[1]))
            final = docs.get(target(destination.path))
            require(destination.netloc == 'nimdvir.com' and canonical == SITE + destination.path and final
                    and final.refresh is None and 'noindex' not in (final.one('robots') or '')
                    and (not destination.fragment or unquote(destination.fragment) in final.ids),
                    f'{label}: invalid destination or redirect chain')
        continue
    if label == '404.html': require(noindex, '404 must not be indexed')
    expected_url = SITE + '/' + label.removesuffix('index.html')
    require(canonical == expected_url, f'{label}: expected {expected_url}')
    require(doc.main == doc.h1 == 1 and {'header', 'nav'} <= doc.tags, f'{label}: landmarks or h1')
    require(doc.headings[:1] == [1] and all(b <= a + 1 for a, b in zip(doc.headings, doc.headings[1:])),
            f'{label}: skipped heading level')
    require(50 <= len(doc.title) <= 60 and 140 <= len(doc.one('description') or '') <= 160,
            f'{label}: title or description out of range')
    require(doc.schemas and doc._schema is None, f'{label}: missing or incomplete JSON-LD')
    if label not in ('index.html', '404.html'):
        crumbs = next((node.get('itemListElement') for node in doc.schemas if node.get('@type') == 'BreadcrumbList'), [])
        require(crumbs and crumbs[-1]['item'] == canonical, f'{label}: missing or incorrect breadcrumb')
    for href in doc.anchors:
        u = urlsplit(urljoin(canonical, href))
        if u.hostname in INTERNAL_HOSTS:
            linked = docs.get(target(u.path))
            require(not linked or linked.refresh is None, f'{label}: link points to redirect {href}')
    for link in doc.links:
        url = urlsplit(link['href'])
        if url.hostname in INTERNAL_HOSTS and not url.path.startswith('/cce-2026'):
            t = target(link['href']).resolve()
            require(t.exists(), f'{label}: missing absolute internal URL {link["href"]}')
            if url.fragment and t in docs: require(unquote(url.fragment) in docs[t].ids, f'{label}: missing absolute anchor {link["href"]}')
    if label.startswith('tags/') and label != 'tags/index.html':
        html = doc.html
        count = re.search(r'(\d+) pages? across \d+\s+sections?', html)
        slug = file.parent.name
        # Count actual listed pages, excluding repeated thumbnail links, navigation and other topics.
        entries = {a['href'] for a in doc.links if re.fullmatch(r'/(articles|blog|projects|research|publications)/[^/#?]+/', a['href'])}
        require(count and int(count[1]) == len(entries), f'{label}: wrong topic count')
        archive_only = all(path.startswith('/articles/') or path == '/blog/sex-and-the-city-2-poster/' for path in entries)
        expected = slug not in CORE_TOPICS and (len(entries) < 3 or archive_only)
        require(expected == noindex, f'{label}: wrong tag index policy')
        require(not re.search(r'\b1 page are tagged', html), f'{label}: singular tag description')
        if noindex: require(doc.one('robots') == 'noindex, follow', f'{label}: tag links must stay followable')
        listing = next((item for item in doc.schemas if item.get('@type') == 'ItemList'), {})
        listed = listing.get('itemListElement', [])
        require(listing.get('numberOfItems') == len(entries) == len(listed)
                and {e.get('url') for e in listed} == {SITE + path for path in entries}
                and [e.get('position') for e in listed] == list(range(1, len(entries) + 1)),
                f'{label}: structured topic list differs from visible links')
    if label.startswith('dima-publishing/'):
        require(doc.one('robots') == 'noindex, follow', f'{label}: unlisted resource index')
    if label == 'media/index.html':
        require({'television', 'journalism', 'press-kit'} <= doc.ids, 'Media: missing video, journalism or press kit anchor')
        require(doc.html.count('<ul class="topic-track" aria-label="Browse by topic"') == 1, 'Media: expected one topic list')
    for key in ['description', 'og:type', 'og:site_name', 'twitter:card', 'og:title', 'og:description', 'og:url', 'og:image', 'twitter:title', 'twitter:description', 'twitter:url', 'twitter:image']:
        require(bool(doc.one(key)), f'{label}: missing/duplicate {key}')
    for key in ['og:url', 'twitter:url']: require(doc.one(key) == canonical, f'{label}: {key} differs from canonical')
    for key in ['og:title', 'twitter:title']: require(doc.one(key) == doc.title, f'{label}: {key} differs from title')
    for key in ('og:description', 'twitter:description'):
        require(doc.one(key) == doc.one('description'), f'{label}: {key} differs from description')
    image = doc.one('og:image') or ''
    require(image.startswith('https://') and image == doc.one('twitter:image')
            and (not image.startswith(SITE + '/') or target(image).is_file()), f'{label}: invalid social image')
    require('—' not in doc.title, f'{label}: em dash in title')
    require(doc.title not in titles, f'{label}: duplicate title')
    require(doc.one('description') not in descriptions, f'{label}: duplicate description')
    titles[doc.title] = label; descriptions[doc.one('description')] = label
    if noindex: continue
    indexed[canonical] = doc
    require(any(l.get('type') == 'application/rss+xml' and l['href'] == SITE + '/rss.xml' for l in doc.links), f'{label}: RSS discovery')
    types = {s.get('@type'): s for s in doc.schemas}
    require(types.get('Person', {}).get('@id') == SITE + '/#person', f'{label}: stable Person identity')
    require(types.get('Person', {}).get('image') == SITE + '/images/nim-dvir-cce.jpg', f'{label}: Person image is not a portrait')
    require(types.get('WebSite', {}).get('url') == SITE + '/', f'{label}: WebSite domain')
    person_id = SITE + '/#person'
    website = types.get('WebSite', {})
    require(website.get('@id') == SITE + '/#website' and
            all(website.get(key, {}).get('@id') == person_id for key in ('publisher', 'author')),
            f'{label}: WebSite identity')
    if label in ('index.html', 'cv/index.html'):
        require(types.get('ProfilePage', {}).get('mainEntity', {}).get('@id') == SITE + '/#person', f'{label}: ProfilePage mainEntity')
        require('Nimrod Dvir' in types.get('Person', {}).get('alternateName', []), f'{label}: full name')
    for kind, path, work_id in [('Book', 'using-data-to-drive-business-performance', 'https://dbook.dimapub.com/#book'),
                                ('SoftwareApplication', 'jeffreydb', SITE + '/#jeffreydb')]:
        if label in ('index.html', 'teaching/index.html', f'research/{path}/index.html'):
            work = types.get(kind, {})
            require(work.get('@id') == work_id and work.get('author', {}).get('@id') == SITE + '/#person', f'{label}: {kind} identity')
    if label == 'index.html':
        software = types.get('SoftwareApplication', {})
        require(software.get('creator', {}).get('@id') == person_id and software.get('url') == 'https://dimapub.com/jeffreydb',
                'Homepage: JeffreyDB creator or URL')
        require(types.get('Book', {}).get('url') == 'https://dbook.dimapub.com', 'Homepage: textbook URL')
        require(types.get('Book', {}).get('bookEdition') == '2nd Edition', 'Homepage: book edition')
        require(types.get('SoftwareApplication', {}).get('offers', {}).get('price') == '0', 'Homepage: JeffreyDB free offer')
    if label in ('research/index.html', 'research/sticky-words/index.html', 'research/information-engagement/index.html', 'research/less-is-more/index.html') or label.startswith('publications/'):
        papers = [s for s in doc.schemas if s.get('@type') == 'ScholarlyArticle']
        require(papers and all(p.get('sameAs') for p in papers), f'{label}: scholarly source links')
    parts = file.relative_to(ROOT).parts
    if len(parts) == 3 and parts[0] in ('projects', 'research', 'blog', 'publications'):
        crumbs = types.get('BreadcrumbList', {}).get('itemListElement', [])
        require(len(crumbs) == 3 and [c['position'] for c in crumbs] == [1,2,3], f'{label}: breadcrumb positions')
        require(bool(crumbs) and crumbs[-1]['item'] == canonical, f'{label}: breadcrumb URL')
    if parts[0] in ('articles', 'blog', 'publications') and len(parts) == 3:
        require('article' in doc.tags, f'{label}: missing article landmark')
    if parts[0] == 'articles':
        require(types.get('Article', {}).get('url') == canonical, f'{label}: article identity')
    if parts[0] == 'blog' and len(parts) == 3:
        article = types.get('BlogPosting', {})
        require(article.get('url') == canonical and article.get('headline') == doc.heading.strip(), f'{label}: blog article identity')
        require(article.get('datePublished') and article.get('author', {}).get('@id') == SITE + '/#person' and article['author'].get('url') == SITE + '/', f'{label}: article date/byline')
    if parts[0] == 'publications':
        publications.append(label)
        for key in ('citation_title', 'citation_publication_date', 'citation_abstract_html_url'):
            require(bool(doc.one(key)), f'{label}: missing {key}')
        article = types.get('ScholarlyArticle', {})
        require(article.get('mainEntityOfPage', {}).get('@id') == canonical + '#webpage',
                f'{label}: paper is not linked to its abstract page')
        if doc.one('citation_doi'):
            require(article.get('identifier', {}).get('value') == doc.one('citation_doi'),
                    f'{label}: inconsistent DOI')
        require(article.get('headline') == doc.one('citation_title'), f'{label}: citation title mismatch')
        require(article.get('abstract') and 'abstract-title' in doc.ids, f'{label}: visible original abstract')
        require([a['name'] for a in article.get('author', [])] == doc.meta.get('citation_author', []), f'{label}: citation authors mismatch')
        require(doc.one('citation_abstract_html_url') == canonical, f'{label}: abstract URL')
        pdf = doc.one('citation_pdf_url')
        if pdf:
            require(pdf.startswith(canonical), f'{label}: PDF is not colocated')
            f = target(pdf)
            require(f.exists() and f.read_bytes().startswith(b'%PDF') and f.stat().st_size < 5_000_000, f'{label}: missing/oversize/non-PDF full text')

ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
entries = ET.parse(ROOT/'sitemap.xml').findall('s:url', ns)
urls = [e.findtext('s:loc', namespaces=ns) for e in entries]
for entry, url in zip(entries, urls):
    try:
        stamp = datetime.fromisoformat(entry.findtext('s:lastmod', '', ns).replace('Z', '+00:00'))
        require(stamp.tzinfo and stamp <= datetime.now(timezone.utc), f'{url}: invalid lastmod')
    except ValueError:
        errors.append(f'{url}: missing or invalid lastmod (build from full Git history)')
chunks = [e.text for e in ET.parse(ROOT/'sitemap-index.xml').findall('s:sitemap/s:loc', ns)]
chunk_urls = [e.text for chunk in chunks for e in ET.parse(target(chunk)).findall('s:url/s:loc', ns)]
require(chunk_urls == urls, 'Sitemap index and alias must agree')
require(len(urls) == len(set(urls)), 'Duplicate sitemap URLs')
require(set(urls) == set(indexed), 'Sitemap must match indexable canonical pages exactly')
# Follow actual links from the homepage, excluding canonical and feed metadata.
reachable = set()
pending = [SITE + '/']
while pending:
    current = pending.pop()
    if current in reachable or current not in indexed: continue
    reachable.add(current)
    for href in indexed[current].anchors:
        url = urlsplit(urljoin(current, href))
        if url.hostname == 'nimdvir.com':
            pending.append(SITE + url.path)
for url in sorted(set(urls) - reachable):
    errors.append(f'No internal path from homepage to {url}')
for path in CORE_ROUTES:
    require(SITE + path in indexed, f'Core page missing or not indexable: {path}')
for slug in CORE_TOPICS:
    require(f'{SITE}/tags/{slug}/' in indexed, f'Core topic missing or not indexable: {slug}')
for path in ('costco', 'dexcom', 'golf-buddy', 'barrier-free-living', 'nasher-sculpture-center'):
    stub = target(f'/portfolio/projects/{path}/')
    move = re.search(r'<meta http-equiv="refresh" content="0;\s*url=([^"]+)"', stub.read_text() if stub.exists() else '')
    require(move and move[1].startswith('/projects/') and SITE + move[1] in indexed, f'Missing project redirect for {path}')
for path, destination in [('/news/', '/blog/'), ('/articles/', '/media/#journalism'), ('/journalism/', '/media/#journalism')]:
    stub = target(path)
    require(stub.exists() and f'url={destination}"' in stub.read_text(), f'Wrong archive redirect for {path}')
robots = (ROOT/'robots.txt').read_text(encoding='utf-8')
require('User-agent: *\nAllow: /\n' in robots and not re.search(r'^Disallow:', robots, re.M), 'robots.txt must allow every crawler')
require(f'\nSitemap: {SITE}/sitemap.xml\n' in robots, 'robots.txt sitemap line')
for bot in ('Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot',
            'DuckAssistBot', 'Meta-WebIndexer', 'Amzn-SearchBot', 'MistralAI-Index', 'ChatGPT-User',
            'Claude-User', 'Perplexity-User', 'Meta-ExternalFetcher', 'GPTBot', 'ClaudeBot',
            'Google-Extended', 'Applebot', 'Applebot-Extended', 'Amazonbot', 'CCBot'):
    require(f'User-agent: {bot}\nAllow: /\n' in robots, f'robots.txt allows {bot}')
for guide in ('llms.txt', 'llms-full.txt'):
    text = (ROOT/guide).read_text(encoding='utf-8') if (ROOT/guide).exists() else ''
    require(text.startswith('# Nimrod (Nim) Dvir, PhD\n\n> '), f'{guide} heading')
    for word in ('0000-0001-5462-3180', 'vzFELz4AAAAJ', 'ndvir@albany.edu', '/media/',
                 '/speaking/', '/work-with-me/', '/cv/', '/teaching/', '/research/', 'JeffreyDB'):
        require(word in text, f'{guide}: missing {word}')
    if guide == 'llms.txt':
        lines = [line for line in text.splitlines() if line.strip()]
        require(len(lines) > 3 and lines[2].startswith('## '), 'llms.txt: missing sections')
        for line in lines[2:]:
            if line.startswith('## '): continue
            match = re.fullmatch(r'- \[[^\]]+\]\((https://nimdvir\.com/[^)\s]*)\): .+[.!?]', line)
            require(match and match[1] in indexed, f'Invalid llms.txt entry: {line}')
    if guide == 'llms-full.txt':
        require(f'{SITE}/articles/' not in text, 'Full guide should omit entertainment archive')
        for label in publications:
            paper = docs[ROOT / label]
            if paper.one('citation_doi'):
                require('DOI: https://doi.org/' + paper.one('citation_doi') in text, f'{label}: missing DOI in guide')
            if paper.one('citation_pdf_url'):
                require('Full text: ' + paper.one('citation_pdf_url') in text, f'{label}: missing PDF in guide')
        chart = re.compile(r'<span class="bar-label">([^<]+)</span>.*?<span class="bar-value">([^<]+)</span>')
        for source in (ROOT.parent / 'src/content/research').glob('*.md'):
            for label, value in chart.findall(source.read_text(encoding='utf-8')):
                require(f'{label} {value}' in text, f'{source.name}: unreadable chart label in guide: {label}')
    for url in re.findall(r'\]\((https://nimdvir\.com/[^)\s]+)\)', text):
        parts = urlsplit(url)
        if parts.path.startswith('/cce-2026/'): continue
        file = target(url).resolve()
        require(file.exists(), f'{guide}: broken URL {url}')
        if parts.fragment and file in docs:
            require(unquote(parts.fragment) in docs[file].ids, f'{guide}: broken anchor {url}')
feed = ET.parse(ROOT/'rss.xml').getroot(); items = feed.findall('channel/item')
guids = [item.findtext('guid') for item in items]
require(len(guids) == len(set(guids)), 'RSS duplicate GUIDs')
dates = []
for item in items:
    link = item.findtext('link'); doc = docs.get(target(link).resolve()); fragment = urlsplit(link).fragment
    require(link.startswith(SITE + '/') and doc is not None, f'RSS URL {link}')
    require(not fragment or fragment in doc.ids, f'RSS anchor {link}')
    date = parsedate_to_datetime(item.findtext('pubDate')); dates.append(date)
    require(date.date() <= datetime.now(ZoneInfo('America/New_York')).date(), 'Future item in RSS')
require(dates == sorted(dates, reverse=True), 'RSS must be newest first')
posts = [item.findtext('link') for item in items]
archive = [l['href'] for l in indexed[SITE + '/blog/'].links]
homepage = [l['href'] for l in indexed[SITE + '/'].links]
for index, post in enumerate(posts):
    path = urlsplit(post).path
    require(path in archive, f'RSS post missing from blog archive: {path}')
    if index < 3: require(path in homepage, f'Recent RSS post missing from home: {path}')
require(set(posts) == {url for url in indexed if url.startswith(SITE + '/blog/') and url != SITE + '/blog/'}, 'RSS and published posts differ')
if errors:
    print('\n'.join(errors)); sys.exit(1)
print(f'PASS: {len(docs) - redirects} pages, {redirects} redirects, {len(indexed)} indexable pages, unique titles/descriptions, structured data, {len(publications)} scholarly pages, {len(items)} RSS items, sitemap, robots, and absolute internal links.')
