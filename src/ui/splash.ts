// The loading screen lives in index.html so it shows before the game's code arrives. This fills its dango and
// takes it away once the save (and the cloud copy, if there is one) has been read.

const LINES = ['Waking up the mochi…', 'Counting the Snack Jars…', 'Checking your cloud save…', 'Ready!'];
const started = performance.now();

/** Step 0–3: lights that many dango and shows the matching line. */
export function splashStep(n: number, text = LINES[Math.min(n, LINES.length - 1)]): void {
  const el = document.getElementById('splash');
  if (!el) return;
  el.querySelectorAll('.sDango i').forEach((d, i) => d.classList.toggle('on', i < Math.max(1, n)));
  const msg = el.querySelector('.sMsg');
  if (msg) msg.textContent = text;
}

/** Fades the loading screen out. It stays up at least `minMs` from page start so it never just flickers. */
export async function endSplash(minMs = 1400): Promise<void> {
  const el = document.getElementById('splash');
  if (!el) return;
  splashStep(3);
  const wait = minMs - (performance.now() - started);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  el.classList.add('out');
  await new Promise((r) => setTimeout(r, 420));
  el.remove();
}

/** Resolves with the promise, or after `ms` if it is slower (a slow network never holds up the game). */
export function within<T>(p: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([p, new Promise<undefined>((r) => setTimeout(() => r(undefined), ms))]);
}
