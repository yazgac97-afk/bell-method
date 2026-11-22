// Shared exercise controls: START · PAUSE · RESUME · RESTART · SKIP · HINT · NEXT · REVIEW.
// Only the controls an exercise supports are shown. Keys (when not typing): Space start/pause, R restart,
// S skip, H hint, N next. The shell captures those keys before the global shortcuts.
import { useEffect, useRef, useState } from 'preact/hooks';

const typing = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

export function useClock(running) {
  const [ms, setMs] = useState(0);
  const last = useRef(null);
  useEffect(() => {
    if (!running) { last.current = null; return; }
    last.current = Date.now();
    const id = setInterval(() => { const n = Date.now(); setMs((m) => m + (n - last.current)); last.current = n; }, 250);
    return () => clearInterval(id);
  }, [running]);
  return [ms, setMs];
}

export function ExerciseShell({ title, round, score, hint, answered, onRestart, onSkip, onNext, onReview, onQuit, needsStart = false, timed = true, pausable = true, note, children }) {
  const [started, setStarted] = useState(!needsStart);
  const [paused, setPaused] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [ms, setMs] = useClock(started && !paused && !answered && timed);
  useEffect(() => { setShowHint(false); }, [round]);
  const act = useRef({});
  act.current = {
    start: () => (!started ? setStarted(true) : pausable && setPaused((p) => !p)),
    restart: onRestart && (() => { setMs(0); setPaused(false); setShowHint(false); onRestart(); }),
    skip: onSkip && !answered && (() => { setMs(0); onSkip(); }),
    hint: hint && !answered && (() => setShowHint(true)),
    next: onNext && answered && (() => { setMs(0); onNext(); }),
  };
  useEffect(() => {
    const k = (e) => {
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = act.current;
      const map = { ' ': pausable || !started ? a.start : null, r: a.restart, s: a.skip, h: a.hint, n: a.next };
      const f = map[e.key];
      if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  const sec = Math.floor(ms / 1000);
  return (
    <div class="xs">
      <div class="xs-bar">
        {!started ? <button class="btn primary" onClick={() => setStarted(true)}>Start<kbd class="k">Space</kbd></button>
          : !answered && timed && pausable && <button class="btn ghost" onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}<kbd class="k">Space</kbd></button>}
        {onRestart && <button class="btn ghost" onClick={act.current.restart}>Restart<kbd class="k">R</kbd></button>}
        {onSkip && !answered && started && <button class="btn ghost" onClick={act.current.skip}>Skip<kbd class="k">S</kbd></button>}
        {hint && !answered && started && <button class="btn ghost" onClick={() => setShowHint(true)}>Hint<kbd class="k">H</kbd></button>}
        {onReview && <button class="btn ghost" onClick={onReview}>Review results</button>}
        {onQuit && <button class="btn ghost" onClick={onQuit}>Quit</button>}
        <span class="xs-meta">{title && <span>{title}</span>}{round != null && <span>#{round}</span>}{score && <span>{score}</span>}{timed && started && <span>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>}</span>
      </div>
      {note && <div class="small muted xs-note">{note}</div>}
      {showHint && hint && <div class="xs-hint">{typeof hint === 'function' ? hint() : hint}</div>}
      {!started ? <div class="xs-paused">Press Start when you are ready.</div> : paused ? <div class="xs-paused">Paused — press Resume (Space).</div> : children}
      {answered && onNext && <button class="btn primary block" data-primary onClick={act.current.next} style={{ marginTop: 10 }}>Next<kbd class="k">N</kbd></button>}
    </div>
  );
}
