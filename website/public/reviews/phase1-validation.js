// Isolated Phase 1 audit. Never loaded by the live entry point.
window.runPhase1ExtendedParity = async (relicMode = 'sample') => {
  const source = await (await fetch('reviews/pre-phase1-ui.js')).text();
  const start = source.indexOf('function resolveCardEffects(');
  const end = source.indexOf('\nfunction endTurn()', start);
  if (start < 0 || end < 0) throw new Error('Baseline resolver not found');
  const baseline = Function('return (' + source.slice(start, end).replace('if (G.captainKey === "Branch") {', 'if (false) {') + ')')();
  const originalRender = render;
  const originalRandom = Math.random;
  const results = [];
  render = () => {};
  try {
    for (const captain of ['Riley', 'Branch']) {
      window.setupPhase1(captain);
      const pool = captain === 'Riley' ? [...RILEY_STARTER, ...RILEY_POOL] : [...BRANCH_STARTER, ...BRANCH_POOL];
      const cards = pool.filter((card, index) => pool.findIndex(other => other.id === card.id) === index);
      const relicSets = relicMode === 'all' ? [null, ...RELIC_POOL, ...BOSS_RELIC_POOL] : [null];
      for (const card of cards) for (const lethal of [false, true]) for (const relic of relicSets) {
        if (results.length % 20 === 0) {
          window.phase1AuditProgress = {completed:results.length, failures:results.filter(result=>!result.pass).length};
          await new Promise(resolve => setTimeout(resolve, 0));
        }
        const run = modern => {
          let seed = 731;
          Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
          window.setupPhase1(captain, 'FourSword', card.id, lethal ? 0 : 7, lethal ? 1 : 999);
          G.combat.enemies.forEach(enemy => { enemy.status.enflame = 5; enemy.status.bleed = 3; });
          G.player.relics = relic ? [{...relic}] : [{hook:'sugarbloodCrown'}, {hook:'cinderglassVial'}];
          if (modern) {
            const iterator = resolveCardEffects(0, G.combat.enemies[0], false);
            let steps = 0;
            while (!iterator.next().done) if (++steps > 500) throw new Error('Resolver did not finish');
          } else baseline(0, G.combat.enemies[0], false);
          // Combat outcomes, including hand/draw/discard, player powers and repeat state.
          return JSON.stringify({player:G.player,combat:G.combat,deck:G.deck});
        };
        try {
          const old = run(false), next = run(true);
          results.push({captain,card:card.id,name:card.name,lethal,relic:relic?.id||"sample",pass:old===next,...(old===next?{}:{old,next})});
        } catch (error) {
          results.push({captain,card:card.id,name:card.name,lethal,relic:relic?.id||"sample",pass:false,error:String(error)});
        }
      }
    }
  } finally {
    render = originalRender;
    Math.random = originalRandom;
    window.setupPhase1();
  }
  window.phase1ExtendedParity = results;
  return {total:results.length,passed:results.filter(result=>result.pass).length,failures:results.filter(result=>!result.pass)};
};
