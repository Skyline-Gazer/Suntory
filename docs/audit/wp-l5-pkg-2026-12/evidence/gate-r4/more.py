import sys
exec(open('controls.py').read().split('paths={')[0])
def check(name,expected,paths={}):
 try:run(name,expected,paths)
 except Exception: raise
check('client-config',['CONFIG_CLIENT_IMPORT_BOUNDARY'],{'src/pages/config-test.astro':'<script>import {parseSuntoryConfig} from "suntory-theme/config"; console.log(parseSuntoryConfig)</script>'})
check('decoded',['FEED_URN_COLLISION','OUT-0414','one.md','two.md','exit 5'],{'content/posts/one.md':article('Alpha'),'content/posts/two.md':article('Bravo').replace('id: Bravo','id: "%41lpha"')})
yaml=(site/'suntory.config.yaml').read_text()
check('alias',['[build] Complete!','CONFIG_DEPRECATED_KEY','archive.pageSize','feeds.limit'],{'suntory.config.yaml':yaml+'\npageSize: 15\nfeedLimit: 4\n'})
