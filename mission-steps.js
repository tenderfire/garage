// One hint per step. A larger related object can trigger the same action.
export function tapSteps(ctx, total) {
 let nextCue;
 return function prompt(index, main, action, message, alternatives = []) {
  if (!ctx.alive) return;
  ctx.step(index, total);
  ctx.announce(message);
  async function onTap() {
   if (ctx.busy || !ctx.alive) return;
   ctx.busy = true;
   nextCue = null;
   ctx.targets([]);
   ctx.sound?.('click');
   try {
    await action();
   } catch (error) {
    if (ctx.alive || error.name !== 'AbortError') throw error;
   } finally {
    if (ctx.alive) ctx.busy = false;
   }
   if (ctx.alive && nextCue) ctx.cue({object: nextCue});
  }
  ctx.targets([main, ...alternatives].map(object => ({object, onTap, radius: 48})));
  if (ctx.busy) nextCue = main;
  else ctx.cue({object: main});
 };
}
