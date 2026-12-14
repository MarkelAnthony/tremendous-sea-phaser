// Pure review-only clock. Nothing in the live game imports this module.
export function frameAt(durations, elapsed) {
  let end = 0;
  for (let i = 0; i < durations.length; i++) {
    end += durations[i];
    if (elapsed < end) return i;
  }
  return durations.length - 1;
}
export const frameTime = (durations, index) => durations.slice(0, index).reduce((a, b) => a + b, 0);
export const totalTime = durations => durations.reduce((a, b) => a + b, 0);
export function hitSchedule(clip, proposed, count) {
  const durations = proposed ? clip.proposed : clip.old;
  if (!proposed) return Array.from({length:count}, () => totalTime(durations));
  return Array.from({length:count}, (_, i) => frameTime(durations, clip.contacts[Math.min(i, clip.contacts.length - 1)]));
}
export function reviewState(clip, proposed, elapsed, count, startingBlock = 0) {
  const durations = proposed ? clip.proposed : clip.old;
  const schedule = hitSchedule(clip, proposed, count);
  const landed = schedule.filter(time => time <= elapsed).length;
  const damage = landed * 10;
  const unlock = proposed ? frameTime(durations, clip.contacts.at(-1)) : totalTime(durations);
  return {
    frame: frameAt(durations, elapsed), landed,
    hp: 100 - Math.max(0, damage - startingBlock), block: Math.max(0, startingBlock - damage),
    inputUnlocked: elapsed >= unlock, effectsApplied: elapsed >= unlock,
    returnedHome: elapsed >= totalTime(durations), unlock, schedule,
  };
}
export function travelAmount(clip, proposed, elapsed, stance) {
  const durations = proposed ? clip.proposed : clip.old;
  const total = totalTime(durations);
  const smooth = x => { const v = Math.min(1, Math.max(0, x)); return v*v*(3-2*v); };
  if (!proposed) {
    const p = elapsed/total;
    return smooth((p-(stance==='FourSword'?.08:.27))/((stance==='FourSword'?.235:.41)-(stance==='FourSword'?.08:.27))) * (1-smooth((p-(stance==='FourSword'?.755:.69))/(1-(stance==='FourSword'?.755:.69))));
  }
  const first = frameTime(durations, clip.contacts[0]);
  const last = frameTime(durations, clip.contacts.at(-1));
  return smooth(elapsed/first)*(1-smooth((elapsed-last)/(total-last)));
}
"use strict";
