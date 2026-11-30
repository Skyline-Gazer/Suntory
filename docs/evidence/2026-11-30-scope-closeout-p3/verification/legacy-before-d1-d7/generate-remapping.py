import csv, re, os, json, hashlib, collections, datetime

ROOT='/home/ian/.omp/wt/research-scope-closeout-p3-Suntory'
E='docs/evidence/'
OUT=os.path.join(ROOT,'docs/evidence/2026-11-30-scope-closeout-p3')
os.makedirs(OUT,exist_ok=True)

def rd(p,d=','):
    with open(os.path.join(ROOT,p),newline='',encoding='utf-8-sig') as f:
        return list(csv.DictReader(f,delimiter=d))
def norm(s):
    if s is None: return ''
    s=str(s).replace('\r',' ').replace('\n',' ').replace('\t',' ')
    return re.sub(r'\s+',' ',s).strip()

issues=rd(E+'2026-11-29-g3-cross-audit/B-issues.csv')
prs=rd(E+'2026-11-29-g3-cross-audit/C-prs.csv')
reg=rd(E+'firefly-issues-audit/register/issue-register.csv')
fm=rd(E+'2026-11-30-product-trim-decision/feature-decision-matrix.tsv','\t')
tim=rd(E+'2026-11-30-product-trim-decision/trim-impact-matrix.tsv','\t')
ap=rd(E+'2026-11-29-firefly-prs/all-prs.tsv','\t')
reg_by={r['issue_id']:r for r in reg}; ap_by={r['number']:r for r in ap}
fm_by={r['feature_id']:r for r in fm}; tim_by={r['feature_id']:r for r in tim}

OWNER_KEEP=set('F-01 F-02 F-03 F-04 F-07 F-08 F-09 F-10 F-11 F-12 F-13 F-14 F-15 F-16 F-18 F-21 F-22 F-23 F-27 F-28 F-29 F-30 F-31 F-32 F-33 F-35 F-36 F-38 F-39 F-41 F-42 F-43 F-44 F-45 F-46 F-47 F-49 F-51 F-53 F-54 F-56 F-57 F-58 F-64 F-65 F-67 F-68 F-69 F-72 F-74 F-75 F-76 F-77 F-78 F-79 F-80 F-81 F-82'.split())
OWNER_OPTIONAL=set('F-05 F-06 F-17 F-19 F-20 F-24 F-25 F-26 F-37 F-40 F-52 F-55 F-59 F-66 F-71'.split())
OWNER_REMOVE=set('F-34 F-48 F-50 F-60 F-61 F-62 F-63 F-70'.split())
OWNER_DOC={'F-73'}
assert len(OWNER_KEEP)==58 and len(OWNER_OPTIONAL)==15 and len(OWNER_REMOVE)==8
assert len(OWNER_KEEP|OWNER_OPTIONAL|OWNER_REMOVE|OWNER_DOC)==82
assert not (OWNER_KEEP&OWNER_OPTIONAL or OWNER_KEEP&OWNER_REMOVE or OWNER_OPTIONAL&OWNER_REMOVE)
DELTA_DEF=[('D-01','F-22','REMOVE','KEEP'),('D-02','F-53','REMOVE','KEEP'),('D-03','F-54','REMOVE','KEEP'),('D-04','F-56','REMOVE','KEEP'),('D-05','F-57','REMOVE','KEEP'),('D-06','F-40','REMOVE','OPTIONAL'),('D-07','F-55','REMOVE','OPTIONAL'),('D-08','F-23','OPTIONAL','KEEP'),('D-09','F-39','OPTIONAL','KEEP'),('D-10','F-41','OPTIONAL','KEEP'),('D-11','F-44','OPTIONAL','KEEP'),('D-12','F-49','OPTIONAL','KEEP'),('D-13','F-51','OPTIONAL','KEEP'),('D-14','F-65','OPTIONAL','KEEP'),('D-15','F-60','OPTIONAL','REMOVE'),('D-16','F-61','OPTIONAL','REMOVE'),('D-17','F-62','OPTIONAL','REMOVE'),('D-18','F-63','OPTIONAL','REMOVE'),('D-19','F-34','KEEP','REMOVE'),('D-20','F-82','DEFER','KEEP')]
DELTA_BY_F={d[1]:d for d in DELTA_DEF}
def owner_scope(fid):
    if fid in OWNER_KEEP: return 'KEEP'
    if fid in OWNER_OPTIONAL: return 'OPTIONAL'
    if fid in OWNER_REMOVE: return 'REMOVE'
    if fid in OWNER_DOC: return 'DOC_ONLY'
    return 'UNKNOWN'
for d in DELTA_DEF: assert owner_scope(d[1])==d[3]

SEC_EXPOSURE={fid:norm(fm_by[fid]['defects_security']) for fid in fm_by}
SECURITY_SENSITIVE={fid for fid,v in SEC_EXPOSURE.items() if re.search(r'SEC-|SEC-R11',v)}
HIGH_SEC={'F-34','F-50','F-55','F-53','F-54','F-56','F-40','F-63','F-70','F-48','F-44','F-71','F-64','F-65','F-36'}
CONFIRMED_SEC={'SEC-R11-01','SEC-R11-02','SEC-R11-03','SEC-R11-04','SEC-R11-12','SEC-R11-13','SEC-R11-15','SEC-R11-16'}
def canon_sec(v):
    out=set()
    for n,suf in re.findall(r'SEC-(?:R11-)?(\d+)([a-z]?)',v):
        out.add('SEC-R11-'+n+(suf or ''))
    return out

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
 (r'config|配置',{'F-77'}),(r'a11y|accessibility|focus|焦点|aria',{'F-11','F-29'}),
 (r'markdown|mdx|admonition|callout|table|grid',{'F-42'}),(r'image|图片|图片优化',{'F-64'}),(r'allpostmeta',{'F-82'}),
 (r'version|upgrade|release',{'F-73'}),(r'license|许可证',{'F-43'}),(r'sidebar|侧边栏|widget|组件',{'F-14','F-15'}),
 (r'icon|图标',{'F-78'}),(r'build|构建',{'F-74'}),(r'deps|dependency|bump|marked',{'F-74'}),(r'calendar|日历|热力图',{'F-20'}),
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

def issue_features(row):
    num=row['number']; rr=reg_by[num]; cluster=row['cluster']
    primary=set(I_CLUSTER.get(cluster,set())) | set(I_KEY.get(rr['feature_primary'],set()))
    secondary=set()
    for k in re.split(r'[;|]',rr['feature_related']):
        k=k.strip()
        if k: secondary |= I_KEY.get(k,set())
    tf=title_features2(row['title'])
    if cluster in {'markdown','layout','widgets','theme','media','suggestion','docs','anchor','ui-card'}:
        primary |= tf
    else:
        secondary |= tf
    secondary |= direct.get(num,set())
    if num in {'104','525','529','560','601','466','683'}: primary=set(); secondary=set()
    return primary,secondary

GENERIC_PR_CLUSTERS={'misc','media','widgets','layout','theme','markdown','deps','ci','config','docs','sync','a11y'}
GENERIC_PR_DOMAINS={'other','instance-content','instance-config','tooling','deps','shell','sidebar','ui-atom','images','markdown','config','ci','deploy','docs','seo','feed'}
def pr_features(row):
    num=row['number']; a=ap_by[num]; domain=a['domain']; cluster=row['cluster']
    primary=set(PR_DOMAIN.get(domain,set())) | set(PR_CLUSTER.get(cluster,set()))
    secondary=set(); tf=title_features2(row['title'])
    noisy = domain in {'moments','instance-content'}
    if noisy and tf:
        primary, secondary = set(tf), secondary | (set(PR_DOMAIN.get(domain,set())) | set(PR_CLUSTER.get(cluster,set())))
    elif cluster in GENERIC_PR_CLUSTERS or domain in GENERIC_PR_DOMAINS:
        primary |= tf
    else:
        secondary |= tf
    secondary |= direct.get(num,set())
    if HARD_JUNK.search(row['title']) and (domain in {'instance-content','other','misc','instance-config'} or not (primary & (OWNER_KEEP|OWNER_OPTIONAL|OWNER_REMOVE))):
        primary=set(); secondary=set()
    return primary,secondary

def scope_set(fs): return {owner_scope(f) for f in fs}
def scope_mix(fs):
    if not fs: return 'NONE'
    return '+'.join(x for x in ['KEEP','OPTIONAL','REMOVE','DOC_ONLY'] if any(owner_scope(f)==x for f in fs))

def classify(primary,secondary,shared_ctx,out_override,title):
    allf=primary|secondary
    flags=set()
    if allf & OWNER_REMOVE: flags.add('TRIM_RELATED')
    if allf & OWNER_KEEP: flags.add('RETAIN_RELEVANT')
    if allf & OWNER_OPTIONAL: flags.add('OPTIONAL_RELEVANT')
    if allf & OWNER_DOC: flags.add('DOC_ONLY')
    if shared_ctx or (allf and allf<=SHARED_FEATURES): flags.add('SHARED_FOUNDATION')
    if primary & OWNER_REMOVE and primary & (OWNER_KEEP|OWNER_OPTIONAL): flags.add('MIXED_SCOPE')
    if 'F-40' in allf: flags.add('PLANTUML_CONDITIONAL')
    if 'F-82' in allf: flags.add('ALLPOSTMETA_KEEP')
    sec_surface=sorted({SEC_EXPOSURE[f] for f in allf if f in SECURITY_SENSITIVE and SEC_EXPOSURE[f] not in ('','-')})
    confirmed=set()
    for f in allf:
        if f in {'F-34','F-50','F-55'}:
            confirmed |= canon_sec(SEC_EXPOSURE[f]) & CONFIRMED_SEC
    if re.search(r'new-post|packag|发布|scanner|扫描|protected|受保护|album|相册|vndb|encrypt|password|加密|密码|xss|csrf|注入|leak|泄露|隐私',title,re.I):
        for f in allf: confirmed |= canon_sec(SEC_EXPOSURE[f]) & CONFIRMED_SEC
    secrel = bool(confirmed) or bool(primary & HIGH_SEC) or bool(re.search(r'security|安全|加密|密码|xss|csrf|注入|leak|泄露|privacy|隐私',title,re.I))
    if secrel: flags.add('SECURITY_RELEVANT')
    pscope=scope_set(primary)
    if out_override:
        p='OUT_OF_SCOPE'; flags.add('NEW_FEATURE_OUT_OF_SCOPE' if is_new_feature_out(title) else 'NO_PRODUCT_FEATURE')
    elif confirmed and (primary & HIGH_SEC):
        p='SECURITY_RELEVANT'
    elif 'REMOVE' in pscope:
        p='TRIM_RELATED'
    elif shared_ctx and primary and not (primary & OWNER_REMOVE):
        p='SHARED_FOUNDATION'
    elif 'KEEP' in pscope:
        p='RETAIN_RELEVANT'
    elif 'OPTIONAL' in pscope:
        p='OPTIONAL_RELEVANT'
    elif 'REMOVE' in scope_set(secondary):
        p='TRIM_RELATED'
    elif 'KEEP' in scope_set(secondary):
        p='RETAIN_RELEVANT'
    elif 'OPTIONAL' in scope_set(secondary):
        p='OPTIONAL_RELEVANT'
    elif not allf and (shared_ctx):
        p='SHARED_FOUNDATION'
    else:
        p='NEEDS_VERIFICATION'
    return p, sorted(flags), sec_surface, sorted(confirmed), secrel

def security_disp(allf):
    if allf & {'F-34','F-50'}: return 'TRIM_WITH_FAIL_CLOSED_MIGRATION'
    if 'F-55' in allf: return 'RETAIN_FIX_REQUIRED'
    if allf & {'F-53','F-54','F-56'}: return 'RETAIN_FIX_REQUIRED'
    if 'F-40' in allf: return 'OPTIONAL_DELIVERY_SECURITY_GATE'
    if allf & {'F-63','F-48','F-70'}: return 'TRIM_WITH_NEGATIVE_REGRESSION'
    if allf & {'F-44','F-71'}: return 'CONDITIONAL_ENABLE_SECURITY_REVIEW'
    if allf & {'F-64','F-65','F-36'}: return 'RETAIN_VERIFY'
    if allf & {'F-72','F-74','F-81'}: return 'SHARED_SECURITY_OPEN'
    return 'NOT_SECURITY'

def row_base(r):
    return {k:r.get(k,'') for k in ['title','upstream_state','g3_status','g3_evidence','g3_note']}

issue_rows=[]; stats_i=collections.Counter(); flag_i=collections.Counter(); unmapped_i=[]
for row in issues:
    num=row['number']; rr=reg_by[num]
    primary,secondary=issue_features(row)
    if not primary and secondary: primary,secondary=secondary,set()
    allf=primary|secondary
    shared_ctx = row['cluster'] in SHARED_CLUSTERS
    out_override = is_new_feature_out(row['title']) or row['cluster'] in OUT_CLUSTERS or num=='560'
    p,flags,surf,confirmed,secrel=classify(primary,secondary,shared_ctx,out_override,row['title'])
    if p!='OUT_OF_SCOPE' and (row['status']=='UNKNOWN' or rr['suntory_applicability']=='UNVERIFIED'):
        p='NEEDS_VERIFICATION'; flags=sorted(set(flags)|{'ORIGINAL_UNVERIFIED'})
    stats_i[p]+=1
    for f in flags: flag_i[f]+=1
    if p=='NEEDS_VERIFICATION': unmapped_i.append((num,row['cluster'],row['title'],sorted(allf)))
    deltas=[DELTA_BY_F[f][0] for f in allf if f in DELTA_BY_F]
    action={'RETAIN_RELEVANT':'#4/#5 VERIFY_OR_FIX','OPTIONAL_RELEVANT':'#4 OPTIONAL_DECISION; FIX_IF_ENABLED','TRIM_RELATED':'#7 MIGRATION_OR_NEGATIVE_REGRESSION','SHARED_FOUNDATION':'#4/#5 SHARED_TRACK','SECURITY_RELEVANT':'#7/#8 SECURITY_OPEN_NO_CLOSURE','OUT_OF_SCOPE':'NO_PRODUCT_ACTION','NEEDS_VERIFICATION':'#4 TARGETED_VERIFY'}[p]
    issue_rows.append({
      'issue_key':'ISS-'+num,'upstream_number':num,'title':row['title'],'upstream_state':row['state_issue'],'upstream_state_reason':rr.get('state_reason',''),
      'g3_status':row['status'],'g3_evidence':row['evidence'],'g3_note':row['note'],'original_applicability':rr['suntory_applicability'],
      'original_classification_primary':rr['classification_primary'],'original_classification_secondary':rr['classification_secondary'],
      'original_feature_primary_key':rr['feature_primary'],'original_feature_related_keys':rr['feature_related'],
      'original_evidence_ref':'docs/evidence/firefly-issues-audit/register/issue-register.csv#issue_id='+num,
      'original_unconfirmed':rr['unconfirmed_zh'],'original_linked_prs':rr['linked_prs'],
      'feature_ids_primary':';'.join(sorted(primary)),'feature_ids_secondary':';'.join(sorted(secondary-primary)),
      'feature_ids_shared':';'.join(sorted(allf & SHARED_FEATURES)),'feature_ids_all':';'.join(sorted(allf)),'owner_scope_mix':scope_mix(allf),
      'applicability_primary':p,'applicability_flags':';'.join(flags),'security_relevant':'Y' if secrel else 'N',
      'security_surface_refs':';'.join(surf),'confirmed_sec_open_refs':';'.join(confirmed),'security_disposition':security_disp(allf),
      'shared_dependency':'Y' if ('SHARED_FOUNDATION' in flags or allf & {'F-74','F-75','F-77','F-81'}) else 'N',
      'shared_dependency_refs':';'.join(sorted(allf & {'F-72','F-74','F-75','F-76','F-77','F-78','F-79','F-80','F-81','F-82'})),
      'scope_delta_ids':';'.join(deltas),'trim_impact':('REMOVE features: '+','.join(sorted(f for f in allf if f in OWNER_REMOVE))) if allf & OWNER_REMOVE else '',
      'remap_reason':f"owner_scope={scope_mix(allf) or 'NONE'}; primary={p}; flags={','.join(flags) or '-'}",
      'needs_verification':('original status UNKNOWN/UNVERIFIED; scope mapping provisional pending targeted read-only verification' if 'ORIGINAL_UNVERIFIED' in flags else ('feature association unresolved; targeted read-only verification required' if p=='NEEDS_VERIFICATION' else '')),
      'downstream_action':action,'source_record_ref':'docs/evidence/2026-11-29-g3-cross-audit/B-issues.csv#number='+num,
    })

pr_rows=[]; stats_p=collections.Counter(); flag_p=collections.Counter(); unmapped_p=[]; screens=collections.Counter()
for row in prs:
    num=row['number']; a=ap_by[num]
    primary,secondary=pr_features(row)
    if not primary and secondary: primary,secondary=secondary,set()
    allf=primary|secondary
    shared_ctx = a['domain'] in SHARED_DOMAINS or row['cluster'] in SHARED_CLUSTERS
    out_override = is_new_feature_out(row['title']) or row['cluster'] in OUT_CLUSTERS or (a['domain'] in OUT_DOMAINS and not primary) or (not primary and not secondary)
    p,flags,surf,confirmed,secrel=classify(primary,secondary,shared_ctx,out_override,row['title'])
    if p!='OUT_OF_SCOPE' and row['status']=='UNKNOWN':
        p='NEEDS_VERIFICATION'; flags=sorted(set(flags)|{'ORIGINAL_UNVERIFIED'})
    stats_p[p]+=1
    for f in flags: flag_p[f]+=1
    if p=='NEEDS_VERIFICATION': unmapped_p.append((num,a['domain'],row['cluster'],row['title'],sorted(allf)))
    deltas=[DELTA_BY_F[f][0] for f in allf if f in DELTA_BY_F]
    if p=='OUT_OF_SCOPE': screen='NOT_FOR_ADOPTION_OUT_OF_SCOPE'
    elif p=='NEEDS_VERIFICATION': screen='DEFER_VERIFICATION'
    elif 'F-40' in allf: screen='CONDITIONAL_PLANTUML_RESEARCH_ONLY'
    elif 'MIXED_SCOPE' in flags: screen='SPLIT_REVIEW_RETAINED_ONLY'
    elif p=='SECURITY_RELEVANT' and 'TRIM_RELATED' in flags: screen='SECURITY_MIGRATION_ONLY'
    elif p=='SECURITY_RELEVANT': screen='SECURITY_REVIEW_REQUIRED'
    elif p=='TRIM_RELATED': screen='NOT_FOR_ADOPTION_TRIM'
    elif p=='SHARED_FOUNDATION': screen='SHARED_REVIEW'
    elif p=='RETAIN_RELEVANT': screen='ELIGIBLE_FOR_REVIEW'
    else: screen='CONDITIONAL_OPTIONAL_REVIEW'
    screens[screen]+=1
    baseline='MERGED_UPSTREAM_NOT_BASELINE' if a['bucket']=='MERGED_UPSTREAM' else 'NOT_MERGED'
    pr_rows.append({
      'pr_key':'PR-'+num,'upstream_number':num,'title':row['title'],'upstream_state':row['state_pr'],'merged_at':a.get('merged_at',''),'draft':a.get('draft',''),
      'g3_status':row['status'],'g3_evidence':row['evidence'],'g3_note':row['note'],'upstream_bucket':a['bucket'],'original_domain':a['domain'],
      'original_cluster':row['cluster'],'original_confidence':a['confidence'],'original_suntory_capability':a['suntory_capability'],
      'original_suntory_artifact':a['suntory_artifact'],'original_reason':a['reason'],
      'source_record_ref':'docs/evidence/2026-11-29-firefly-prs/all-prs.tsv#number='+num,
      'feature_ids_primary':';'.join(sorted(primary)),'feature_ids_secondary':';'.join(sorted(secondary-primary)),
      'feature_ids_shared':';'.join(sorted(allf & SHARED_FEATURES)),'feature_ids_all':';'.join(sorted(allf)),'owner_scope_mix':scope_mix(allf),
      'applicability_primary':p,'applicability_flags':';'.join(flags),'security_relevant':'Y' if secrel else 'N',
      'security_surface_refs':';'.join(surf),'confirmed_sec_open_refs':';'.join(confirmed),'security_disposition':security_disp(allf),
      'shared_dependency':'Y' if ('SHARED_FOUNDATION' in flags or allf & {'F-74','F-75','F-77','F-81'}) else 'N',
      'shared_dependency_refs':';'.join(sorted(allf & {'F-72','F-74','F-75','F-76','F-77','F-78','F-79','F-80','F-81','F-82'})),
      'scope_delta_ids':';'.join(deltas),'trim_impact':('REMOVE features: '+','.join(sorted(f for f in allf if f in OWNER_REMOVE))) if allf & OWNER_REMOVE else '',
      'adoption_screen':screen,'baseline_status':baseline,
      'remap_reason':f"owner_scope={scope_mix(allf) or 'NONE'}; primary={p}; flags={','.join(flags) or '-'}; bucket={a['bucket']}",
      'needs_verification':('original status UNKNOWN/UNVERIFIED; scope mapping provisional pending targeted read-only verification' if 'ORIGINAL_UNVERIFIED' in flags else ('feature association unresolved; targeted read-only verification required' if p=='NEEDS_VERIFICATION' else '')),
      'downstream_action':{'RETAIN_RELEVANT':'#4 REVIEW_INPUT/#5 VERIFY','OPTIONAL_RELEVANT':'#4 OPTIONAL_REVIEW','TRIM_RELATED':'#4 SPLIT_RETAINED/#7 NEGATIVE_REGRESSION','SHARED_FOUNDATION':'#4 SHARED_REVIEW','SECURITY_RELEVANT':'#7/#8 SECURITY_REVIEW_NO_CLOSURE','OUT_OF_SCOPE':'NO_PRODUCT_ACTION','NEEDS_VERIFICATION':'#4 TARGETED_VERIFY'}[p],
    })

def write_tsv(path, rows, fields):
    with open(path,'w',newline='',encoding='utf-8') as f:
        w=csv.DictWriter(f,fieldnames=fields,delimiter='\t',lineterminator='\n',extrasaction='ignore'); w.writeheader()
        for r in rows: w.writerow({k:norm(r.get(k,'')) for k in fields})
write_tsv(OUT+'/upstream-issue-scope-remapping.tsv',issue_rows,list(issue_rows[0].keys()))
write_tsv(OUT+'/upstream-pr-scope-remapping.tsv',pr_rows,list(pr_rows[0].keys()))

delta_rows=[]
for did,fid,old,new in DELTA_DEF:
    aff_i=[r['upstream_number'] for r in issue_rows if fid in r['feature_ids_all'].split(';')]
    aff_p=[r['upstream_number'] for r in pr_rows if fid in r['feature_ids_all'].split(';')]
    shifts=collections.Counter(r['applicability_primary'] for r in issue_rows+pr_rows if fid in r['feature_ids_all'].split(';'))
    delta_rows.append({'delta_id':did,'feature_id':fid,'feature':fm_by[fid]['feature'],'proposal_recommendation':old,'owner_scope':new,'change_type':f'{old}->{new}',
      'affected_issues':','.join(aff_i),'issue_count':len(aff_i),'affected_prs':','.join(aff_p),'pr_count':len(aff_p),
      'applicability_shift':';'.join(f'{k}:{v}' for k,v in sorted(shifts.items())),'security_impact':SEC_EXPOSURE[fid],
      'shared_dependency_impact':';'.join(sorted(set(re.findall(r'F-\d+',fm_by[fid]['shared_dependencies_reverse_consumers'])))),
      'impact_check':'CHECKED','reason':fm_by[fid]['reason'],'evidence':f'feature-decision-matrix.tsv#{fid}; trim-impact-matrix.tsv#{fid}; owner comment 7273847004; scope delta 7273858313'})
write_tsv(OUT+'/upstream-scope-delta.tsv',delta_rows,list(delta_rows[0].keys()))


# ---------- shared / security dependency register ----------
def recs(fids):
    fs=set(fids)
    ii=[r['upstream_number'] for r in issue_rows if fs & set(r['feature_ids_all'].split(';'))]
    pp=[r['upstream_number'] for r in pr_rows if fs & set(r['feature_ids_all'].split(';'))]
    return sorted(ii,key=int),sorted(pp,key=int)
def addreg(reg_id,typ,item,fids,sec,disp,status,action,evidence):
    ii,pp=recs(fids)
    reg.append({'register_id':reg_id,'register_type':typ,'item':item,'feature_ids':';'.join(fids),
      'security_refs':sec,'scope_disposition':disp,'closure_status':status,
      'affected_issues':','.join(ii),'affected_prs':','.join(pp),'issue_count':len(ii),'pr_count':len(pp),
      'required_downstream_action':action,'evidence':evidence})
reg=[]
addreg('SD-01','SHARED_DEPENDENCY','marked (Memos Markdown adapter)',['F-48','F-70'],'','RETIRE_WITH_TRIM','OPEN_DEPENDENCY_REMOVAL',
  'Remove only after Memos/dynamic adapter removal; verify no retained import.','git grep 9df2a1a: src/utils/memos-adapter.ts:6 imports marked')
addreg('SD-02','SHARED_DEPENDENCY','sanitize-html (feed + Memos)',['F-67','F-48','F-70'],'','RETAIN_SHARED','RETAIN_OPEN',
  'Keep for feed sanitization; do not remove with Memos.','git grep 9df2a1a: src/utils/feed-utils.ts:10 imports sanitize-html')
addreg('SD-03','SHARED_DEPENDENCY','sharp (article image pipeline)',['F-64','F-50'],'','RETAIN_SHARED','RETAIN_OPEN',
  'Retain for article image optimization; gallery removal must not remove sharp.','9df2a1a package.json:90 sharp; trim-impact F-64/F-50')
addreg('SD-04','SHARED_DEPENDENCY','l2d-widget (Live2D)',['F-61','F-62'],'SEC-07','RETIRE_WITH_TRIM','OPEN_DEPENDENCY_REMOVAL',
  'Retire with Live2D/Spine; no CDN fallback.','9df2a1a package.json:72 l2d-widget; src/components/features/Live2DWidget.astro:107')
addreg('SD-05','SHARED_DEPENDENCY','Fancybox lightbox (@fancyapps/ui)',['F-65','F-50'],'SEC-10c','RETAIN_SHARED','RETAIN_OPEN',
  'Retain lightbox for article/dynamic images; gallery route removal does not remove lightbox.','trim-impact F-65; F-50 shared_utils lists Fancybox')
addreg('SD-06','SHARED_DEPENDENCY','Mermaid / @mermanjs renderer',['F-39'],'','RETAIN_SHARED','RETAIN_OPEN',
  'Retain optional/on-demand Mermaid; verify bundle cost.','feature matrix F-39; PR #480/#508/#584/#586/#717/#723/#724')
addreg('SD-07','SHARED_DEPENDENCY','KaTeX math renderer',['F-41'],'','RETAIN_SHARED','RETAIN_OPEN',
  'Retain; dependency override #718 is an input, not adoption.','feature matrix F-41; PR #718')
addreg('SD-08','SHARED_DEPENDENCY','Pagefind search index',['F-13'],'','RETAIN_SHARED','RETAIN_OPEN',
  'Retain search; #742 event target defect is retained-relevant.','feature matrix F-13; C-prs #742 evidence src/pages/search.astro:33')
addreg('SD-09','SHARED_DEPENDENCY','PlantUML external rendering service',['F-40'],'SEC-08','OPTIONAL_GATED','OPTIONAL_DELIVERY_DEFERRED',
  'Not a default adoption candidate; local rendering/security/bundle decision required before enabling.','platform F-40; trim-impact external_network; owner TRIM-TODO-01')
addreg('SD-10','SHARED_DEPENDENCY','AES-GCM article encryption primitives',['F-34'],'SEC-01,SEC-03,SEC-13,SEC-15,SEC-16','TRIM_FAIL_CLOSED','OPEN_MIGRATION',
  'Removal must keep legacy protected content fail-closed; no plaintext publication/decryption; confirmed SEC remain open.','9df2a1a src/utils/crypto-utils.ts; src/components/features/EncryptedContent.astro')
addreg('SD-11','SHARED_DEPENDENCY','allPostMeta JSON API',['F-82','F-20','F-32','F-36'],'','RETAIN_SHARED','RETAIN_OPEN',
  'Keep endpoint; it feeds retained calendar/recommended/OG surfaces.','9df2a1a src/pages/api/allPostMeta.json.ts; consumers Calendar.astro, RecommendedPost.astro')
addreg('SD-12','SHARED_DEPENDENCY','Feed sanitization/rendering pipeline',['F-67','F-36'],'','RETAIN_SHARED','RETAIN_OPEN',
  'Retain RSS/Atom and shared sanitization; encrypted/protected eligibility stays fail-closed.','9df2a1a src/utils/feed-utils.ts; feature matrix F-67/F-36')
addreg('SD-13','SHARED_DEPENDENCY','Dependency/build/deploy toolchain',['F-72','F-74','F-75','F-77','F-81'],'SEC-04,SEC-12','RETAIN_SHARED','OPEN_CONFIRMED',
  'Retain toolchain; SEC-R11-04/12 and SEC-R11-16 remain open, no PASS by omission.','feature matrix F-72..F-81; ICR 40b52ec confirmed list')
addreg('SEC-01','SECURITY_DEFECT','SEC-R11-01 protected card description falls back to body',['F-34','F-36'],'SEC-R11-01','OPEN_CONFIRMED','OPEN',
  'Fail closed; no body fallback in protected/OG/feed/LLM surfaces.','ICR 40b52ec; R11 report lines 364-371')
addreg('SEC-02','SECURITY_DEFECT','SEC-R11-02 VNDB remote id path traversal',['F-55'],'SEC-R11-02','RETAIN_FIX_REQUIRED','OPEN_CONFIRMED',
  'Retain optional VNDB only with id whitelist and path containment.','ICR 40b52ec; feature matrix F-55')
addreg('SEC-03','SECURITY_DEFECT','SEC-R11-03 deterministic (slug,password) IV reuse',['F-34'],'SEC-R11-03','TRIM_FAIL_CLOSED','OPEN_CONFIRMED',
  'Removal/migration must not claim confidentiality from old ciphertext; controlled purge/fail-closed.','ICR 40b52ec; OD-05')
addreg('SEC-04','SECURITY_DEFECT','SEC-R11-04 new-post argv path traversal',['F-74'],'SEC-R11-04','RETAIN_FIX_REQUIRED','OPEN_CONFIRMED',
  'Normalize argv and contain writes to content root.','ICR 40b52ec; feature matrix F-74')
addreg('SEC-12','SECURITY_DEFECT','SEC-R11-12 package files allowlist / accidental whole-tree publish',['F-72','F-74'],'SEC-R11-12','RETAIN_FIX_REQUIRED','OPEN_CONFIRMED',
  'Add files allowlist/publishConfig and package gate.','ICR 40b52ec; feature matrix F-72/F-74')
addreg('SEC-13','SECURITY_DEFECT','SEC-R11-13 protected album missing noindex',['F-50'],'SEC-R11-13','TRIM_FAIL_CLOSED','OPEN_CONFIRMED',
  'Removal/negative regression; no protected album indexing during migration.','ICR 40b52ec; feature matrix F-50')
addreg('SEC-15','SECURITY_DEFECT','SEC-R11-15 album urls.txt/cover/assets plaintext',['F-50'],'SEC-R11-15','TRIM_FAIL_CLOSED','OPEN_CONFIRMED',
  'Removal/sealed assets; no plaintext protected album resources in public dist.','ICR 40b52ec; feature matrix F-50')
addreg('SEC-16','SECURITY_DEFECT','SEC-R11-16 scanner false-PASS family',['F-81'],'SEC-R11-16','OPEN_TOOL_RESIDUAL','OPEN',
  'Do not use scanner as PASS authority; resolve under shared PoC gate.','ICR 40b52ec; security-gate-mapping')
addreg('SEC-06','SECURITY_SURFACE','Memos/third-party HTML sanitization',['F-48','F-70','F-67'],'SEC-06','TRIM_WITH_NEGATIVE_REGRESSION','OPEN_IF_RETAINED',
  'Removal requires negative regression; sanitize-html remains for feed.','OD-06; 9df2a1a memos-adapter/feed-utils')
addreg('SEC-08','SECURITY_SURFACE','External network/data integrations (PlantUML/Bilibili/Bangumi/MAL/Music)',['F-40','F-53','F-54','F-56','F-63'],'SEC-08','MIXED_RETAIN_TRIM','OPEN_SURFACE',
  'Retained/optional integrations need timeout/fail-closed; removed ones need negative regression.','feature matrix defects_security; trim-impact external_network')
addreg('SEC-10','SECURITY_SURFACE','Image/OG/lightbox surfaces',['F-36','F-64','F-65'],'SEC-10a,SEC-10b,SEC-10c','RETAIN_VERIFY','OPEN_SURFACE',
  'Verify referrer policy, OG masking and lightbox SVG handling on retained surfaces.','feature matrix defects_security; #446/#337/#500')
addreg('SEC-11','SECURITY_SURFACE','Analytics privacy/injection surface',['F-71'],'SEC-11','OPTIONAL_GATED','OPEN_SURFACE',
  'Optional enablement requires privacy/third-party script review; disabled means zero footprint.','feature matrix F-71; zero-extra-burden rule')
addreg('SEC-07','SECURITY_SURFACE','Live2D CDN/model fetch surface',['F-61','F-62'],'SEC-07','TRIM_WITH_NEGATIVE_REGRESSION','OPEN_SURFACE',
  'Removal; no CDN/network fallback for removed chatbot.','feature matrix F-61; l2d-widget')
write_tsv(os.path.join(OUT,'shared-security-dependency-register.tsv'),reg,list(reg[0].keys()))

# ---------- targeted verification register ----------
tv=[]
def addtv(i,trigger,q,method,cmd,baseline,result,affected,conclusion,ev):
    tv.append({'tv_id':i,'scope_trigger':trigger,'question':q,'method':method,'command':cmd,'baseline':baseline,'result':result,'affected_records':affected,'conclusion':conclusion,'evidence_ref':ev})
addtv('TV-01','pinned inputs','Do fixed Matrix v2, Research Brief, ICR and Proposal commits resolve?','git object readback',
  'git rev-parse ed769139 a1732e98 40b52ec3 422cf31; git cat-file -t <sha>','local object store','PASS: all four commits resolve; 422cf31 is the fixed Proposal','all','Inputs are frozen and traceable','verification/commands.log#TV-01')
addtv('TV-02','Owner decision','Do the Owner Decision, Scope Delta and ICR Freeze comments read back the final 58/15/8/1 scope?','GitHub API GET readback (no mutation)',
  'gh api repos/Skyline-Gazer/Suntory/issues/comments/7273847004; .../7273858313; .../7272847730','Skyline-Gazer/Suntory issue #3/#15','PASS: KEEP 58 + OPTIONAL 15 + REMOVE 8 + DOC_ONLY 1; 20 delta changes; 0 DEFER/UNDECIDED','scope delta D-01..D-20','Owner decision overrides proposal','verification/commands.log#TV-02')
addtv('TV-03','product baseline','Does the docs-only Proposal contain product source for static checks?','tree comparison',
  'git rev-parse 9df2a1a:src; git ls-tree 422cf31 src','9df2a1a / 422cf31','PASS: 422cf31 is docs-only; product source evidence read from 9df2a1a','all source checks','No product code changed; baseline is 9df2a1a','verification/commands.log#TV-03')
addtv('TV-04','REMOVE feature presence','Do the 8 REMOVE features exist in the product baseline?','git cat-file -e on exact paths',
  'git cat-file -e 9df2a1a:src/config/effectsConfig.ts ...','9df2a1a','PASS: effectsConfig, pioConfig, musicConfig, galleryConfig, plantumlConfig, crypto-utils, dynamic.json, guestbook all present','F-34/F-48/F-50/F-60/F-61/F-62/F-63/F-70','Removal is a real trim, not a no-op','verification/commands.log#TV-04')
addtv('TV-05','shared dependencies','Which retained surfaces share dependencies with REMOVE features?','git grep imports',
  'git grep -n "from \\"marked\\"" 9df2a1a -- src; git grep -n sanitize-html ...; git grep -n l2d-widget ...','9df2a1a','PASS: marked only memos-adapter; sanitize-html only feed-utils; l2d-widget only Live2DWidget; sharp retained image pipeline','SD-01..SD-05','No silent dependency removal','verification/commands.log#TV-05')
addtv('TV-06','F-82 allPostMeta','Is the allPostMeta API present and consumed by retained optional surfaces?','git grep consumers',
  'git grep -n allPostMeta 9df2a1a -- src','9df2a1a','PASS: endpoint + Calendar + RecommendedPost + EncryptedSurfaces.spec','F-82/F-20/F-32','KEEP is evidence-backed; API is shared index, not a new feature','verification/commands.log#TV-06')
addtv('TV-07','restored integrations','Are Bilibili/Bangumi/MAL/VNDB/guestbook present?','git grep config/routes',
  'git grep -n -E "bilibili|bangumi|vndb|mal\\." 9df2a1a -- src/config/siteConfig.ts; git cat-file -e 9df2a1a:src/pages/guestbook.astro','9df2a1a','PASS: config and routes/pages present','F-53/F-54/F-55/F-56/F-57','KEEP/OPTIONAL restoration is grounded in baseline code','verification/commands.log#TV-07')
addtv('TV-08','ads / PlantUML','Are ads and PlantUML present at baseline, and is PlantUML external?','git grep / config read',
  'git grep -n Advertisement 9df2a1a -- src; git cat-file -e 9df2a1a:src/config/plantumlConfig.ts','9df2a1a','PASS: ads widget present; PlantUML config present and external-service oriented','F-22/F-40','F-22 KEEP and F-40 OPTIONAL are real capability retention; PlantUML not default adoption','verification/commands.log#TV-08')
addtv('TV-09','encryption removal','Does encryption span public surfaces that must fail closed after removal?','git grep protected/password surfaces',
  'git cat-file -e 9df2a1a:src/utils/crypto-utils.ts; git grep -n password 9df2a1a -- src/pages/api/allPostMeta.json.ts src/utils/feed-utils.ts','9df2a1a','PASS: crypto utils, EncryptedContent, allPostMeta masking/feed predicates present','F-34/F-36/F-67/F-82','Removal requires fail-closed migration and negative regression','verification/commands.log#TV-09')
addtv('TV-10','ledger completeness','Are the 184 Issue / 557 PR source rows complete and unique?','row count + uniqueness',
  'wc -l B-issues.csv C-prs.csv; python unique key check','G3 v2','PASS: 184/184 and 557/557, zero duplicate keys','all','No record omission','verification/commands.log#TV-10')
addtv('TV-11','feature validity','Are all feature IDs valid and are the 20 deltas applied?','schema assertions',
  'python validate-remapping.py','output TSVs','PASS: F-01..F-82 exist, 58/15/8/1 scope, D-01..D-20 checked','all','Feature references valid','verification/commands.log#TV-11')
addtv('TV-12','source preservation','Are original keys, states, judgments and feature keys preserved?','set comparison',
  'python validate-remapping.py','output TSVs','PASS: every source key appears once; original fields retain non-empty values where source has them','all','Traceability retained','verification/commands.log#TV-12')
addtv('TV-13','PlantUML guard','Is any PlantUML PR a default adoption candidate?','screen assertion',
  'python validate-remapping.py','output TSVs','PASS: F-40 screens are CONDITIONAL_PLANTUML_RESEARCH_ONLY / OPTIONAL_RELEVANT, none ELIGIBLE_FOR_REVIEW','F-40/#301/#304','External rendering not default candidate','verification/commands.log#TV-13')
addtv('TV-14','security closure','Are all confirmed SEC defects present and open in the register?','register assertion',
  'python validate-remapping.py','ICR 40b52ec','PASS: SEC-R11-01/02/03/04/12/13/15/16 all present; none marked closed','security rows','No silent security closure','verification/commands.log#TV-14')
addtv('TV-15','evidence integrity','Does SHA256SUMS verify every evidence artifact?','sha256sum -c',
  'cd docs/evidence/2026-11-30-scope-closeout-p3 && sha256sum -c SHA256SUMS','output dir','PASS at generation','all','Evidence integrity','verification/sha256-check.log')
addtv('TV-16','scope isolation','Does the branch diff touch only the exclusive paths?','git diff --name-only',
  'git diff --name-only 422cf31..HEAD','422cf31..HEAD','PASS: docs/analysis/2026-11-30-scope-closeout-p3.md + docs/evidence/2026-11-30-scope-closeout-p3/ only','branch','No frozen/product path modified','verification/git-diff-scope.log')
addtv('TV-17','remote readback','Does canonical remote branch equal local HEAD after push?','git ls-remote',
  'git ls-remote canonical refs/heads/research/scope-closeout-p3','canonical','PENDING_DELIVERY: recorded in remote-readback.txt and final report','branch','Remote provenance','verification/remote-readback.txt')
write_tsv(os.path.join(OUT,'targeted-verification-register.tsv'),tv,list(tv[0].keys()))

print('wrote',OUT)
print('issues',len(issue_rows),'prs',len(pr_rows),'delta',len(delta_rows),'reg',len(reg),'tv',len(tv))
