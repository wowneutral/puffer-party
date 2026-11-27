// Hop on: an invite to the Puffer Party on Krillion. HOP ON stands on a sweep
// of water as heavy lacquered letters, with a puffer for a full stop. Push a
// letter and it falls; poke the puffer and it takes the whole word down. The
// scroll is a dive: the water goes from the surface to the trench floor, where
// the door to the party is.
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import '@fontsource/anton/400.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import './site.css';
import { gsap, useSmoothScroll } from '@/lib/scroll';
import { clamp, isPhone, lerp, still } from '@/lib/utils';
import GLYPHS from './glyphs.json';
import { makePlan, STOPS, WATER, WORD } from './plan';
import { resetStage, stage } from './stage';

const Stage = lazy(() => import('./Stage'));
const PARTY = 'https://krillion.io/party/JZER';
const CODE = 'JZER';
const READ = (phone: boolean) => (phone ? 0.74 : 0.5);

function hasWebGL() {
  if (new URLSearchParams(location.search).has('flat')) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/** The word as flat type with a round full stop, for no WebGL or reduced motion. */
function FlatWord() {
  let pen = 0;
  const parts = WORD.split('').map((ch, i) => {
    if (ch === ' ') { pen += 330; return null; }
    const g = GLYPHS.glyphs.find((x) => x.ch === ch)!;
    const el = <path key={i} d={g.d} transform={`translate(${pen - g.x} 0)`} />;
    pen += g.advance + 56;
    return el;
  });
  return (
    <svg className="flatword" viewBox={`-20 -900 ${pen + 260} 940`} role="img" aria-label="Hop on.">
      {parts}
      <circle className="dot" cx={pen + 110} cy={-120} r={120} />
    </svg>
  );
}

function Kicker({ n, children }: { n: number; children: React.ReactNode }) {
  return <p className="kick"><span>{String(n).padStart(2, '0')}</span>{children}</p>;
}

/** The depth the scroll has reached, in the top bar. */
function Gauge() {
  const m = useRef<HTMLSpanElement>(null), z = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let last = '';
    const tick = () => {
      const f = clamp(stage.f, 0, STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(f)), t = f - i;
      const a = WATER[STOPS[i]], b = WATER[STOPS[i + 1]];
      const d = Math.round(lerp(a.depth, b.depth, t * t) / 10) * 10;
      const text = d.toLocaleString('en-US') + ' m', zone = (t < 0.5 ? a : b).zone;
      if (text + zone === last) return;
      last = text + zone;
      if (m.current) m.current.textContent = text;
      if (z.current) z.current.textContent = zone;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  return <p className="gauge" aria-hidden="true"><span className="lab">Depth</span><span className="m" ref={m}>0 m</span><span className="z" ref={z}>Surface</span></p>;
}

const NOPE = ['Not now', 'You sure?', 'Scared?', 'Last chance'];

export default function Site() {
  useSmoothScroll();
  const root = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState(isPhone);
  const [webgl] = useState(hasWebGL);
  const flat = still || !webgl;
  const [opened, setOpened] = useState(flat);
  const [paused, setPaused] = useState(false);
  const [dodges, setDodges] = useState(0);
  const [answer, setAnswer] = useState<'' | 'yes' | 'no'>('');
  const plan = useMemo(() => makePlan(phone), [phone]);

  useEffect(() => {
    const on = () => setPhone(isPhone());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  useEffect(() => { stage.paused = paused; }, [paused]);

  // The opening: wait for the fonts, then the letters come down, then the words.
  useEffect(() => {
    if (flat) return;
    resetStage();
    stage.onOpened = () => setOpened(true);
    let live = true;
    const go = () => { if (live) { stage.go = true; stage.wake = Math.max(stage.wake, 90); } };
    const t0 = setTimeout(go, 1500);
    document.fonts.ready.then(() => setTimeout(go, 300));
    const t1 = setTimeout(() => setOpened(true), 4200);
    return () => { live = false; clearTimeout(t0); clearTimeout(t1); stage.onOpened = null; };
  }, [phone, flat]);

  // Measure where each section sits, so the camera knows when to hold and when to travel.
  useEffect(() => {
    const el = root.current; if (!el || flat) return;
    const measure = () => {
      const vh = window.innerHeight, sy = window.scrollY, ph = isPhone(), read = READ(ph);
      stage.read = read;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const list = STOPS.map((name, i) => {
        const s = el.querySelector<HTMLElement>(`[data-stop="${name}"]`);
        if (!s) return { a: 0, b: 0 };
        const r = s.getBoundingClientRect(), top = r.top + sy;
        const body = s.querySelector<HTMLElement>('[data-body]')?.getBoundingClientRect() ?? r;
        const mid = body.top + sy + body.height / 2, half = Math.max(0, (body.height - vh * (ph ? 0.35 : 0.7)) / 2) + vh * 0.08;
        let a = mid - half, b = mid + half;
        if (i === 0) { a = 0; b = Math.max(vh * read + vh * 0.05, Math.min(b, top + r.height - vh * 0.35)); }
        if (i === STOPS.length - 1) { a = Math.min(a, max + vh * read - vh * 0.05); b = max + vh; }
        return { a, b };
      });
      for (let i = 0; i < list.length - 1; i++) if (list[i].b > list[i + 1].a - 40) { const m = (list[i].b + list[i + 1].a) / 2; list[i].b = m - 20; list[i + 1].a = m + 20; }
      stage.stops = list.map((s) => ({ a: s.a - vh * read + vh * 0.5, b: s.b - vh * read + vh * 0.5 }));
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    window.addEventListener('resize', measure);
    document.fonts.ready.then(measure);
    const t = setTimeout(measure, 900);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); clearTimeout(t); };
  }, [phone, opened, flat, answer]);

  // The pointer shows when it is over something that can be pushed.
  useEffect(() => {
    const el = root.current; if (!el || flat) return;
    let over = false;
    const tick = () => { if (stage.over !== over) { over = stage.over; el.classList.toggle('can-push', over); } };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [flat]);

  // Type a letter of the word to knock it over. A full stop or the space bar sets off the puffer.
  useEffect(() => {
    if (flat) return;
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON' || t.tagName === 'A' || t.isContentEditable)) return;
      const ch = e.key.toUpperCase();
      if (ch === '.') stage.cmds.push({ type: 'puff' });
      else if (/^[A-Z]$/.test(ch)) stage.cmds.push({ type: 'key', ch });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [flat]);

  const puff = (big = false) => { stage.cmds.push({ type: 'puff', big }); stage.wake = Math.max(stage.wake, 60); };
  const yes = () => { setAnswer('yes'); puff(true); };
  const no = (e: React.MouseEvent) => {
    // The first three clicks, the two buttons trade places. A keyboard press is taken at its word.
    if (e.detail !== 0 && dodges < 3 && answer !== 'yes') { setDodges(dodges + 1); puff(); return; }
    setAnswer('no');
  };

  return (
    <div className={`pp${opened ? ' is-open' : ''}${phone ? ' is-phone' : ''}${flat ? ' is-flat' : ''}`} ref={root}>
      <a className="skip-x" href="#main">Skip to content</a>
      {!flat && <div className="stage" aria-hidden="true"><Suspense fallback={null}><Stage key={phone ? 'p' : 'd'} plan={plan} /></Suspense></div>}

      <header className="hud" data-nopush>
        <p className="brand">Puffer Party</p>
        {!flat && <Gauge />}
        {!flat && <button type="button" className="motion" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Play motion' : 'Pause motion'}</button>}
      </header>

      <main id="main">
        <section className="stop hero" data-stop="surface" id="top">
          <h1 className="sr-only-x">Cuz. Hop on. The Puffer Party is open on Krillion.</h1>
          <p className="cuz" aria-hidden="true">Cuz.</p>
          {flat && <FlatWord />}
          <div className="under" data-nopush>
            <p className="line">The Puffer Party is open on Krillion, and you are not in it yet.</p>
            <div className="row">
              <a className="btn go" href={PARTY} target="_blank" rel="noopener">Join party {CODE}</a>
              <a className="btn" href="#twilight">Dive first</a>
            </div>
            {!flat && <p className="hint">{phone ? 'Tap a letter. Tap the puffer.' : 'Push a letter. Poke the puffer.'}</p>}
          </div>
        </section>

        <section className="stop" data-stop="twilight" id="twilight" aria-labelledby="h-game">
          <div className="col" data-body data-nopush>
            <Kicker n={1}>The game</Kicker>
            <h2 id="h-game" className="big"><span>Seven prompts.</span><span>25 seconds each.</span></h2>
            <p className="body lead">Krillion is a daily dive. You get a prompt and you type an answer. The rarer your answer, the deeper it sinks.</p>
            <ul className="facts">
              <li><b>7</b><span>prompts a dive</span></li>
              <li><b>25</b><span>seconds for each one</span></li>
              <li><b>1</b><span>trench floor to reach</span></li>
            </ul>
            <p className="note">200 m. Sunlight gives out about here.</p>
          </div>
        </section>

        <section className="stop" data-stop="midnight" id="midnight" aria-labelledby="h-match">
          <div className="col" data-body data-nopush>
            <Kicker n={2}>The matchup</Kicker>
            <h2 id="h-match" className="big"><span>You</span><span className="vs">against</span><span>me.</span></h2>
            <p className="body lead">Puffer Party is Krillion's party mode. It is in beta and it says limited time, so this invite does not keep.</p>
            <p className="body">One lobby, the two of us, 1v1 until somebody gives up.</p>
            <p className="note">1,000 m. The midnight zone. No light at all from here down.</p>
          </div>
        </section>

        <section className="stop" data-stop="abyss" id="abyss" aria-labelledby="h-rules">
          <div className="col" data-body data-nopush>
            <Kicker n={3}>House rules</Kicker>
            <h2 id="h-rules" className="big"><span>The puffer</span><span>keeps score.</span></h2>
            <ol className="rules">
              <li><b>Format</b><span>1v1. Just us in the lobby.</span></li>
              <li><b>Length</b><span>Best of three, then rematches until one of us is tired of losing.</span></li>
              <li><b>Excuses</b><span>Lag counts once. After that it is skill.</span></li>
              <li><b>Loser</b><span>Says "GG, you're better" out loud.</span></li>
            </ol>
            {!flat && <button type="button" className="btn" onClick={() => puff()}>Poke the puffer</button>}
            <p className="note">4,000 m. The abyssal plain. The Titanic is a little above you.</p>
          </div>
        </section>
      </main>

      <footer className="stop end" data-stop="trench" id="trench" aria-labelledby="h-ask">
        <div className="foot" data-body data-nopush>
          <Kicker n={4}>The trench floor</Kicker>
          <div className="ask">
            <h2 id="h-ask" className="huge">So. Hop on?</h2>
            <p className="code"><span>Party code</span><b>{CODE}</b></p>
          </div>
          <div className={`row${dodges % 2 ? ' swap' : ''}`} key={dodges}>
            <a className="btn go" href={PARTY} target="_blank" rel="noopener" onClick={yes}>I'm in</a>
            {answer !== 'yes' && <button type="button" className="btn nope" onClick={no}>{NOPE[Math.min(dodges, NOPE.length - 1)]}</button>}
          </div>
          <div className="answer" role="status" aria-live="polite">
            {answer === 'yes' && <><h3>Good. Get in there.</h3><p>The party opened in a new tab. If it did not, the address is krillion.io/party/{CODE}.</p></>}
            {answer === 'no' && <><h3>Fine.</h3><p>The lobby stays open for now. The puffer will remember this.</p></>}
          </div>
          <small>Made for one cousin. Krillion and Puffer Party belong to their makers at krillion.io; this page is a fan invite. Type: Anton, Archivo, JetBrains Mono.</small>
        </div>
      </footer>
    </div>
  );
}
