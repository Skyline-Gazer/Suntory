set -ex
d=$1
tar=suntory-theme-6.17.0.tgz
manager=npm
if [[ $d = oldsite ]];then tar=original/$tar;fi
if [[ $d = pnpm ]];then manager=pnpm; printf '%s\n' 'hoist-pattern[]=*' 'hoist-pattern[]=!@iconify/utils' >pnpm/.npmrc;fi
if [[ $d = adapter ]];then
sed -i '1i import cloudflare from "@astrojs/cloudflare";' adapter/astro.config.mjs
sed -i '/output: "static",/a\ adapter: cloudflare({prerenderEnvironment:"node"}),' adapter/astro.config.mjs
fi
test ! -e $d/node_modules && test ! -e $d/dist || exit 1
python3 lock.py $d $tar
npm_config_foreground_scripts=true npm_config_audit=false npm_config_prefer_offline=true npm_config_registry=https://registry.npmjs.org devbox-install install "$d" --backend "$manager"
BASE_URL=/blog/ "$S/$d/node_modules/.bin/astro" build --root "$S/$d"
