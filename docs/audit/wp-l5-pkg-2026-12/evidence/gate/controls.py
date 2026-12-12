import json, os, pathlib, subprocess, sys
from contextlib import contextmanager

root=pathlib.Path(sys.argv[1])
site=root/'pnpm'
env={**os.environ, 'BASE_URL':'/blog/'}
@contextmanager
def fixture(paths):
    old={}
    dirs=set()
    try:
        for rel, data in paths.items():
            path=site/rel
            old[path]=path.read_bytes() if path.exists() else None
            ancestor=path.parent
            while not ancestor.exists():
                dirs.add(ancestor)
                ancestor=ancestor.parent
            path.parent.mkdir(parents=True, exist_ok=True)
            if data is None:
                path.unlink()
            else:
                path.write_text(data)
        yield
    finally:
        for path,data in old.items():
            if data is None: path.unlink(missing_ok=True)
            else: path.write_bytes(data)
        for directory in sorted(dirs,key=lambda d:len(d.parts),reverse=True):
            if not any(directory.iterdir()): directory.rmdir()

def run(name, expected, paths=None):
    with fixture(paths or {}):
        cmd=[str(site/'node_modules/.bin/astro'), 'build', '--root', str(site)]
        print(name, cmd, flush=True)
        with (root/(name+'.log')).open('w') as output:
            code=subprocess.run(cmd, cwd=root, env=env, stdout=output, stderr=subprocess.STDOUT).returncode
        print(name, 'exit', code, flush=True)
        text=(root/(name+'.log')).read_text()
        for token in expected: assert token in text, (name, token)
        assert code == 0 if '[build] Complete!' in expected else code != 0, name

def article(name, extra='', slug=None):
    return f'---\ntitle: {name}\nid: {name}\npublished: 2026-01-01\n{extra}'+(f'slug: {slug}\n' if slug else '')+f'---\n\n{name}\n'
paths={
    'src/pages/exports-check.astro':'''---
import { parseSuntoryConfig } from 'suntory-theme/config';
import { publicProjection } from 'suntory-theme/public';
import Footer from 'suntory-theme/Footer.astro';
import Layout from 'suntory-theme/MainGridLayout.astro';
import 'suntory-theme/styles/markdown.css';
const config = parseSuntoryConfig('', () => ({site:{title:'Public projection control'},locales:{default:'en',supported:['en']}})).config;
const result = publicProjection({...config, secret: 'private-projection-marker', devPrivatePreview: true}, {site:'https://example.test',isProd:true});
if ('secret' in result || result.preview.private) throw new Error('P-12 public projection leak');
---
<Layout title={result.site.title}><Footer /></Layout>
''',
    'content/posts/visible.md':article('VisibleControl'),
    'content/posts/draft.md':article('DraftControl','draft: true\n'),
    'content/posts/private.md':article('PrivateControl','private: true\n'),
    'content/posts/unlisted.md':article('UnlistedControl','unlisted: true\n'),
    'content/posts/noindex.md':article('NoindexControl','noindex: true\n'),
    'content/posts/bundle/index.md':article('BundleControl',slug='bundle'),
    'content/posts/bundle/media.bin':'bundle control\n',
}
run('packed-positive', ['[build] Complete!', 'attachments published=1'], paths)
dist=site/'dist'
assert (dist/'posts/bundle/media.bin').read_text()=='bundle control\n'
for hidden in ('unlisted','noindex'):
    assert (dist/f'posts/{hidden}/index.html').exists()
    assert 'data-pagefind-ignore="all"' in (dist/f'posts/{hidden}/index.html').read_text()
for hidden in ('private','draft'):
    assert not (dist/f'posts/{hidden}/index.html').exists()
for f in ('rss.xml','atom.xml','sitemap-0.xml','llms-full.txt'):
    text=(dist/f).read_text()
    assert 'posts/visible' in text, f
    for hidden in ('draft','private','unlisted','noindex'):
        assert f'posts/{hidden}' not in text, (f, hidden)
assert {post['id'] for post in json.loads((dist/'api/allPostMeta.json').read_text())} == {'hello', 'visible', 'bundle'}
assert 'urn:post:VisibleControl:en' in (dist/'atom.xml').read_text()
assert 'private-projection-marker' not in (dist/'exports-check/index.html').read_text()
print('P-02/P-12 positive controls passed',flush=True)
bad=json.loads((site/'package.json').read_text())
for request in ('suntory-theme/src/integration/config-schema.ts','suntory-theme/integration','suntory-theme/config/public'):
    result=subprocess.run(['node','--input-type=module','-e','await import(process.argv[1])',request],cwd=site,text=True,capture_output=True)
    assert result.returncode == 1 and 'ERR_PACKAGE_PATH_NOT_EXPORTED' in result.stderr
    print(request, result.returncode, 'ERR_PACKAGE_PATH_NOT_EXPORTED',flush=True)
run('packed-gallery', ['LEGACY_GALLERY_FORBIDDEN', 'public/gallery/old.txt'], {'public/gallery/old.txt':'test legacy album'})
run('packed-legacy-password', ['LEGACY_ENCRYPTION_FORBIDDEN', 'password'], {'content/posts/legacy.md':article('LegacyControl','password: old\n')})
run('packed-unknown-frontmatter', ['unknownField'], {'content/posts/unknown.md':article('UnknownControl','unknownField: true\n')})
run('packed-duplicate-route', ['collision', 'first.md', 'second.md'], {'content/posts/first.md':article('FirstControl',slug='collision'),'content/posts/second.md':article('SecondControl',slug='collision')})
run('packed-duplicate-feed-id', ['OUT-0414', 'first.md', 'second.md'], {'content/posts/first.md':article('Collision'), 'content/posts/second.md':article('Collision')})
run('packed-attachment-collision',['ATTACHMENT_OUTPUT_COLLISION'],{'content/posts/bundle/index.md':article('BundleControl',slug='bundle'),'content/posts/bundle/index.html':'cannot replace generated page'})
assert (dist/'posts/bundle/index.html').exists()
assert (dist/'posts/bundle/index.html').read_text() != 'cannot replace generated page'
run('packed-config-missing',['CONFIG_FILE_MISSING'],{'suntory.config.yaml':None})
run('packed-declared-id-missing', ['FEED_DECLARED_ID_MISSING','OUT-0342'], {'content/posts/no-id.md':article('NoIdControl').replace('id: NoIdControl\n','')})
with fixture({'content/posts/dangling/index.md':article('MissingMedia',slug='dangling')}):
    asset=site/'content/posts/dangling/ghost.bin'
    asset.symlink_to('absent.bin')
    try: run('packed-attachment-missing',['ATTACHMENT_MISSING','ghost.bin'])
    finally: asset.unlink()
yaml=(site/'suntory.config.yaml').read_text()
run('packed-config-unknown',['CONFIG_UNKNOWN_KEY','fix=remove unknown keys'],{'suntory.config.yaml':yaml+'\nunknownControl: true\n'})
run('packed-config-removed',['[build] Complete!','CONFIG_REMOVED_KEY','fix=remove legacyComments','OUT-0488'],{'suntory.config.yaml':yaml+'\nlegacyComments: true\n'})
