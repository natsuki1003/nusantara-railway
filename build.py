# Builds index.html from ui.html + data files + engine.js + online.js
# firebase_config.json (optional) = the web config from the Firebase console
import json, os
ui = open('src/ui.html').read()
src = '\n'.join(open('src/' + f).read() for f in ['data_map.js', 'data_content.js', 'engine.js'])
cfg = json.load(open('src/firebase_config.json')) if os.path.exists('src/firebase_config.json') else None
cfg_js = '<script>window.NUSA_FIREBASE = %s;</script>\n' % json.dumps(cfg) if cfg else ''
out = ui.replace('/*ENGINE*/', src).replace('/*ONLINE*/', open('src/online.js').read()).replace('<script>\n/*ENGINE*/', '<script>\n/*ENGINE*/')
out = out.replace('</head>', cfg_js + '</head>', 1)
open('index.html', 'w').write(out)
print('built index.html', 'with firebase config' if cfg else '(online play not configured)')
