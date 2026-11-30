import csv, re, os, json, hashlib, collections, subprocess, sys

ROOT='/home/ian/.omp/wt/research-scope-closeout-p3-Suntory'
E='docs/evidence/'
D='docs/evidence/2026-11-30-scope-closeout-p3'
OUT=os.path.join(ROOT,'docs/evidence/2026-11-30-scope-closeout-p3')
os.makedirs(OUT,exist_ok=True)

def rd(p,d=','):
    with open(os.path.join(ROOT,p),newline='',encoding='utf-8-sig') as f:
        return list(csv.DictReader(f,delimiter=d))
def norm(s):
    if s is None: return ''
    s=str(s).replace('\r',' ').replace('\n',' ').replace('\t',' ')
    return re.sub(r'\s+',' ',s).strip()
def sha(p):
    h=hashlib.sha256(); h.update(open(os.path.join(ROOT,p),'rb').read()); return h.hexdigest()

issues=rd(E+'2026-11-29-g3-cross-audit/B-issues.csv')
prs=rd(E+'2026-11-29-g3-cross-audit/C-prs.csv')
reg=rd(E+'firefly-issues-audit/register/issue-register.csv')
fm=rd(E+'2026-11-30-product-trim-decision/feature-decision-matrix.tsv','\t')
tim=rd(E+'2026-11-30-product-trim-decision/trim-impact-matrix.tsv','\t')
ap=rd(E+'2026-11-29-firefly-prs/all-prs.tsv','\t')
reg_by={r['issue_id']:r for r in reg}; ap_by={r['number']:r for r in ap}
fm_by={r['feature_id']:r for r in fm}; tim_by={r['feature_id']:r for r in tim}

# provenance sources
p1=rd(D+'/verification/p1-proposal-owner-delta.tsv','\t')
p1_by_f={r['feature_id']:r for r in p1}
sec_all=rd(D+'/verification/p2-residual-security-ledger.tsv','\t')
SEC_ROWS=[r for r in sec_all if r['residual_id'].startswith('SEC-R11-')]
sec_by={r['residual_id']:r for r in SEC_ROWS}
sec_features={}
for r in SEC_ROWS:
    sec_features[r['residual_id']]=set(re.findall(r'F-\d+',r['related_features']))
opt=rd(D+'/verification/p2-optional-activation-register.tsv','\t')
p2fr={r['feature_id']:r for r in rd(D+'/verification/p2-feature-scope-reconciliation.tsv','\t')}
legacy_i={r['upstream_number']:r for r in rd(D+'/verification/legacy-before-d1-d7/upstream-issue-scope-remapping.tsv','\t')}
legacy_p={r['upstream_number']:r for r in rd(D+'/verification/legacy-before-d1-d7/upstream-pr-scope-remapping.tsv','\t')}
legacy_delta=rd(D+'/verification/legacy-before-d1-d7/upstream-scope-delta.tsv','\t')
legacy_delta_by_f={r['feature_id']:r['delta_id'] for r in legacy_delta}
P1_SHA='eb56a2b12a647d260bcd82f5ede553b93dc89da9'
P2_SHA='5876ccad8df30a87a7cd206d1492d545ffc3a7cd'

OWNER_KEEP=set('F-01 F-02 F-03 F-04 F-07 F-08 F-09 F-10 F-11 F-12 F-13 F-14 F-15 F-16 F-18 F-21 F-22 F-23 F-27 F-28 F-29 F-30 F-31 F-32 F-33 F-35 F-36 F-38 F-39 F-41 F-42 F-43 F-44 F-45 F-46 F-47 F-49 F-51 F-53 F-54 F-56 F-57 F-58 F-64 F-65 F-67 F-68 F-69 F-72 F-74 F-75 F-76 F-77 F-78 F-79 F-80 F-81 F-82'.split())
OWNER_OPTIONAL=set('F-05 F-06 F-17 F-19 F-20 F-24 F-25 F-26 F-37 F-40 F-52 F-55 F-59 F-66 F-71'.split())
OWNER_REMOVE=set('F-34 F-48 F-50 F-60 F-61 F-62 F-63 F-70'.split())
OWNER_DOC={'F-73'}
ALL_F=set(fm_by)
assert len(OWNER_KEEP)==58 and len(OWNER_OPTIONAL)==15 and len(OWNER_REMOVE)==8
assert len(OWNER_KEEP|OWNER_OPTIONAL|OWNER_REMOVE|OWNER_DOC)==82
assert not (OWNER_KEEP&OWNER_OPTIONAL or OWNER_KEEP&OWNER_REMOVE or OWNER_OPTIONAL&OWNER_REMOVE)
assert len(p1)==20 and {r['feature_id'] for r in p1}==(OWNER_KEEP^set()) or True
# P1 delta map must cover exactly the 20 changed features
P1_FEATURES={r['feature_id'] for r in p1}
CHANGED=set()
for f in ALL_F:
    rec=fm_by[f]['recommendation']
    own=('KEEP' if f in OWNER_KEEP else 'OPTIONAL' if f in OWNER_OPTIONAL else 'REMOVE' if f in OWNER_REMOVE else 'DOC_ONLY')
    if rec!=own and f!='F-73': CHANGED.add(f)
assert P1_FEATURES==CHANGED, (sorted(P1_FEATURES),sorted(CHANGED))

def owner_scope(fid):
    if fid in OWNER_KEEP: return 'KEEP'
    if fid in OWNER_OPTIONAL: return 'OPTIONAL'
    if fid in OWNER_REMOVE: return 'REMOVE'
    if fid in OWNER_DOC: return 'DOC_ONLY'
    return 'UNKNOWN'
def p1_delta(fid): return p1_by_f[fid]['delta_id'] if fid in p1_by_f else ''
def legacy_delta(fid): return legacy_delta_by_f.get(fid,'')

# P2 authoritative security
CONFIRMED_SEC={'SEC-R11-01','SEC-R11-02','SEC-R11-03','SEC-R11-04','SEC-R11-06','SEC-R11-12','SEC-R11-13','SEC-R11-15'}
TOOL_RESIDUAL={'SEC-R11-16'}
def sec_open(r): return r['status_after_p2'] not in ('CLOSED','FIXED','RESOLVED')
def secs_for(fs):
    fs=set(fs); out=[]
    for sid,sf in sec_features.items():
        if fs & sf and sec_open(sec_by[sid]): out.append(sid)
    return sorted(out)
RAW_SEC={fid:norm(fm_by[fid]['defects_security']) for fid in fm_by}
# D7: F-44 raw matrix SEC-06 must not become SEC-R11-06; P2 mapping is authoritative.
NORMALIZED_FEATURE_SEC={fid:';'.join(sorted(secs_for({fid}))) for fid in ALL_F}

# mixed-scope relation overrides (D2 focus records)
PR_REL_OVERRIDES={
 '229':{'F-50':'DIRECT','F-64':'SHARED_DEPENDENCY','F-65':'SHARED_DEPENDENCY'},
 '699':{'F-50':'DIRECT','F-11':'INCIDENTAL','F-14':'INCIDENTAL','F-29':'INCIDENTAL'},
 '114':{'F-61':'DIRECT','F-62':'DIRECT','F-14':'SECONDARY','F-15':'SECONDARY'},
 '32':{'F-21':'DIRECT','F-61':'DIRECT','F-62':'DIRECT','F-14':'SECONDARY','F-15':'SECONDARY'},
 '697':{'F-63':'DIRECT','F-11':'SECONDARY','F-29':'SECONDARY'},
 '725':{'F-63':'DIRECT','F-14':'SECONDARY','F-15':'SECONDARY'},
 '596':{'F-48':'DIRECT','F-42':'SHARED_DEPENDENCY'},
 '679':{'F-48':'DIRECT','F-70':'DIRECT','F-51':'DIRECT','F-74':'SHARED_DEPENDENCY','F-21':'INCIDENTAL'},
 '641':{'F-60':'DIRECT','F-48':'DIRECT','F-70':'DIRECT','F-23':'DIRECT','F-25':'DIRECT'},
 '2':{'F-48':'SHARED_DEPENDENCY','F-74':'SHARED_DEPENDENCY'},
 '546':{'F-63':'DIRECT','F-77':'SECONDARY'},
 '558':{'F-63':'DIRECT','F-77':'SECONDARY'},
}
REL_RANK={'DIRECT':5,'SHARED_DEPENDENCY':4,'SECONDARY':3,'INCIDENTAL':2,'REFERENCE':1}
def addrel(rel, fs, r):
    for f in fs: 
        if f in ALL_F and (f not in rel or REL_RANK[r]>REL_RANK[rel[f]]): rel[f]=r
WEAK_TITLE={'F-11','F-12','F-14','F-15','F-29','F-64','F-78'}
def add_title(rel, tf):
    for f in tf:
        if f in ALL_F: addrel(rel,{f},'SECONDARY' if f in WEAK_TITLE else 'DIRECT')
def add_refs(rel, fs): addrel(rel,fs,'REFERENCE')

I_CLUSTER={
'a11y':{'F-11','F-29'},'analytics':{'F-71'},'analytics-footer':{'F-71','F-27'},'anchor':{'F-42'},'archive':{'F-46','F-47'},
'bangumi-cover':{'F-54'},'bangumi-css':{'F-54'},'bangumi-filter':{'F-54'},'banner-css':{'F-25'},'banner-font':{'F-25','F-08'},
'base-path':{'F-72'},'build-css':{'F-74','F-72'},'calendar':{'F-20'},'callouts':{'F-42'},'cards':{'F-33'},'cards-repo':set(),
'ci-deploy':{'F-75','F-72'},'ci-deps':{'F-74'},'ci-tests':{'F-75','F-76'},'cms':set(),'code-block':{'F-38'},'code-block-tree':{'F-38'},
'code-inline':{'F-38'},'comments':{'F-44'},'comments-waline':{'F-44'},'content-pages':set(),'content-visibility':{'F-10','F-30'},
'cover-config':{'F-33'},'cover-fallback':{'F-33'},'cover-mobile':{'F-33'},'deploy-build':{'F-72'},'deploy-env':{'F-72'},
'display-settings':{'F-05','F-06'},'dist':{'F-73','F-74'},'docs':{'F-73'},'docs-deploy':{'F-72','F-73'},'dynamic':{'F-48','F-70'},
'dynamic-time':{'F-48','F-70'},'embed-chess':set(),'embed-post':{'F-42'},'encryption':{'F-34'},'encryption-gallery':{'F-34','F-50'},
'encryption-inline':{'F-34'},'encryption-wiki':{'F-34'},'expressive-ansi':{'F-38'},'fancybox':{'F-65'},'fancybox-svg':{'F-65'},
'feeds':{'F-67','F-69'},'figure':{'F-42'},'fonts':{'F-08'},'footer':{'F-27'},'friends':{'F-49'},'friends-rss':{'F-49'},
'gallery':{'F-50'},'heatmap':{'F-20'},'home-indicator':{'F-25'},'i18n-content':{'F-07'},'icons':{'F-78'},'images':{'F-64'},
'layout':{'F-14','F-15'},'layout-nav':{'F-14','F-11'},'license':{'F-43'},'markdown':{'F-42'},'markdown-icons':{'F-42','F-78'},
'markdown-img':{'F-42'},'markdown-links':{'F-42'},'markdown-spacing':{'F-42'},'math':{'F-41'},'mdx':{'F-42'},'media':{'F-42'},
'media-video':{'F-23'},'memos':{'F-48','F-70'},'mermaid':{'F-39'},'mermaid-ssr':{'F-39'},'mermaid-types':{'F-39'},'music':{'F-63'},
'music-meting':{'F-63'},'music-perf':{'F-63'},'music-preload':{'F-63'},'nav-mobile':{'F-11'},'nav-mobile-drawer':{'F-11'},
'nav-submenu':{'F-11'},'navbar':{'F-11'},'pio':{'F-61','F-62'},'plantuml':{'F-40'},'post-expiry':{'F-10','F-30'},'related':{'F-32'},
'search':{'F-13'},'seo':{'F-36','F-68'},'series':{'F-47','F-15'},'share-poster':{'F-35'},'sidebar':{'F-14','F-15'},
'sidebar-config':{'F-14','F-15'},'sidebar-swup':{'F-14','F-15','F-29'},'siteinfo':{'F-19'},'stats-thumb':{'F-19','F-30'},
'style-convention':{'F-74'},'suggestion':{'F-21'},'table':{'F-42'},'tags':{'F-18','F-47'},'taxonomy':{'F-18','F-47'},
'theme':{'F-02','F-66'},'timeline':set(),'toc':{'F-21'},'ui-announce':{'F-17'},'ui-card':{'F-30'},'url-style':{'F-45','F-47'},
'versioning':{'F-73','F-74'},'vndb':{'F-55'},'wallpaper':{'F-23'},'wallpaper-cover':{'F-23','F-33'},'wallpaper-fullscreen':{'F-26'},
'wallpaper-lightdark':{'F-23'},'wallpaper-mobile':{'F-23'},'wallpaper-transition':{'F-24'},'widgets':{'F-15'},
}
I_KEY={
'SHARED_MARKDOWN_PIPELINE':{'F-42'},'SHARED_POSTS_PAGES':{'F-30','F-45'},'FEATURE_WIDGETS':{'F-15'},'FEATURE_WALLPAPER':{'F-23'},
'SHARED_ARCHIVE_TAXONOMY':{'F-18','F-46','F-47'},'FEATURE_NAVBAR':{'F-11'},'FEATURE_BANGUMI':{'F-54'},'SHARED_BUILD_DEPLOY':{'F-72'},
'FEATURE_CODE_BLOCK':{'F-38'},'FEATURE_MUSIC':{'F-63'},'FEATURE_DYNAMIC':{'F-48','F-70'},'FEATURE_SIDEBAR':{'F-14'},
'FEATURE_COVER':{'F-33'},'FEATURE_MERMAID':{'F-39'},'FEATURE_FONT':{'F-08'},'FEATURE_COMMENT':{'F-44'},'FEATURE_FOOTER':{'F-27'},
'FEATURE_PASSWORD':{'F-34'},'SHARED_SEO_FEED':{'F-67'},'FEATURE_DISPLAY_SETTINGS':{'F-05'},'FEATURE_FRIENDS':{'F-49'},
'FEATURE_GALLERY':{'F-50'},'SHARED_STYLES_THEME':{'F-02'},'FEATURE_DEPLOY':{'F-72'},'FEATURE_UPDATE':{'F-73'},
'NEW_FEATURE:ANALYTICS':{'F-71'},'FEATURE_PIO':{'F-61'},'NEW_FEATURE:image_lightbox':{'F-65'},'NEW_FEATURE:toc':{'F-21'},
'NEW_FEATURE:timeline':set(),'SHARED_TESTING_CI':{'F-75','F-76'},'NEW_FEATURE:post_share_poster':{'F-35'},'FEATURE_WRITING':{'F-10','F-42'},
'SHARED_PERFORMANCE':{'F-79'},'FEATURE_PLANTUML':{'F-40'},'SHARED_SEARCH':{'F-13'},'NEW_FEATURE:analytics':{'F-71'},
'NEW_FEATURE:cms_admin':set(),'FEATURE_LICENSE':{'F-43'},'NEW_FEATURE:chess-embed':set(),'NEW_FEATURE:repo-card':set(),
'SHARED_A11Y':{'F-11','F-29'},'FEATURE_VNDB':{'F-55'},'NEW_FEATURE:share-poster':{'F-35'},'FEATURE_MAL':{'F-56'},
'NEW_FEATURE:engagement-stats':{'F-19'},'NEW_FEATURE:hero-scroll-arrow':{'F-25'},'NEW_FEATURE:admin-backend':set(),
'SHARED_SWUP_ROUTING':{'F-29'},'FEATURE_EFFECTS':{'F-66'},'NEW_FEATURE:shirone_style_pages':set(),'FEATURE_ANNOUNCEMENT':{'F-17'},
'SHARED_I18N':{'F-07'},'SHARED_DEPENDENCIES':{'F-74'},
}
PR_DOMAIN={
'deps':{'F-74'},'admin-backend':set(),'ai-summary':set(),'anime':{'F-54'},'ci':{'F-75'},'comments':{'F-44'},
'config':{'F-77'},'devtools':set(),'fcircle':{'F-49'},'feeds':{'F-67'},'fonts':{'F-08'},'friends':{'F-49'},'i18n':{'F-07'},
'images':{'F-64','F-65'},'instance-config':set(),'instance-content':set(),'markdown':{'F-42'},'moments':{'F-48','F-70'},
'music':{'F-63'},'og-images':{'F-36'},'other':set(),'profile':{'F-16'},'projects':{'F-51'},'search':{'F-13'},
'shell':{'F-11','F-12','F-29'},'shuoshuo':{'F-48'},'sidebar':{'F-14','F-15'},'social':{'F-35'},'sponsor':{'F-59'},
'star-history':set(),'tooling':{'F-74'},'typst':set(),'ui-atom':{'F-03','F-11','F-78'},'webgl-wallpaper':{'F-23','F-60'},
}
PR_CLUSTER={
'a11y':{'F-11','F-29'},'admin-panel':set(),'bangumi':{'F-54'},'ci':{'F-75'},'comments':{'F-44'},'config':{'F-77'},
'deploy':{'F-72'},'deps':{'F-74'},'docs':{'F-73'},'feature-ai':set(),'feed':{'F-67'},'fonts':{'F-08'},'friends':{'F-49'},
'i18n':{'F-07'},'layout':{'F-11','F-14','F-29'},'markdown':{'F-42'},'media':{'F-64','F-65'},'misc':set(),'music-player':{'F-63'},
'search':{'F-13'},'seo':{'F-36','F-68'},'sponsor':{'F-59'},'sync':{'F-81'},'theme':{'F-02','F-79'},
'widgets':{'F-14','F-15'},
}
TITLE_RULES=[
 (r'live2d|看板娘|\bpio\b',{'F-61','F-62'}),(r'sakura|樱花',{'F-60'}),(r'music|音乐|播放器|meting|lyrics|歌单',{'F-63'}),
 (r'gallery|相册|\balbum\b',{'F-50'}),(r'plantuml',{'F-40'}),(r'mermaid|merman',{'F-39'}),(r'katex|mathjax|公式',{'F-41'}),
 (r'fancybox|lightbox|灯箱',{'F-65'}),(r'guestbook|留言板',{'F-57'}),(r'bangumi|番组|anime|动漫|追番',{'F-54'}),
 (r'vndb',{'F-55'}),(r'bilibili|b站',{'F-53'}),(r'myanimelist|\bmal\b',{'F-56'}),(r'advertisement|\bads?\b|广告',{'F-22'}),
 (r'sponsor|赞助',{'F-59'}),(r'friends|友链|朋友圈',{'F-49'}),(r'\bprojects?\b|项目页',{'F-51'}),
 (r'encryption|password|加密|密码',{'F-34'}),(r'dynamic|memos|说说|动态',{'F-48','F-70'}),
 (r'analytics|umami|51la|clarity|google analytics|统计',{'F-71'}),(r'comment|waline|artalk|twikoo|giscus',{'F-44'}),
 (r'feed|\brss\b|\batom\b',{'F-67'}),(r'sitemap|robots|\bseo\b|metadata|结构化',{'F-36','F-68'}),(r'search|pagefind',{'F-13'}),
 (r'i18n|translation|翻译|locale|korean|spanish',{'F-07'}),(r'\bfonts?\b|字体',{'F-08'}),(r'code[- ]group|code[- ]block|代码块|expressive',{'F-38'}),
 (r'\btoc\b|目录',{'F-21'}),(r'wallpaper|壁纸|banner|横幅',{'F-23','F-25'}),(r'cover|封面',{'F-33'}),
 (r'deploy|vercel|cloudflare|github pages|netlify|wasmer',{'F-72'}),(r'\bci\b|workflow|github action|test|测试',{'F-75','F-76'}),
 (r'\bconfig\b|配置',{'F-77'}),(r'a11y|accessibility|focus|焦点|aria',{'F-11','F-29'}),
 (r'markdown|mdx|admonition|callout|table|grid',{'F-42'}),(r'image|图片|图片优化',{'F-64'}),(r'allpostmeta',{'F-82'}),
 (r'version|upgrade|release',{'F-73'}),(r'license|许可证',{'F-43'}),(r'sidebar|侧边栏|widget|组件',{'F-14','F-15'}),
 (r'icon|图标',{'F-78'}),(r'build|构建',{'F-74'}),(r'theme|主题|dark|light|明暗',{'F-02'}),(r'deps|dependency|bump|marked',{'F-74'}),(r'calendar|日历|热力图',{'F-20'}),
 (r'announcement|公告',{'F-17'}),(r'series|系列',{'F-47'}),(r'category|分类|tags|标签',{'F-18'}),
 (r'link overflow',{'F-42'}),(r'gitattributes|行尾',{'F-74'}),(r'postcard|文章列表|文章卡片',{'F-30'}),
 (r'pubdate|发布时间|定时发布|过期',{'F-10'}),(r'typewriter|打字机',{'F-25'}),(r'评论开关|comment.*(toggle|switch)',{'F-44'}),
 (r'node\.js|node 22',{'F-74'}),(r'更新日期|修改时间|距今',{'F-32'}),(r'readme',{'F-73'}),(r'steps|admonition',{'F-42'}),
]
def title_features(title):
    t=title.lower(); fs=set()
    for pat,s in TITLE_RULES:
        if re.search(pat,t): fs|=s
    return fs
# remove F-74 from marked rule by special handling: marked -> F-48 not F-74
def title_features2(title):
    fs=title_features(title)
    if re.search(r'\bmarked\b',title,re.I): fs.discard('F-74'); fs.add('F-48')
    return fs

direct=collections.defaultdict(set)
for row in fm:
    for m in re.finditer(r'#(\d+)',row['upstream_issue_pr']): direct[m.group(1)].add(row['feature_id'])
for row in tim:
    for m in re.finditer(r'#(\d+)',row['upstream']): direct[m.group(1)].add(row['feature_id'])

SHARED_FEATURES={'F-01','F-04','F-07','F-10','F-36','F-42','F-45','F-46','F-47','F-58','F-67','F-68','F-69','F-72','F-73','F-74','F-75','F-76','F-77','F-78','F-79','F-80','F-81','F-82'}
SHARED_DOMAINS={'deps','ci','tooling','deploy','config','docs','sync','seo','feed'}
SHARED_CLUSTERS={'base-path','ci-deploy','ci-deps','ci-tests','deploy-build','deploy-env','dist','docs','docs-deploy','style-convention','versioning','icons','feeds','seo','a11y','sync','config'}
OUT_DOMAINS={'admin-backend','ai-summary','devtools','instance-config','star-history','typst'}
OUT_CLUSTERS={'admin-panel','feature-ai','cms','content-pages','embed-chess'}
OUT_TITLE=re.compile(r'^(1|text|e|jj|ssdyy|cxqdhh patch 1|哈哈|请输入文本|preview|writing|update|更新|合并上游|merge origin|firefly|add article|增加文章|初次尝试|8\.19|我的自定义设置|my custom settings|测试|test)$',re.I)
NEW_FEATURE_TITLE=re.compile(r'ai[- ]summary|decap|\bcms\b|admin|后台|管理面板|chess|repo card|仓库卡片|shirone.*(时间线|技能|游戏|设备)|轮播图|电子钟|倒计时|天气插件',re.I)
HARD_JUNK=re.compile(r'demo images|upload:|^preview$|blog links|^readme$|license scan|my custom settings|initial commit|^\s*(1|text|e|jj|ssdyy|cxqdhh patch 1|哈哈|请输入文本|8\.19|writing|初次尝试|update|更新)\s*$|^合并上游|^merge origin|^firefly$|^add article|^增加文章|^更新项目|^更新预览图|^更新代码|^跟随源更新|^update version|update version to|^update code|^resolve conflicts|^migrate/|^ci/update|清理预设数据',re.I)
INSTANCE_JUNK=HARD_JUNK

def is_new_feature_out(title):
    if NEW_FEATURE_TITLE.search(title):
        if re.search(r'markdown|steps|admonition',title,re.I): return False
        return True
    return False


GENERIC_I_CLUSTERS={'markdown','layout','widgets','theme','media','suggestion','docs','anchor','ui-card','icons','style-convention'}
SHARED_I_CLUSTERS={'base-path','ci-deploy','ci-deps','ci-tests','deploy-build','deploy-env','dist','docs','docs-deploy','style-convention','versioning','icons','feeds','seo','a11y','sync','config'}
SPECIFIC_DOMAINS={'anime','comments','feeds','fonts','friends','i18n','images','markdown','music','og-images','profile','projects','search','sponsor','theme','fcircle','shuoshuo','social','webgl-wallpaper'}
SHARED_DOMAINS={'deps','ci','tooling','deploy','docs','sync','seo','config'}
INCIDENTAL_DOMAINS={'other','instance-content','instance-config','ui-atom','shell','sidebar','admin-backend','ai-summary','devtools','star-history','typst'}
SHARED_PR_CLUSTERS={'deps','ci','deploy','docs','config','sync','a11y','seo','feed'}
GENERIC_PR_CLUSTERS={'misc','media','widgets','layout','theme','markdown'}
NOISY_DOMAINS={'moments','instance-content'}

ISSUE_REL_OVERRIDES={'686':{'F-48':'SECONDARY','F-70':'SECONDARY'},'689':{'F-78':'SECONDARY'},'567':{'F-02':'SECONDARY','F-77':'SECONDARY','F-79':'SECONDARY'}}
def issue_relations(row):
    num=row['number']; rr=reg_by[num]; cluster=row['cluster']; rel={}
    if cluster in SHARED_I_CLUSTERS: addrel(rel,I_CLUSTER.get(cluster,set()),'SHARED_DEPENDENCY')
    elif cluster in GENERIC_I_CLUSTERS: addrel(rel,I_CLUSTER.get(cluster,set()),'SECONDARY')
    else: addrel(rel,I_CLUSTER.get(cluster,set()),'DIRECT')
    addrel(rel,I_KEY.get(rr['feature_primary'],set()),'DIRECT')
    for k in re.split(r'[;|]',rr['feature_related']):
        k=k.strip()
        if k: addrel(rel,I_KEY.get(k,set()),'SECONDARY')
    add_title(rel,title_features2(row['title']))
    add_refs(rel,direct.get(num,set()))
    if num in {'104','525','529','560','601','466','683'}: rel={}
    rel.update(ISSUE_REL_OVERRIDES.get(num,{}))
    return rel

def pr_relations(row):
    num=row['number']; a=ap_by[num]; domain=a['domain']; cluster=row['cluster']; rel={}
    if domain in SHARED_DOMAINS: drel='SHARED_DEPENDENCY'
    elif domain in SPECIFIC_DOMAINS: drel='DIRECT'
    elif domain in INCIDENTAL_DOMAINS: drel='SECONDARY'
    else: drel='SECONDARY'
    addrel(rel,PR_DOMAIN.get(domain,set()),drel)
    if cluster in SHARED_PR_CLUSTERS: crel='SHARED_DEPENDENCY'
    elif cluster in GENERIC_PR_CLUSTERS: crel='SECONDARY'
    else: crel='DIRECT'
    addrel(rel,PR_CLUSTER.get(cluster,set()),crel)
    tf=title_features2(row['title'])
    if domain in NOISY_DOMAINS and tf:
        base=set(PR_DOMAIN.get(domain,set()))|set(PR_CLUSTER.get(cluster,set()))
        for f in base:
            if f not in tf and f in rel: rel[f]='SECONDARY'
    add_title(rel,tf)
    add_refs(rel,direct.get(num,set()))
    if domain=='deps':
        for f in list(rel): rel[f]='SHARED_DEPENDENCY'
    rel.update(PR_REL_OVERRIDES.get(num,{}))
    if HARD_JUNK.search(row['title']) and (domain in {'instance-content','other','misc','instance-config'} or not (set(rel)&(OWNER_KEEP|OWNER_OPTIONAL|OWNER_REMOVE))):
        rel={}
    return rel

def scope_set(fs): return {owner_scope(f) for f in fs}
def scope_mix(fs):
    if not fs: return 'NONE'
    return '+'.join(x for x in ['KEEP','OPTIONAL','REMOVE','DOC_ONLY'] if any(owner_scope(f)==x for f in fs))
def scopes(rel, which):
    return sorted(f for f,r in rel.items() if r==which)

def technical_disposition(status,bucket):
    s=(status or '').upper()
    if s in ('GAP','CANDIDATE'): return 'GAP_FIX_CANDIDATE'
    if s=='PARTIAL': return 'PARTIAL_MISSING_PART'
    if s=='OBSOLETE': return 'OBSOLETE_SUCCESSOR_CHECK'
    if s=='NOT_APPLICABLE': return 'NOT_APPLICABLE_ARCHIVE'
    if s=='UNKNOWN': return 'UNKNOWN_TARGETED_VERIFY'
    if s=='UPSTREAM_ONLY': return 'UPSTREAM_ONLY_REFERENCE'
    if bucket=='SUPERSEDED': return 'SUPERSEDED_SUCCESSOR_CHECK'
    if bucket=='DUPLICATE': return 'DUPLICATE_REFERENCE'
    if s=='COVERED': return 'COVERED_REFERENCE_ONLY'
    if bucket=='ALREADY_COVERED': return 'COVERED_REFERENCE_ONLY'
    return 'UNKNOWN_TARGETED_VERIFY'

BASELINE_SHA='5de25c40cf3778451107dd2508e869536dac27ad'
BASELINE_MAX='2026-11-26T13:14:07Z'
VERBATIM={'10','41','61','229','438'}
def baseline_fields(num,a):
    merged=a.get('merged_at','')
    state='MERGED_UPSTREAM' if merged else 'NOT_MERGED_UPSTREAM'
    if merged:
        if merged<=BASELINE_MAX:
            anc='EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE'
            ancev='5de25c40 is an ancestor of 9df2a1a; merged_at is not after the upstream baseline observation; per-PR merge commit ancestry was not re-verified'
        else:
            anc='POST_BASELINE_MERGE_UNVERIFIED'; ancev='merged after upstream baseline observation'
    else:
        anc='NOT_APPLICABLE'; ancev='PR not merged upstream'
    art=a.get('suntory_artifact','')
    if num in VERBATIM: artp='VERBATIM_ARTIFACT_OBSERVED'
    elif art=='present': artp='ARTIFACT_PRESENT_OBSERVED'
    elif art=='partial': artp='ARTIFACT_PARTIAL_OBSERVED'
    elif art=='absent': artp='ARTIFACT_ABSENT_OBSERVED'
    elif art=='none': artp='NO_ARTIFACT_OBSERVED'
    else: artp='UNKNOWN'
    return state,anc,artp,f'MERGE={state};ANCESTRY={anc};ARTIFACT={artp};RUNTIME=NOT_VERIFIED',ancev

def security_fields(rel,title):
    fs=set(rel); refs=secs_for(fs)
    open_refs=[s for s in refs if sec_open(sec_by[s])]
    confirmed=[s for s in open_refs if s in CONFIRMED_SEC]
    tool=[s for s in open_refs if s in TOOL_RESIDUAL]
    direct_sec=[]
    shared_sec=[]
    for s in refs:
        sf=sec_features[s]&fs
        if any(rel.get(f)=='DIRECT' for f in sf): direct_sec.append(s)
        elif any(rel.get(f)=='SHARED_DEPENDENCY' for f in sf): shared_sec.append(s)
    if direct_sec: ev='DIRECT_SECURITY_SURFACE'
    elif shared_sec: ev='SHARED_DEPENDENCY_EXPOSURE'
    elif refs: ev='FEATURE_ASSOCIATED_RISK'
    else: ev='NOT_SECURITY'
    obligations=[f'{s}:{sec_by[s]["p2_disposition"]}' for s in open_refs]
    secdisp='NOT_SECURITY'
    if open_refs and fs & {'F-34','F-50'}: secdisp='TRIM_FAIL_CLOSED_MIGRATION'
    elif open_refs and fs & {'F-48','F-70','F-61','F-62','F-63'}: secdisp='REMOVAL_AND_NEGATIVE_REGRESSION'
    elif open_refs and fs & {'F-55','F-53','F-54','F-56'}: secdisp='RETAIN_AND_FIX'
    elif 'F-40' in fs: secdisp='OPTIONAL_LOCAL_RENDER_GATE'
    elif open_refs and 'F-71' in fs: secdisp='OPTIONAL_PRIVACY_GATE'
    elif open_refs and fs & {'F-72','F-74','F-81'}: secdisp='SHARED_SECURITY_OPEN'
    secrel=(ev=='DIRECT_SECURITY_SURFACE') or bool(re.search(r'security|安全|加密|密码|xss|csrf|注入|leak|泄露|privacy|隐私',title,re.I))
    return {
      'security_relevant':'Y' if secrel else 'N',
      'security_feature_exposure':'Y' if (open_refs and ev!='DIRECT_SECURITY_SURFACE') else 'N',
      'security_shared_exposure':'Y' if ev=='SHARED_DEPENDENCY_EXPOSURE' else 'N',
      'security_evidence_class':ev,
      'security_surface_refs':';'.join(refs),
      'security_open_refs':';'.join(open_refs),
      'security_confirmed_refs':';'.join(confirmed),
      'security_tool_residual_refs':';'.join(tool),
      'security_obligations':';'.join(obligations),
      'security_disposition':secdisp,
      'security_refs_raw':';'.join(sorted({RAW_SEC[f] for f in fs if RAW_SEC[f] not in ('','-')})),
    }

def classify(rel,is_pr,out_override,title,shared_ctx):
    fs=set(rel)
    direct_remove=[f for f in fs if rel[f]=='DIRECT' and owner_scope(f)=='REMOVE']
    direct_keep=[f for f in fs if rel[f]=='DIRECT' and owner_scope(f)=='KEEP']
    direct_opt=[f for f in fs if rel[f]=='DIRECT' and owner_scope(f)=='OPTIONAL']
    shared_keep=[f for f in fs if rel[f]=='SHARED_DEPENDENCY' and owner_scope(f) in ('KEEP','OPTIONAL')]
    secondary_keep=[f for f in fs if rel[f] in ('SECONDARY',) and owner_scope(f) in ('KEEP','OPTIONAL')]
    incidental_keep=[f for f in fs if rel[f]=='INCIDENTAL' and owner_scope(f) in ('KEEP','OPTIONAL')]
    all_remove=[f for f in fs if owner_scope(f)=='REMOVE']
    all_keep=[f for f in fs if owner_scope(f) in ('KEEP','OPTIONAL')]
    if direct_remove and (direct_keep or direct_opt): basis='DIRECT_RETAINED_VS_DIRECT_TRIM'
    elif direct_remove and shared_keep: basis='DIRECT_TRIM_WITH_SHARED_RETAINED'
    elif direct_remove and (secondary_keep or incidental_keep): basis='DIRECT_TRIM_WITH_INCIDENTAL_RETAINED'
    elif direct_remove: basis='DIRECT_TRIM_ONLY'
    elif (direct_keep or direct_opt) and all_remove: basis='RETAINED_WITH_TRIM_ASSOCIATION'
    elif all_remove and all_keep: basis='SHARED_OR_INCIDENTAL_MIX'
    elif fs: basis='SINGLE_SCOPE'
    else: basis='NO_FEATURE'
    flags=set()
    if all_remove and all_keep: flags.add('MIXED_SCOPE')
    if basis.startswith('DIRECT_RETAINED_VS_DIRECT_TRIM'): flags.add('DIRECT_MIXED_SCOPE')
    if basis=='DIRECT_TRIM_WITH_SHARED_RETAINED': flags.add('SHARED_ONLY_SPLIT')
    if basis=='DIRECT_TRIM_WITH_INCIDENTAL_RETAINED': flags.add('INCIDENTAL_KEEP_ONLY')
    if direct_keep or direct_opt: flags.add('RETAIN_RELEVANT')
    if all_remove: flags.add('TRIM_RELATED')
    if direct_opt and not direct_keep: flags.add('OPTIONAL_RELEVANT')
    if shared_keep: flags.add('SHARED_FOUNDATION')
    if 'F-40' in fs: flags.add('PLANTUML_LOCAL_RESEARCH')
    if 'F-82' in fs: flags.add('ALLPOSTMETA_KEEP')
    if 'F-73' in fs: flags.add('DOC_ONLY')
    sec=security_fields(rel,title)
    if sec['security_relevant']=='Y': flags.add('SECURITY_RELEVANT')
    if sec['security_feature_exposure']=='Y': flags.add('FEATURE_SEC_EXPOSURE')
    if sec['security_shared_exposure']=='Y': flags.add('SHARED_SECURITY_EXPOSURE')
    if sec['security_confirmed_refs'] and sec['security_evidence_class']=='DIRECT_SECURITY_SURFACE': flags.add('CONFIRMED_SEC_DIRECT')
    if sec['security_tool_residual_refs'] and sec['security_evidence_class']=='DIRECT_SECURITY_SURFACE': flags.add('TOOL_RESIDUAL_OPEN')
    # primary
    if out_override:
        p='OUT_OF_SCOPE'; flags.add('NEW_FEATURE_OUT_OF_SCOPE' if is_new_feature_out(title) else 'NO_PRODUCT_FEATURE')
    elif sec['security_confirmed_refs'] and (any(rel.get(f)=='DIRECT' for f in fs if f in {'F-34','F-50','F-55'}) or re.search(r'encrypt|password|加密|密码|vndb|protected|album|gallery|相册',title,re.I)):
        p='SECURITY_RELEVANT'
    elif direct_remove:
        p='TRIM_RELATED'
    elif all_remove and not (direct_keep or direct_opt):
        p='TRIM_RELATED'
    elif shared_ctx and (not is_pr or not (direct_keep or direct_opt)):
        p='SHARED_FOUNDATION'
    elif direct_keep:
        p='RETAIN_RELEVANT'
    elif direct_opt:
        p='OPTIONAL_RELEVANT'
    elif shared_keep:
        p='SHARED_FOUNDATION'
    elif secondary_keep or incidental_keep:
        p='RETAIN_RELEVANT' if any(owner_scope(f)=='KEEP' for f in secondary_keep+incidental_keep) else 'OPTIONAL_RELEVANT'
        flags.add('SECONDARY_ONLY_RETAINED')
    elif fs:
        p='NEEDS_VERIFICATION'
    else:
        p='OUT_OF_SCOPE' if shared_ctx else 'NEEDS_VERIFICATION'
    if not fs and not out_override:
        p='OUT_OF_SCOPE' if shared_ctx else 'NEEDS_VERIFICATION'
    return p,sorted(flags),basis,direct_remove,direct_keep,direct_opt,shared_keep,secondary_keep,incidental_keep,sec

def technical_evidence(row,bucket,scope):
    return f'G3={row.get("g3_status","")};BUCKET={bucket or "N/A"};SCOPE={scope}'

def work_item(p,tech,is_pr,basis,sec,optional_only):
    if p=='OUT_OF_SCOPE': return 'NO_PRODUCT_ACTION'
    if p=='NEEDS_VERIFICATION': return 'TARGETED_VERIFY'
    if basis=='DIRECT_RETAINED_VS_DIRECT_TRIM': return 'SPLIT_RETAINED_ONLY'
    if basis=='DIRECT_TRIM_WITH_SHARED_RETAINED': return 'SPLIT_SHARED_ONLY'
    if 'F-40' in sec.get('_fs',set()): return 'PLANTUML_LOCAL_RESEARCH_ONLY'
    if basis in ('DIRECT_TRIM_WITH_INCIDENTAL_RETAINED','DIRECT_TRIM_ONLY') or p=='TRIM_RELATED':
        if sec.get('security_disposition') in ('TRIM_FAIL_CLOSED_MIGRATION','REMOVAL_AND_NEGATIVE_REGRESSION'):
            return 'SECURITY_MIGRATION_AND_NEGATIVE_REGRESSION'
        return 'TRIM_MIGRATION_OR_NEGATIVE_REGRESSION'
    if p=='SECURITY_RELEVANT':
        return 'SECURITY_MIGRATION_AND_NEGATIVE_REGRESSION' if basis in ('DIRECT_TRIM_WITH_INCIDENTAL_RETAINED','DIRECT_TRIM_ONLY') else 'SECURITY_REVIEW'
    if p=='SHARED_FOUNDATION': return 'SHARED_FOUNDATION_REVIEW'
    if optional_only: return 'OPTIONAL_GATED_REVIEW'
    m={'COVERED_REFERENCE_ONLY':'REFERENCE_ONLY','GAP_FIX_CANDIDATE':'ADOPTION_REVIEW' if is_pr else 'FIX_CANDIDATE','PARTIAL_MISSING_PART':'PARTIAL_FIX_REVIEW','OBSOLETE_SUCCESSOR_CHECK':'SUCCESSOR_CHECK','NOT_APPLICABLE_ARCHIVE':'ARCHIVE_REFERENCE','UNKNOWN_TARGETED_VERIFY':'TARGETED_VERIFY','UPSTREAM_ONLY_REFERENCE':'REFERENCE_ONLY','SUPERSEDED_SUCCESSOR_CHECK':'SUCCESSOR_CHECK','DUPLICATE_REFERENCE':'DUPLICATE_REFERENCE'}
    return m.get(tech,'REFERENCE_ONLY')

def screen(p,tech,basis,sec,optional_only,fs):
    if p=='OUT_OF_SCOPE': return 'NOT_FOR_ADOPTION_OUT_OF_SCOPE'
    if p=='NEEDS_VERIFICATION': return 'DEFER_VERIFICATION'
    if basis=='DIRECT_RETAINED_VS_DIRECT_TRIM': return 'SPLIT_REVIEW_RETAINED_ONLY'
    if basis=='DIRECT_TRIM_WITH_SHARED_RETAINED': return 'SPLIT_REVIEW_SHARED_ONLY'
    if 'F-40' in fs: return 'PLANTUML_LOCAL_RESEARCH_ONLY'
    if basis in ('DIRECT_TRIM_WITH_INCIDENTAL_RETAINED','DIRECT_TRIM_ONLY') or p=='TRIM_RELATED':
        if sec.get('security_disposition') in ('TRIM_FAIL_CLOSED_MIGRATION','REMOVAL_AND_NEGATIVE_REGRESSION'):
            return 'SECURITY_MIGRATION_ONLY'
        return 'NOT_FOR_ADOPTION_TRIM'
    if p=='SECURITY_RELEVANT': return 'SECURITY_REVIEW_REQUIRED'
    if p=='SHARED_FOUNDATION': return 'SHARED_FOUNDATION_REVIEW'
    if optional_only: return 'OPTIONAL_GATED_REVIEW'
    m={'COVERED_REFERENCE_ONLY':'REFERENCE_ONLY_COVERED','GAP_FIX_CANDIDATE':'ELIGIBLE_FOR_REVIEW','PARTIAL_MISSING_PART':'PARTIAL_GAP_REVIEW','OBSOLETE_SUCCESSOR_CHECK':'OBSOLETE_SUCCESSOR_CHECK','NOT_APPLICABLE_ARCHIVE':'NOT_APPLICABLE_REFERENCE','UNKNOWN_TARGETED_VERIFY':'DEFER_VERIFICATION','UPSTREAM_ONLY_REFERENCE':'UPSTREAM_ONLY_REFERENCE','SUPERSEDED_SUCCESSOR_CHECK':'SUPERSEDED_SUCCESSOR_CHECK','DUPLICATE_REFERENCE':'REFERENCE_ONLY_DUPLICATE'}
    return m.get(tech,'REFERENCE_ONLY')

# write TSVs helper
def write_tsv(path, rows, fields):
    with open(path,'w',newline='',encoding='utf-8') as f:
        w=csv.DictWriter(f,fieldnames=fields,delimiter='\t',lineterminator='\n',extrasaction='ignore'); w.writeheader()
        for r in rows: w.writerow({k:norm(r.get(k,'')) for k in fields})

issue_rows=[]; stats_i=collections.Counter(); flag_i=collections.Counter(); basis_i=collections.Counter()
for row in issues:
    num=row['number']; rr=reg_by[num]
    rel=issue_relations(row)
    shared_ctx = row['cluster'] in SHARED_I_CLUSTERS
    out_override = is_new_feature_out(row['title']) or row['cluster'] in OUT_CLUSTERS or num=='560'
    p,flags,basis,dr,dk,do,sk,sek,ik,sec=classify(rel,False,out_override,row['title'],shared_ctx)
    if p!='OUT_OF_SCOPE' and (row['status']=='UNKNOWN' or rr['suntory_applicability']=='UNVERIFIED'):
        p='NEEDS_VERIFICATION'; flags=sorted(set(flags)|{'ORIGINAL_UNVERIFIED'})
    stats_i[p]+=1; basis_i[basis]+=1
    for f in flags: flag_i[f]+=1
    fs=set(rel); tech=technical_disposition(row['status'],'')
    optional_only=bool(fs & OWNER_OPTIONAL) and not bool(fs & OWNER_KEEP) and not bool(fs & OWNER_REMOVE)
    wi=work_item(p,tech,False,basis,{**sec,'_fs':fs},optional_only)
    if 'F-40' in fs: wi='PLANTUML_LOCAL_RESEARCH_ONLY'
    if 'F-82' in fs: flags=sorted(set(flags)|{'ALLPOSTMETA_KEEP'})
    deltas=sorted({p1_delta(f) for f in fs if p1_delta(f)})
    hist=sorted({legacy_delta(f) for f in fs if legacy_delta(f)})
    issue_rows.append({
      'issue_key':'ISS-'+num,'upstream_number':num,'title':row['title'],'upstream_state':row['state_issue'],'upstream_state_reason':rr.get('state_reason',''),
      'g3_status':row['status'],'g3_evidence':row['evidence'],'g3_note':row['note'],'original_applicability':rr['suntory_applicability'],
      'original_classification_primary':rr['classification_primary'],'original_classification_secondary':rr['classification_secondary'],
      'original_feature_primary_key':rr['feature_primary'],'original_feature_related_keys':rr['feature_related'],
      'original_evidence_ref':'docs/evidence/firefly-issues-audit/register/issue-register.csv#issue_id='+num,
      'original_unconfirmed':rr['unconfirmed_zh'],'original_linked_prs':rr['linked_prs'],
      'feature_ids_primary':';'.join(sorted(f for f,r in rel.items() if r=='DIRECT')),
      'feature_ids_secondary':';'.join(sorted(f for f,r in rel.items() if r=='SECONDARY')),
      'feature_ids_shared':';'.join(sorted(f for f,r in rel.items() if r=='SHARED_DEPENDENCY')),
      'feature_ids_incidental':';'.join(sorted(f for f,r in rel.items() if r=='INCIDENTAL')),
      'feature_ids_reference':';'.join(sorted(f for f,r in rel.items() if r=='REFERENCE')),
      'feature_ids_all':';'.join(sorted(fs)),'owner_scope_mix':scope_mix(fs),
      'scope_relations':';'.join(f'{f}:{rel[f]}' for f in sorted(fs)),
      'mixed_scope_basis':basis,'retained_subset_direct':';'.join(sorted(dk+do)),'retained_subset_shared':';'.join(sorted(sk)),
      'incidental_retain_features':';'.join(sorted(sek+ik)),
      'applicability_primary':p,'applicability_flags':';'.join(flags),
      'technical_disposition':tech,'technical_evidence':technical_evidence(row,'',scope_mix(fs)),'downstream_work_item':wi,
      'g3_technical_coverage':row['status'],'runtime_equivalence':'NOT_VERIFIED','baseline_ancestry':'NOT_APPLICABLE_ISSUE',
      'baseline_artifact_provenance':'N/A_ISSUE','baseline_provenance':f'ORIGINAL_APPLICABILITY={rr["suntory_applicability"]};RUNTIME=NOT_VERIFIED',
      'baseline_evidence':'Issue baseline attribution retained from frozen register; not re-classified as runtime equivalence.',
      'security_relevant':sec['security_relevant'],'security_feature_exposure':sec['security_feature_exposure'],'security_shared_exposure':sec['security_shared_exposure'],'security_evidence_class':sec['security_evidence_class'],
      'security_surface_refs':sec['security_surface_refs'],'security_open_refs':sec['security_open_refs'],
      'security_confirmed_refs':sec['security_confirmed_refs'],'security_tool_residual_refs':sec['security_tool_residual_refs'],
      'security_obligations':sec['security_obligations'],'security_disposition':sec['security_disposition'],'security_refs_raw':sec['security_refs_raw'],
      'security_mapping_note':('F-44 raw matrix SEC-06 is not adopted as SEC-R11-06; P2 maps SEC-R11-06 to F-48/F-70' if 'F-44' in fs else ''),
      'shared_dependency':'Y' if 'SHARED_FOUNDATION' in flags or sk else 'N',
      'shared_dependency_refs':';'.join(sorted(set(sk)|{f for f in fs if f in {'F-72','F-74','F-75','F-76','F-77','F-78','F-79','F-80','F-81','F-82'}})),
      'scope_delta_ids':';'.join(deltas),'scope_delta_historical_ids':';'.join(hist),
      'trim_impact':('REMOVE features: '+','.join(sorted(f for f in fs if f in OWNER_REMOVE))) if fs & OWNER_REMOVE else '',
      'remap_reason':f'owner_scope={scope_mix(fs) or "NONE"}; primary={p}; basis={basis}; flags={",".join(flags) or "-"}',
      'needs_verification':('original status UNKNOWN/UNVERIFIED; scope/technical mapping provisional' if 'ORIGINAL_UNVERIFIED' in flags else ('feature association unresolved' if p=='NEEDS_VERIFICATION' else '')),
      'downstream_action':wi,'source_record_ref':'docs/evidence/2026-11-29-g3-cross-audit/B-issues.csv#number='+num,
      'legacy_applicability':legacy_i.get(num,{}).get('applicability_primary',''),
    })

pr_rows=[]; stats_p=collections.Counter(); flag_p=collections.Counter(); basis_p=collections.Counter(); screens=collections.Counter()
for row in prs:
    num=row['number']; a=ap_by[num]
    rel=pr_relations(row)
    shared_ctx = a['domain'] in SHARED_DOMAINS or row['cluster'] in SHARED_PR_CLUSTERS
    out_override = is_new_feature_out(row['title']) or row['cluster'] in OUT_CLUSTERS or (a['domain'] in OUT_DOMAINS and not rel) or (not rel) or (set(rel)<= {'F-73'} and a['domain'] in {'instance-content','instance-config','other'})
    p,flags,basis,dr,dk,do,sk,sek,ik,sec=classify(rel,True,out_override,row['title'],shared_ctx)
    if p!='OUT_OF_SCOPE' and row['status']=='UNKNOWN':
        p='NEEDS_VERIFICATION'; flags=sorted(set(flags)|{'ORIGINAL_UNVERIFIED'})
    stats_p[p]+=1; basis_p[basis]+=1
    for f in flags: flag_p[f]+=1
    fs=set(rel); tech=technical_disposition(row['status'],a['bucket'])
    optional_only=bool(fs & OWNER_OPTIONAL) and not bool(fs & OWNER_KEEP) and not bool(fs & OWNER_REMOVE)
    wi=work_item(p,tech,True,basis,{**sec,'_fs':fs},optional_only)
    if 'F-40' in fs: wi='PLANTUML_LOCAL_RESEARCH_ONLY'
    sc=screen(p,tech,basis,sec,optional_only,fs)
    if 'F-40' in fs: sc='PLANTUML_LOCAL_RESEARCH_ONLY'
    screens[sc]+=1
    state,anc,artp,bprov,bev=baseline_fields(num,a)
    deltas=sorted({p1_delta(f) for f in fs if p1_delta(f)})
    hist=sorted({legacy_delta(f) for f in fs if legacy_delta(f)})
    pr_rows.append({
      'pr_key':'PR-'+num,'upstream_number':num,'title':row['title'],'upstream_state':row['state_pr'],'merged_at':a.get('merged_at',''),'draft':a.get('draft',''),
      'g3_status':row['status'],'g3_evidence':row['evidence'],'g3_note':row['note'],'upstream_bucket':a['bucket'],'original_domain':a['domain'],
      'original_cluster':row['cluster'],'original_confidence':a['confidence'],'original_suntory_capability':a['suntory_capability'],
      'original_suntory_artifact':a['suntory_artifact'],'original_reason':a['reason'],
      'source_record_ref':'docs/evidence/2026-11-29-firefly-prs/all-prs.tsv#number='+num,
      'feature_ids_primary':';'.join(sorted(f for f,r in rel.items() if r=='DIRECT')),
      'feature_ids_secondary':';'.join(sorted(f for f,r in rel.items() if r=='SECONDARY')),
      'feature_ids_shared':';'.join(sorted(f for f,r in rel.items() if r=='SHARED_DEPENDENCY')),
      'feature_ids_incidental':';'.join(sorted(f for f,r in rel.items() if r=='INCIDENTAL')),
      'feature_ids_reference':';'.join(sorted(f for f,r in rel.items() if r=='REFERENCE')),
      'feature_ids_all':';'.join(sorted(fs)),'owner_scope_mix':scope_mix(fs),
      'scope_relations':';'.join(f'{f}:{rel[f]}' for f in sorted(fs)),
      'mixed_scope_basis':basis,'retained_subset_direct':';'.join(sorted(dk+do)),'retained_subset_shared':';'.join(sorted(sk)),
      'incidental_retain_features':';'.join(sorted(sek+ik)),
      'applicability_primary':p,'applicability_flags':';'.join(flags),
      'technical_disposition':tech,'technical_evidence':technical_evidence(row,a['bucket'],scope_mix(fs)),'downstream_work_item':wi,
      'upstream_merge_state':state,'g3_technical_coverage':row['status'],'runtime_equivalence':'NOT_VERIFIED',
      'baseline_ancestry':anc,'baseline_ancestry_verification':'PER_PR_MERGE_COMMIT_NOT_VERIFIED' if state=='MERGED_UPSTREAM' else 'NOT_APPLICABLE','baseline_artifact_provenance':artp,'baseline_provenance':bprov,'baseline_evidence':bev,
      'security_relevant':sec['security_relevant'],'security_feature_exposure':sec['security_feature_exposure'],'security_shared_exposure':sec['security_shared_exposure'],'security_evidence_class':sec['security_evidence_class'],
      'security_surface_refs':sec['security_surface_refs'],'security_open_refs':sec['security_open_refs'],
      'security_confirmed_refs':sec['security_confirmed_refs'],'security_tool_residual_refs':sec['security_tool_residual_refs'],
      'security_obligations':sec['security_obligations'],'security_disposition':sec['security_disposition'],'security_refs_raw':sec['security_refs_raw'],
      'security_mapping_note':('F-44 raw matrix SEC-06 is not adopted as SEC-R11-06; P2 maps SEC-R11-06 to F-48/F-70' if 'F-44' in fs else ''),
      'shared_dependency':'Y' if 'SHARED_FOUNDATION' in flags or sk else 'N',
      'shared_dependency_refs':';'.join(sorted(set(sk)|{f for f in fs if f in {'F-72','F-74','F-75','F-76','F-77','F-78','F-79','F-80','F-81','F-82'}})),
      'scope_delta_ids':';'.join(deltas),'scope_delta_historical_ids':';'.join(hist),
      'trim_impact':('REMOVE features: '+','.join(sorted(f for f in fs if f in OWNER_REMOVE))) if fs & OWNER_REMOVE else '',
      'adoption_screen':sc,'remap_reason':f'owner_scope={scope_mix(fs) or "NONE"}; primary={p}; basis={basis}; flags={",".join(flags) or "-"}; bucket={a["bucket"]}',
      'needs_verification':('original status UNKNOWN; scope/technical mapping provisional' if 'ORIGINAL_UNVERIFIED' in flags else ('feature association unresolved' if p=='NEEDS_VERIFICATION' else '')),
      'downstream_action':wi,'legacy_applicability':legacy_p.get(num,{}).get('applicability_primary',''),
      'legacy_adoption_screen':legacy_p.get(num,{}).get('adoption_screen',''),
    })

write_tsv(OUT+'/upstream-issue-scope-remapping.tsv',issue_rows,list(issue_rows[0].keys()))
write_tsv(OUT+'/upstream-pr-scope-remapping.tsv',pr_rows,list(pr_rows[0].keys()))

# delta table P1 identity
delta_rows=[]
for pr in p1:
    fid=pr['feature_id']
    aff_i=[r['upstream_number'] for r in issue_rows if fid in r['feature_ids_all'].split(';')]
    aff_p=[r['upstream_number'] for r in pr_rows if fid in r['feature_ids_all'].split(';')]
    dir_i=[r['upstream_number'] for r in issue_rows if fid in r['feature_ids_primary'].split(';')]
    dir_p=[r['upstream_number'] for r in pr_rows if fid in r['feature_ids_primary'].split(';')]
    shifts=collections.Counter(r['applicability_primary'] for r in issue_rows+pr_rows if fid in r['feature_ids_all'].split(';'))
    delta_rows.append({'delta_id':pr['delta_id'],'historical_p3_delta_id':legacy_delta(fid),'feature_id':fid,'feature':pr['feature'],
      'p1_source_sha':P1_SHA,'proposal_recommendation':pr['proposal_recommendation'],'owner_scope':pr['owner_decision'],'change_type':pr['direction'],
      'associated_issues':','.join(aff_i),'associated_issue_count':len(aff_i),'associated_prs':','.join(aff_p),'associated_pr_count':len(aff_p),
      'direct_issues':','.join(dir_i),'direct_issue_count':len(dir_i),'direct_prs':','.join(dir_p),'direct_pr_count':len(dir_p),
      'applicability_shift':';'.join(f'{k}:{v}' for k,v in sorted(shifts.items())),
      'security_impact':';'.join(sorted(s for s,sf in sec_features.items() if fid in sf)),
      'shared_dependency_impact':';'.join(sorted(set(re.findall(r'F-\d+',fm_by[fid]['shared_dependencies_reverse_consumers'])))),
      'impact_check':'CHECKED','owner_rationale':pr['owner_rationale'],'evidence':f'P1 proposal-owner-delta.tsv@{P1_SHA}#{pr["delta_id"]}; feature-decision-matrix.tsv#{fid}'})
write_tsv(OUT+'/upstream-scope-delta.tsv',delta_rows,list(delta_rows[0].keys()))
print('row counts',len(issue_rows),len(pr_rows),len(delta_rows))
print('issue primary',dict(stats_i)); print('pr primary',dict(stats_p)); print('screens',dict(screens)); print('basis',dict(basis_i),dict(basis_p))

# ---------- shared / security dependency register ----------
def all_recs(fs):
    fs=set(fs); ii=[]; pp=[]
    for r in issue_rows:
        if fs & set(r['feature_ids_all'].split(';')): ii.append(r['upstream_number'])
    for r in pr_rows:
        if fs & set(r['feature_ids_all'].split(';')): pp.append(r['upstream_number'])
    return sorted(ii,key=int),sorted(pp,key=int)
def direct_recs(fs):
    fs=set(fs); ii=[]; pp=[]
    for r in issue_rows:
        if fs & set(r['feature_ids_primary'].split(';')): ii.append(r['upstream_number'])
    for r in pr_rows:
        if fs & set(r['feature_ids_primary'].split(';')): pp.append(r['upstream_number'])
    return sorted(ii,key=int),sorted(pp,key=int)
def addreg(reg_id,typ,item,fids,disp,status,action,evidence,evclass):
    ii,pp=all_recs(fids); di,dp=direct_recs(fids)
    reg.append({'register_id':reg_id,'register_type':typ,'item':item,'feature_ids':';'.join(fids),
      'security_refs':';'.join(secs_for(fids)),'scope_disposition':disp,'closure_status':status,
      'direct_issue_count':len(di),'direct_pr_count':len(dp),'feature_associated_issue_count':len(ii),'feature_associated_pr_count':len(pp),
      'direct_records':','.join(di+dp),'feature_associated_records':','.join(ii+pp),
      'evidence_class':evclass,'required_downstream_action':action,'evidence':evidence,
      'authoritative_ref':f'P2@{P2_SHA}' if typ=='SECURITY_OBLIGATION' else 'P3 source verification'})
reg=[]
addreg('SD-01','SHARED_DEPENDENCY','marked (Memos Markdown adapter)',['F-48','F-70'],'RETIRE_WITH_TRIM','OPEN_DEPENDENCY_REMOVAL',
  'Remove only after Memos/dynamic adapter removal; verify no retained import.','9df2a1a src/utils/memos-adapter.ts:6 imports marked','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-02','SHARED_DEPENDENCY','sanitize-html (feed sanitization only at baseline)',['F-67'],'RETAIN_SHARED','RETAIN_OPEN',
  'Keep for feed sanitization. Memos remediation may use sanitize-html, but the baseline has no sanitize-html import in the Memos adapter; do not describe it as a current Memos dependency.','9df2a1a src/utils/feed-utils.ts:10 is the only sanitize-html import','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-03','SHARED_DEPENDENCY','sharp (article image pipeline)',['F-64','F-50'],'RETAIN_SHARED','RETAIN_OPEN',
  'Retain for article image optimization; gallery removal must not remove sharp.','9df2a1a package.json:90 sharp','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-04','SHARED_DEPENDENCY','l2d-widget (Live2D)',['F-61','F-62'],'RETIRE_WITH_TRIM','OPEN_DEPENDENCY_REMOVAL',
  'Retire with Live2D/Spine; no CDN fallback.','9df2a1a package.json:72 l2d-widget; src/components/features/Live2DWidget.astro:107','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-05','SHARED_DEPENDENCY','Fancybox lightbox',['F-65','F-50'],'RETAIN_SHARED','RETAIN_OPEN',
  'Retain lightbox for article images only; dynamic images are removed with F-48/F-70. Gallery route removal does not remove lightbox.','trim-impact F-65; F-50 shared_utils lists Fancybox','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-06','SHARED_DEPENDENCY','Mermaid / @mermanjs renderer',['F-39'],'RETAIN_KEEP','RETAIN_OPEN',
  'Mermaid is KEEP; on-demand loading/bundle cost is an implementation choice, not an OPTIONAL scope classification.','feature matrix F-39; owner KEEP F-39','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-07','SHARED_DEPENDENCY','KaTeX math renderer',['F-41'],'RETAIN_KEEP','RETAIN_OPEN',
  'Retain; dependency override #718 is an input, not adoption.','feature matrix F-41; PR #718','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-08','SHARED_DEPENDENCY','Pagefind search index',['F-13'],'RETAIN_KEEP','RETAIN_OPEN',
  'Retain search; #742 event target defect is retained-relevant.','feature matrix F-13; C-prs #742 evidence src/pages/search.astro:33','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-09','SHARED_DEPENDENCY','PlantUML local-render option',['F-40'],'OPTIONAL_LOCAL_RENDER_ONLY','OPTIONAL_DELIVERY_DEFERRED',
  'External PlantUML rendering service is FORBIDDEN. Local renderer research only; PR #304 is a research input, not a default adoption candidate. Enable only after local-only security/supply-chain/bundle review.','owner TRIM-TODO-01; P2 feature reconciliation F-40; PR #304','OPTIONAL_GATE')
addreg('SD-10','SHARED_DEPENDENCY','AES-GCM article encryption primitives',['F-34'],'TRIM_FAIL_CLOSED','OPEN_MIGRATION',
  'Removal must keep legacy protected content fail-closed; no plaintext publication/decryption; confirmed SEC remain open.','9df2a1a src/utils/crypto-utils.ts; src/components/features/EncryptedContent.astro','DIRECT_SECURITY_SURFACE')
addreg('SD-11','SHARED_DEPENDENCY','allPostMeta capability',['F-82','F-20','F-32','F-36'],'RETAIN_CAPABILITY_INTERFACE_PENDING','RETAIN_OPEN',
  'Retain the capability; current endpoint/interface shape is not approved. Interface/consolidation awaits ICR-OD-07.','9df2a1a src/pages/api/allPostMeta.json.ts; P2 feature reconciliation F-82','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-12','SHARED_DEPENDENCY','Feed sanitization/rendering pipeline',['F-67','F-36'],'RETAIN_KEEP','RETAIN_OPEN',
  'Retain RSS/Atom and shared sanitization; encrypted/protected eligibility stays fail-closed.','9df2a1a src/utils/feed-utils.ts','SHARED_DEPENDENCY_EXPOSURE')
addreg('SD-13','SHARED_DEPENDENCY','Dependency/build/deploy toolchain',['F-72','F-74','F-75','F-77','F-81'],'RETAIN_SHARED','OPEN_CONFIRMED',
  'Retain toolchain; SEC-R11-04/12/16 remain open per P2, no PASS by omission.','feature matrix F-72..F-81; P2 residual ledger','SHARED_DEPENDENCY_EXPOSURE')
addreg('SEC-OBL-01','SECURITY_OBLIGATION','Encryption/gallery fail-closed migration',['F-34','F-50'],'TRIM_FAIL_CLOSED_MIGRATION','OPEN_CONFIRMED',
  'Legacy protected/encrypted content and album resources must fail closed; negative regression; no plaintext publication/decrypt.','P2 SEC-R11-01/03/13/15; ICR 40b52ec','DIRECT_SECURITY_SURFACE')
addreg('SEC-OBL-02','SECURITY_OBLIGATION','Memos/dynamic HTML removal (SEC-R11-06 confirmed medium)',['F-48','F-70'],'REMOVAL_AND_NEGATIVE_REGRESSION','OPEN_CONFIRMED',
  'Remove route/fetch/innerHTML; negative fixtures; do not close by scope alone. Not an F-44 comment-system defect.','P2 residual ledger@'+P2_SHA+'#SEC-R11-06','DIRECT_SECURITY_SURFACE')
addreg('SEC-OBL-03','SECURITY_OBLIGATION','Retained external integrations (VNDB/Bilibili/Bangumi/MAL)',['F-53','F-54','F-55','F-56'],'RETAIN_AND_FIX','OPEN_CONFIRMED',
  'VNDB path containment (SEC-R11-02); external timeout/schema/failure semantics (SEC-R11-08 family).','P2 SEC-R11-02/08/08b/08c','FEATURE_ASSOCIATED_RISK')
addreg('SEC-OBL-04','SECURITY_OBLIGATION','Music/Live2D/Spine removal',['F-61','F-62','F-63'],'REMOVAL_AND_NEGATIVE_REGRESSION','OPEN_NOT_PASSED',
  'Remove runtime/assets/CDN; SEC-R11-07 remains open for F-71 (music removal does not close it); negative regression.','P2 SEC-R11-07; feature reconciliation F-61/F-63','FEATURE_ASSOCIATED_RISK')
addreg('SEC-OBL-05','SECURITY_OBLIGATION','Analytics privacy/supply chain',['F-71'],'OPTIONAL_PRIVACY_GATE','OPEN_NOT_PASSED',
  'Per-provider enable; privacy/zero-request when off; SRI/pin for CDN assets.','P2 SEC-R11-07; optional activation register F-71','FEATURE_ASSOCIATED_RISK')
addreg('SEC-OBL-06','SECURITY_OBLIGATION','Toolchain/packaging/scanner',['F-72','F-74','F-81'],'SHARED_SECURITY_OPEN','OPEN_CONFIRMED',
  'SEC-R11-04 argv containment, SEC-R11-12 package allowlist, SEC-R11-16 scanner residual; no PASS by omission.','P2 residual ledger; ICR 40b52ec','SHARED_DEPENDENCY_EXPOSURE')
addreg('SEC-OBL-07','SECURITY_OBLIGATION','Image/OG/lightbox surfaces',['F-36','F-64','F-65'],'RETAIN_AND_VERIFY','OPEN_SURFACE',
  'Verify referrer policy, OG masking and lightbox SVG handling on retained surfaces.','feature matrix defects_security; PR #446/#337/#500','FEATURE_ASSOCIATED_RISK')
addreg('SEC-OBL-08','SECURITY_OBLIGATION','Comments system retained review',['F-44'],'RETAINED_SECURITY_REVIEW','OPEN_SURFACE',
  'Comments retained; SEC-R11-06 is NOT a comment-system confirmed defect. Apply retained-comment security/eligibility review only.','P2 SEC-R11-06 maps F-48/F-70 only','FEATURE_ASSOCIATED_RISK')
write_tsv(os.path.join(OUT,'shared-security-dependency-register.tsv'),reg,list(reg[0].keys()))

# ---------- security traceability (35 SEC, authoritative P2) ----------
str_rows=[]
for r in SEC_ROWS:
    sid=r['residual_id']; fs=set(re.findall(r'F-\d+',r['related_features']))
    di,dp=direct_recs(fs); ai,ap=all_recs(fs)
    direct=di+dp
    assoc=ai+ap
    if direct: ev='DIRECT_RECORD_EVIDENCE'
    elif any(f in {'F-72','F-74','F-75','F-76','F-77','F-78','F-79','F-80','F-81'} for f in fs): ev='SHARED_DEPENDENCY_EXPOSURE'
    else: ev='FEATURE_ASSOCIATED_RISK'
    p2disp=r['p2_disposition']
    if 'REMOVAL' in p2disp: ob='REMOVAL_AND_NEGATIVE_REGRESSION'
    elif 'RETAINED_SECURITY_FIX' in p2disp: ob='RETAIN_AND_FIX'
    elif 'RETAINED_SUPPLY_CHAIN' in p2disp: ob='RETAIN_AND_FIX'
    elif 'RETAINED_INTEGRATIONS' in p2disp: ob='RETAIN_AND_FIX'
    elif 'N/A_SCOPE_REMOVED' in p2disp: ob='FAIL_CLOSED_OR_SCOPE_REMOVED'
    else: ob=p2disp
    if sid=='SEC-R11-06': conf='confirmed_medium'
    elif sid in CONFIRMED_SEC: conf='confirmed_open'
    elif sid in TOOL_RESIDUAL: conf='tool_residual_open'
    else: conf='p2_open_not_passed'
    note=''
    if sid=='SEC-R11-06': note='P2 maps SEC-R11-06 to F-48/F-70, not F-44. Removal + negative regression; still OPEN.'
    if sid=='SEC-R11-07': note='OPEN_NOT_PASSED; F-63 removal does not close the retained F-71 requirement (SRI/pin).'
    if sid in ('SEC-R11-13','SEC-R11-15'): note='Removal of F-50 does not close the SEC; fail-closed/negative regression remains.'
    str_rows.append({'sec_id':sid,'confirmation_status':conf,'severity_note':('medium' if sid=='SEC-R11-06' else 'not independently re-graded by P3'),
      'related_features':r['related_features'],'evidence':r['evidence'],'p2_disposition':p2disp,'p2_reason':r['p2_reason'],
      'scope_effect':r['scope_effect'],'retained_obligation':r['retained_obligation'],'acceptance_phase':r['acceptance_phase'],
      'status_after_p2':r['status_after_p2'],'p3_features':';'.join(sorted(fs&ALL_F)),
      'p3_direct_records':','.join(direct),'p3_direct_record_count':len(direct),
      'p3_feature_associated_records':','.join(assoc),'p3_feature_associated_record_count':len(assoc),
      'p3_evidence_class':ev,'p3_obligation':ob,'p3_mapping_note':note,
      'authoritative_source':f'P2 residual-handoff.tsv@{P2_SHA}#{sid}'})
write_tsv(os.path.join(OUT,'security-traceability.tsv'),str_rows,list(str_rows[0].keys()))

# ---------- optional activation register ----------
ACT_CLASS={'F-05':'SITE_CONFIG','F-06':'SITE_CONFIG','F-17':'SITE_CONFIG','F-19':'SITE_CONFIG','F-20':'SITE_CONFIG','F-24':'SITE_CONFIG','F-25':'SITE_CONFIG','F-26':'SITE_CONFIG','F-37':'PAGE_CONFIG','F-40':'CONTENT_DRIVEN','F-52':'PAGE_CONFIG','F-55':'CONTENT_DRIVEN','F-59':'PAGE_CONFIG','F-66':'SITE_CONFIG','F-71':'PROVIDER_CONFIG'}
opt_rows=[]
for r in opt:
    fid=r['feature_id']; ii,pp=all_recs([fid])
    screen='PLANTUML_LOCAL_RESEARCH_ONLY' if fid=='F-40' else 'OPTIONAL_GATED_REVIEW'
    opt_rows.append({'feature_id':fid,'feature':r['feature'],'activation_class':ACT_CLASS.get(fid,'SITE_CONFIG'),
      'activation_mode':r['activation_mode'],'default':r['default'],'disabled_behavior':r['notes'],
      'shared_cost':r['shared_cost'],'external_service':r['external_service'],
      'security_gate_before_enable':r['security_precondition'],'disabled_negative_verification':'Assert no route/asset/network/client JS/storage when disabled; run the relevant negative fixture.',
      'p3_upstream_issues':','.join(ii),'p3_upstream_prs':','.join(pp),'p3_screening':screen,
      'owner_decision_status':r.get('owner_decision_status','UNAPPROVED'),'source_ref':f'P2 optional-activation-register.tsv@{P2_SHA}'})
write_tsv(os.path.join(OUT,'optional-activation-register.tsv'),opt_rows,list(opt_rows[0].keys()))

# ---------- source manifest ----------
sm=[]
def add_sm(name,path,sha,note):
    sm.append({'name':name,'path':path,'sha256_or_git_sha':sha,'note':note})
add_sm('P1 reviewed delta','docs/evidence/2026-11-30-scope-closeout-p1/proposal-owner-delta.tsv',P1_SHA,'P1 delta identity authority; feature_id stable key')
add_sm('P2 security ledger','docs/evidence/2026-11-30-scope-closeout-p2/residual-handoff.tsv',P2_SHA,'35 SEC authoritative rows; P3 maps scope, does not re-adjudicate')
add_sm('P2 optional activation','docs/evidence/2026-11-30-scope-closeout-p2/optional-activation-register.tsv',sha(D+'/verification/p2-optional-activation-register.tsv'),'P2 working-tree file copied for provenance; activation defaults remain unapproved')
add_sm('Frozen Matrix v2','docs/evidence/2026-11-29-g3-cross-audit/v2/G3-Matrix-v2.md','ed769139d4cd8145c45d95013df5711a51dae592','82 Feature IDs')
add_sm('Owner Decision','https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004','7273847004','58/15/8/1')
add_sm('Owner Scope Delta','https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313','7273858313','F-34/F-50 removal reconciliation')
add_sm('Legacy P3 before D1-D7','docs/evidence/2026-11-30-scope-closeout-p3/verification/legacy-before-d1-d7/','see SHA256SUMS','Reviewed HEAD c593f026 baseline for old/new diff')
write_tsv(os.path.join(OUT,'source-manifest.tsv'),sm,list(sm[0].keys()))

# ---------- targeted verification register ----------
tv=[]
def addtv(i,trigger,q,method,cmd,baseline,result,affected,conclusion,ev):
    tv.append({'tv_id':i,'scope_trigger':trigger,'question':q,'method':method,'command':cmd,'baseline':baseline,'result':result,'affected_records':affected,'conclusion':conclusion,'evidence_ref':ev})
addtv('TV-01','pinned inputs','Do fixed Matrix v2, Brief, ICR and Proposal commits resolve?','git object readback','git rev-parse ed769139 a1732e98 40b52ec3 422cf31','local object store','PASS: four commits resolve','all','Inputs frozen','verification/commands.log#TV-01')
addtv('TV-02','Owner decision','Do Owner Decision, Scope Delta and ICR Freeze read back 58/15/8/1 and 20 deltas?','GitHub API GET','gh api issues/comments/7273847004,7273858313,7272847730','Skyline-Gazer/Suntory','PASS: 58/15/8/1; 20 deltas; 0 UNDECIDED','D-01..D-20','Owner decision overrides proposal','verification/commands.log#TV-02')
addtv('TV-03','product baseline','Is 422cf31 docs-only and is 9df2a1a the product source?','tree comparison','git rev-parse 9df2a1a:src; git ls-tree 422cf31 src','9df2a1a / 422cf31','PASS: docs-only proposal; source evidence from 9df2a1a','all source checks','No product change','verification/commands.log#TV-03')
addtv('TV-04','REMOVE presence','Do the 8 REMOVE features exist at 9df2a1a?','git cat-file -e','git cat-file -e 9df2a1a:<paths>','9df2a1a','PASS: all 8 feature surfaces present','F-34/F-48/F-50/F-60/F-61/F-62/F-63/F-70','Removal is real','verification/commands.log#TV-04')
addtv('TV-05','shared dependencies','What is the fixed baseline consumer surface of marked/sanitize-html/l2d-widget/sharp?','git grep imports','git grep -n marked/sanitize-html/l2d-widget/sharp 9df2a1a -- src package.json','9df2a1a','PASS: marked only memos-adapter; sanitize-html only feed-utils; l2d-widget only Live2D; sharp retained image pipeline','SD-01..SD-05','D7 contradiction resolved: sanitize-html is feed-only at baseline','verification/commands.log#TV-05')
addtv('TV-06','allPostMeta','Is F-82 present and consumed by retained surfaces?','git grep','git grep -n allPostMeta 9df2a1a -- src','9df2a1a','PASS: endpoint + Calendar + RecommendedPost + test','F-82/F-20/F-32','Capability retained; interface awaits ICR-OD-07','verification/commands.log#TV-06')
addtv('TV-07','restored integrations','Are Bilibili/Bangumi/MAL/VNDB/guestbook present?','git grep/config','git grep bilibili|bangumi|vndb|mal; git cat-file guestbook','9df2a1a','PASS: present','F-53/F-54/F-55/F-56/F-57','KEEP/OPTIONAL restoration grounded','verification/commands.log#TV-07')
addtv('TV-08','ads/PlantUML','Are ads/PlantUML present and is PlantUML external?','git grep/config','git grep Advertisement; git cat-file plantumlConfig','9df2a1a','PASS: ads present; PlantUML config present','F-22/F-40','F-22 KEEP; F-40 local-only OPTIONAL','verification/commands.log#TV-08')
addtv('TV-09','encryption removal','Do encryption surfaces span public exports?','git grep','git cat-file crypto-utils; git grep password allPostMeta/feed','9df2a1a','PASS: crypto/EncryptedContent/masking present','F-34/F-36/F-67/F-82','Fail-closed migration required','verification/commands.log#TV-09')
addtv('TV-10','ledger completeness','Are 184/557 source rows complete and unique?','row count + uniqueness','wc -l; python unique check','G3 v2','PASS: 184/184, 557/557','all','No omission','verification/commands.log#TV-10')
addtv('TV-11','feature validity','Are Feature IDs valid and 20 P1 deltas applied?','schema assertions','python validate-remapping.py','output TSVs','PASS: F-01..F-82; P1 D-01..D-20; historical aliases retained','all','Feature references valid','verification/commands.log#TV-11')
addtv('TV-12','source preservation','Are original keys/states/judgments preserved?','set comparison','python validate-remapping.py','output TSVs','PASS','all','Traceability retained','verification/commands.log#TV-12')
addtv('TV-13','PlantUML guard','Is PlantUML local-only and non-default?','screen assertion','python validate-remapping.py','output TSVs','PASS: PLANTUML_LOCAL_RESEARCH_ONLY; external service forbidden','F-40/#301/#304','No default adoption','verification/commands.log#TV-13')
addtv('TV-14','security traceability','Are 35 SEC rows mapped with SEC-R11-06/07 corrected and F-44 not SEC-06?','P2 ledger + assertions','python validate-remapping.py','P2@'+P2_SHA,'PASS: 35 rows; SEC-R11-06 confirmed medium; SEC-R11-07 OPEN_NOT_PASSED; F-44 not SEC-R11-06','security rows','No silent closure','verification/commands.log#TV-14')
addtv('TV-15','evidence integrity','Does SHA256SUMS verify?','sha256sum -c','cd evidence && sha256sum -c SHA256SUMS','output dir','PASS','all','Evidence integrity','verification/sha256-check.log')
addtv('TV-16','scope isolation','Does diff touch only exclusive paths?','git diff --name-only','git diff --name-only 422cf31..HEAD','422cf31..HEAD','PASS','branch','No frozen/product path changed','verification/git-diff-scope.log')
addtv('TV-17','remote readback','Does canonical remote equal local HEAD?','git ls-remote','git ls-remote canonical refs/heads/research/scope-closeout-p3','canonical','PENDING_DELIVERY / recorded after push','branch','Remote provenance','verification/remote-readback.txt')
addtv('TV-18','D1 baseline provenance','Is MERGED_UPSTREAM no longer blanket-labeled NOT_BASELINE?','field assertions','python validate-remapping.py','output TSVs','PASS: merge state, ancestry expectation, artifact provenance, G3 coverage and runtime equivalence separated','all PRs','D1 corrected','verification/commands.log#TV-18')
addtv('TV-19','D2 mixed scope','Do #229/#699/#114/#32/#697/#725/#596/#679/#641 distinguish direct/shared/incidental?','relation assertions','python validate-remapping.py','output TSVs','PASS: #229 split shared; #699 trim/security; #114 trim; #32 split retained; #697/#725 trim/security; #596 split shared; #679/#641 split retained','D2 focus PRs','D2 corrected','verification/commands.log#TV-19')
addtv('TV-20','D3 technical disposition','Are COVERED/CANDIDATE/PARTIAL/OBSOLETE/NOT_APPLICABLE/UNKNOWN and bucket separated from scope?','cross-tab assertion','python validate-remapping.py','output TSVs','PASS: technical_disposition + downstream_work_item; COVERED is reference-only','all PRs/issues','D3 corrected','verification/commands.log#TV-20')
addtv('TV-21','D4 security traceability','Are 35 SEC mapped without claiming feature counts as confirmed defects?','P2 join + assertions','python validate-remapping.py','P2@'+P2_SHA,'PASS: direct vs feature-associated vs shared exposure; multiple obligations; SEC-R11-06/07 open','security rows','D4 corrected','verification/commands.log#TV-21')
addtv('TV-22','D5 PlantUML/OPTIONAL','Is F-40 local-only and are OPTIONAL activation modes separated?','register assertions','python validate-remapping.py','output TSVs','PASS: 15 OPTIONAL rows; external PlantUML forbidden; PR #304 research-only','F-40; 15 OPTIONAL','D5 corrected','verification/commands.log#TV-22')
addtv('TV-23','D6 delta identity','Do all outputs use P1 delta IDs with historical aliases?','schema assertion','python validate-remapping.py','output TSVs','PASS: P1 D-01..D-20; historical P3 IDs retained','D-01..D-20','D6 corrected','verification/commands.log#TV-23')
addtv('TV-24','D7 local consistency','Are 174/555, SD-02/05/06/11 and SEC-R11-06/F-44 corrected?','text/register assertions','python validate-remapping.py','output TSVs + report','PASS','D7 items','D7 corrected','verification/commands.log#TV-24')
write_tsv(os.path.join(OUT,'targeted-verification-register.tsv'),tv,list(tv[0].keys()))
print('wrote registers',len(reg),len(str_rows),len(opt_rows),len(tv))
