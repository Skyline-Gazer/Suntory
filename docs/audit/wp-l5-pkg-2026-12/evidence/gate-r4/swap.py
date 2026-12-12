import sys,subprocess,os
from pathlib import Path
mgr,tar=sys.argv[1:]
subprocess.run(['python3','lock.py',mgr,tar],check=True)
subprocess.run(['devbox-install','install',mgr,'--backend',mgr],check=True,env=dict(os.environ,npm_config_registry='https://registry.npmjs.org',npm_config_audit='false',npm_config_prefer_offline='true',CI='true'))
