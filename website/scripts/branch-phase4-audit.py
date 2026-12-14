"""Build a review-only routing inventory. Does not modify gameplay or art."""
import re, json, html
from pathlib import Path
root = Path(__file__).resolve().parents[2]
source = (root / 'website/public/legacy/data.js').read_text()
section = source.split('const BRANCH_STARTER = [', 1)[1].split('// ============ RILEY', 1)[0]
specials = {
 'Wildfire Haymaker':'Haymaker', "Branch's Fury":'Fury', 'Wraithfire Bolt':'Wraithfire',
 'Fireball Candy - Megaton':'Megaton', 'Fireball Candy - Eviscerate':'Eviscerate',
 'Fireball Candy - Fafnir':'fire/cast', 'Phoenix Fire Storm':'fire/cast',
 'Fireball Candy - Wildfire':'fire/cast', 'Fireball Candy - Supernova':'fire/cast', 'Branch Bomb':'fire/cast'}
support = {'Draft Up':('fire/cast','Draw/air-energy gesture; no healing implied.'),
 'Banked Coals':('block','Converts enemy heat into protection, even when no stacks exist.'),
 'Fuel the Fire':('fire/cast','Heat manipulation / energy gain.'),
 'Cinderwall':('block','Defensive heat wall, even at zero resulting Block.'),
 'Rock Candy - Stoneskin':('block','Negates an incoming attack.'),
 'Christmas Dinner':('heal','Closest approved restorative gesture; grants energy, NOT HP.'),
 'Nova Guard':('block','Defensive conversion, even with zero own heat.'),
 'Fireball Candy - C4 Trigger':('fire/cast','Places a delayed spell mark.'),
 'Fireball Candy - Flame On!':('fire/cast','Persistent fire empowerment.'),
 'Fireball Candy - Cinderguard':('block','Persistent defensive empowerment.')}
physical = re.compile(r'\b(punch(?:es|ing)?|jabs?|fists?|cross|crosses|uppercuts?|haymakers?|hooks?)\b',re.I)
burn_exclude = re.compile(r'\b(punch(?:es|ing)?|jabs?|fists?|cross|crosses|uppercuts?|haymakers?|hooks?|straights?|kicks?|kicking)\b',re.I)
burn_fields = ['enflame','selfEnflame','secondTargetEnflame','detonateSpreadHalf','reapplyOriginalEnflame','enflameSpreadHalfIfPresent','detonateReapplyAndAgain']
rows=[]
for line in section.splitlines():
 m=re.search(r'C\("([^\"]+)","([^\"]+)",\d+,\{(.*)\}\)',line)
 if not m: continue
 card_id,name,opts=m.groups()
 def has(key):
  v=re.search(r'(?:^|,)\s*'+re.escape(key)+r':([^,}]+)',opts)
  return bool(v and v[1].strip() not in ('0','false','null'))
 if any(r['card']==name for r in rows):
  next(r for r in rows if r['card']==name)['ids'].append(card_id); continue
 if name in specials: current=specials[name]
 elif 'kick' in name.lower(): current='kick'
 elif has('dmg') and physical.search(name): current='jab'
 elif any(has(k) for k in burn_fields) and not burn_exclude.search(name): current='fire/cast'
 elif any(has(k) for k in ['dmg','detonate','detonateRate','doubleThenDetonate']): current='jab'
 else: current='no guaranteed clip'
 # Existing support animations are effect-driven and may append to an attack.
 tails=[]
 if has('block'): tails.append('block')
 if has('heal'): tails.append('heal')
 if name=='Banked Coals': tails.append('block if stacks removed')
 if name in ('Cinderwall','Nova Guard'): tails.append('block if positive')
 if has('healOnKill') or has('healPctOfDamage'): tails.append('heal if HP restored')
 note='Keep existing routing.'
 proposed=current
 if name in support: proposed,note=support[name]
 elif current=='jab' and name not in ('Phoenix Straight','Twin Strike','Hot Hand','Reckless Blaze') and not physical.search(name):
  proposed='fire/cast'; note='Replace spell-like fallback jab; no dedicated approved physical move.'
 elif name in ('Phoenix Straight','Twin Strike','Hot Hand'): note='Explicitly preserve real punch on jab.'
 rows.append(dict(ids=[card_id],card=name,current=current,after=tails,proposed=proposed,note=note))
meta='''# Phase 4 — Branch routing audit and proposal\n\nREVIEW ONLY. No gameplay routing changed; no deployment or new live version. Entropy retry accepted by the user with “proceed”; live integration still withheld under the review-first release gate. No Riley art, sizing, anchors or runtime changed.\n\n## How to read this inventory\nThese are static routing results for a valid target and an idle, available approved Branch sprite. Busy-animation guards can suppress playback. Existing block/heal clips are effect-driven and can append to attacks; they are not guaranteed card-start animations. Duplicate starter copies share one row with every ID listed. Proposal approval is required before editing routing. Heavy is available but no current approved-art card route selects it: named heavy cards use dedicated specials instead.\n\n## Durations (current runtime, not proposed changes)\n| Clip | Total | Basis |\n|---|---:|---|\n| Haymaker | 2,750 ms | 33 × (1000/12) |\n| Fury | 4,800 ms | 2,400 charge + 2,400 release |\n| Wraithfire | 1,450 ms | Explicit cleanup threshold |\n| Megaton | 2,666.7 ms | 32 × (1000/12), includes recovery |\n| Eviscerate | 3,200 ms | Explicit cleanup threshold |\n| Jab | 450 ms | 5 playback poses × 90 |\n| Heavy | 540 ms | 6 × 90; currently unrouted |\n| Fire/cast | 1,700 ms | 17 × 100 |\n| Kick | 1,105 ms | 13 × 85 |\n| Block | 1,700 ms | 17 × 100 |\n| Heal | 1,870 ms | 17 × 110 |\n\nFor regular clips Phaser uses a 1 ms base frame plus the per-frame duration offset; the totals above include both. Runtime update granularity may add a small completion delay. Riley comparison: proposed Four Sword 1,297 ms; Fist Blade 1,105 ms; accepted Entropy retry 1,230 ms.\n\n## Unused timing constant\n`APPROVED_FIRE_DURATIONS` appears only in its declaration (`SeaApprovedBranchTiming.ts`), with no imports or callers in source. It contains 13 entries while the active fire clip has 17 frames. Proposed change: delete this unused file after routing proposal approval. Do not apply its timings to the 17-frame clip. No removal performed in this audit.\n\n## Card → clip inventory\n'''
lines=['| Card (IDs) | Current primary | Existing effect-driven follow-up | Proposed primary | Reason |','|---|---|---|---|---|']
for r in rows:
 lines.append('| '+ ' | '.join([r['card']+' ('+', '.join(r['ids'])+')',r['current'],', '.join(r['after']) or '—',r['proposed'],r['note']])+' |')
text=meta+'\n'.join(lines)+'\n\nSupport proposals change visual playback only: Christmas Dinner still grants energy, not healing; conditional defenses should animate even when they grant zero Block. Retain actual effect-driven healing/block follow-ups where applicable; do not change damage, energy, card mechanics, or any clip timing.\n'
(root/'BRANCH_PHASE4_AUDIT.md').write_text(text)
# A standalone local review document, with no game imports or side effects.
body=[]
for paragraph in text.split('\n\n'):
 if paragraph.startswith('|'):
  table=[]
  for i,line in enumerate(paragraph.splitlines()):
   if i==1: continue
   tag='th' if i==0 else 'td'
   cells=line.strip('|').split('|')
   table.append('<tr>'+''.join('<'+tag+'>'+html.escape(c.strip())+'</'+tag+'>' for c in cells)+'</tr>')
  body.append('<div class="table"><table>'+''.join(table)+'</table></div>')
 elif paragraph.startswith('#'):
  level=len(paragraph)-len(paragraph.lstrip('#')); body.append(f'<h{level}>'+html.escape(paragraph[level:].strip())+f'</h{level}>')
 else: body.append('<p>'+html.escape(paragraph).replace('\n','<br>')+'</p>')
page='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Phase 4 — Branch audit review</title><style>body{margin:24px auto;padding:0 20px;max-width:1400px;background:#141c29;color:#e2e8f0;font:16px/1.6 system-ui}h1,h2{color:#81e6d9}.table{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #405064;padding:10px;text-align:left;vertical-align:top}th{background:#243140}tr:nth-child(even){background:#1b2636}</style>'+''.join(body)+'</html>'
(root/'website/public/branch-phase4-review.html').write_text(page)
print(json.dumps({'cards':len(rows),'changed':[{k:r[k] for k in ('card','current','proposed')} for r in rows if r['current']!=r['proposed']]},indent=2))
