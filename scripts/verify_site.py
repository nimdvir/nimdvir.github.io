"""Check a built static site using only Python's standard library.
Run npm run build, then python scripts/verify_site.py.
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import re
import sys

ROOT = Path(__file__).resolve().parents[1] / 'dist'
class Document(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.ids=set(); self.references=[]; self.image_errors=[]; self.h1=0; self.main=0
        self.in_main = False; self.visual = False
        self.feed(path.read_text(encoding='utf-8'))
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if 'id' in attrs:self.ids.add(attrs['id'])
        if 'name' in attrs:self.ids.add(attrs['name'])
        if tag=='h1':self.h1+=1
        if tag=='main':
            self.main+=1
            self.in_main=True
        if self.in_main and ((tag=='img' and attrs.get('src')) or (tag=='video' and attrs.get('poster'))):
            self.visual=True
        if tag=='img' and 'alt' not in attrs:self.image_errors.append(attrs.get('src','unknown image'))
        for key in ('href','src'):
            if attrs.get(key):self.references.append(attrs[key])
    def handle_endtag(self, tag):
        if tag=='main':self.in_main=False
if not ROOT.exists():sys.exit('Build dist/ first with npm run build.')
files=sorted(ROOT.rglob('*.html'))
parsed={p.resolve():Document(p) for p in files}
errors=[]
for file,doc in parsed.items():
    label=str(file.relative_to(ROOT))
    if ('primary-nav' in doc.ids or label=='business-analytics-certificate/index.html') and not doc.visual:
        errors.append(f'{label}: main content needs an image or video poster')
    for image in doc.image_errors:errors.append(f'{label}: missing alt text: {image}')
    for value in doc.references:
        url=urlsplit(value)
        if url.scheme or url.netloc:continue
        if not url.path:target=file
        elif url.path.startswith('/'):target=ROOT/unquote(url.path).lstrip('/')
        else:target=file.parent/unquote(url.path)
        target=target.resolve()
        if target.is_dir():target=target/'index.html'
        if not target.exists():errors.append(f'{label}: missing local target: {value}');continue
        if url.fragment and target in parsed and unquote(url.fragment) not in parsed[target].ids:errors.append(f'{label}: missing anchor: {value}')
    if doc.main and doc.main!=1:errors.append(f'{label}: expected one main landmark; got {doc.main}')
projects=ROOT/'projects'
project_pages=[p for p in projects.glob('*/index.html')]
if len(project_pages)!=13:errors.append(f'Expected the 12 legacy projects and the interactive reader, found {len(project_pages)}')
if list(ROOT.glob('files/*CV*.pdf')):errors.append('The CV is published as a web page only; remove the PDF from public/files/')
for p in ROOT.glob('sitemap*.xml'):
    if 'https://nimdvir.com/design/<' in p.read_text(encoding='utf-8'):errors.append(f'{p.name}: design reference must not be in sitemap')
design=(ROOT/'design/index.html').read_text(encoding='utf-8')
if 'noindex' not in design:errors.append('Design reference is missing noindex')
for p in files:
    if p==ROOT/'design/index.html':continue
    if 'href="/design' in p.read_text(encoding='utf-8'):errors.append(f'{p}: unlisted design reference is linked publicly')
# Guards against builds that drop the line breaks around inline links.
home=' '.join((ROOT/'index.html').read_text(encoding='utf-8').split())
if not re.search(r'UAlbany’s <a [^>]*href="/business-analytics-certificate/"[^>]*>[^<]+</a> and wrote <a ',home):
    errors.append('index.html: missing spaces around the certificate link; check compressHTML in astro.config.mjs')
if errors:
    print('\n'.join(errors));sys.exit(1)
print(f'PASS: {len(files)} HTML files; local links, assets, fragments, image alternatives, landmarks, 13 projects, CV, and unlisted design page.')
