import sys
exec(open('controls.py').read().split('paths={')[0])
run('starter-deny',['"./src/integration/config-schema.ts" is not exported','suntory-theme'],{'astro.config.mjs':"import 'suntory-theme/src/integration/config-schema.ts';\n"+(site/'astro.config.mjs').read_text()})
run('default-config',['[build] Complete!'],{'suntory.config.yaml':None,'astro.config.mjs':(site/'astro.config.mjs').read_text().replace('parseYaml: parse','parseYaml: parse, allowEmptyContent: true')})
run('decoy-real',['[build] Complete!'],{'suntory.config.yaml':(site/'suntory.config.yaml').read_text().replace('Suntory Starter','R2 Root Canary')})
assert 'R2 Root Canary' in (site/'dist/index.html').read_text()
assert all(b'invalidDecoy' not in p.read_bytes() for p in (site/'dist').rglob('*') if p.is_file())
print('root canary present in index, decoy absent throughout dist')
