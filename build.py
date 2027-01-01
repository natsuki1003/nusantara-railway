# Builds next/index.html (phone screen). The first version (index.html) is frozen until the new one replaces it.
# firebase_config.json (optional) = the web config from the Firebase console
import json, os, glob
src = '\n'.join(open('src/' + f).read() for f in ['data_map.js', 'data_new.js', 'data_content.js', 'engine.js'])
cfg = json.load(open('src/firebase_config.json')) if os.path.exists('src/firebase_config.json') else None
cfg_js = '<script>window.NUSA_FIREBASE = %s;</script>\n' % json.dumps(cfg) if cfg else ''
# The new phone screen (preview at /next/): same rules and online code, new drawing and controls
rd = lambda f: open('src/' + f).read()
nx = rd('next.html')
for tag, body in [('ENGINE', src), ('TEXT', rd('text.js') + rd('text2.js') + rd('data_feat_id.js') + rd('text3.js') + rd('text4.js') + rd('text5.js') + rd('sound.js') + rd('tunes.js')), ('ART', rd('art.js') + rd('art2.js') + rd('art3.js') + rd('art4.js') + rd('art5.js') + rd('art6.js') + rd('cards.js')), ('PAINT', rd('paint.js')), ('MAP', rd('water.js') + rd('data_tidy.js') + rd('map.js') + rd('flyoff.js') + rd('life.js') + rd('festa.js') + rd('festmap.js') + rd('season.js')), ('SCENES', rd('letters.js') + rd('letterart.js') + rd('stagebg.js') + rd('person.js') + rd('actor.js') + rd('folkact.js') + rd('coins.js') + rd('soft.js') + rd('places.js') + rd('tufilm.js') + rd('scenes.js') + rd('direct.js') + rd('show.js') + rd('show_kit.js') + rd('data_localact.js') + ''.join(rd(os.path.basename(f)) for f in sorted(glob.glob('src/show_[fpetczl]*.js'))) + rd('showlink.js')), ('UI', rd('propic.js') + rd('title.js') + rd('dice.js') + rd('fx.js') + rd('result.js') + rd('next.js') + rd('debt.js') + rd('tutorial.js') + rd('cues.js')), ('ONLINE', rd('online.js'))]:
    nx = nx.replace('/*%s*/' % tag, body, 1)
nx = nx.replace('</head>', cfg_js + '</head>', 1)
os.makedirs('next', exist_ok=True); open('next/index.html', 'w').write(nx)
print('built next/index.html', len(nx) // 1024, 'KB')
