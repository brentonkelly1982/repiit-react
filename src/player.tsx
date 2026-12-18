import { useEffect, useMemo, useState } from "react";
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Check,
  Volume2,
  VolumeX,
} from "lucide-react";
import { type Workout, type Data, type Entry, sequence, clock } from "./data";
import { Dialog } from "./ui";
export function speak(text: string, voice: string) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const msg = new SpeechSynthesisUtterance(text);
  msg.voice =
    speechSynthesis.getVoices().find((v) => v.voiceURI === voice) ?? null;
  speechSynthesis.speak(msg);
}
export function Player({
  w,
  data,
  close,
  finish,
}: {
  w: Workout;
  data: Data;
  close: () => void;
  finish: (entry: Entry) => void;
}) {
  const steps = useMemo(() => sequence(w), [w]);
  const [audio, mute] = useState(data.audio);
  const [state, set] = useState({
    i: 0,
    elapsed: 0,
    total: 0,
    start: Date.now(),
  });
  const [now, tick] = useState(Date.now);
  const { i, start, total, elapsed } = state;
  const step = steps[i],
    next = steps[i + 1];
  const delta = start ? Math.max(0, now - start) : 0;
  const remaining = Math.max(
    0,
    step?.time - Math.floor((elapsed + delta) / 1000),
  );
  const duration = Math.floor((total + delta) / 1000);
  const count = steps.at(-1)!.index;
  function jump(index: number) {
    const t = Date.now(),
      d = start ? t - start : 0;
    tick(t);
    set({
      i: index,
      total: total + d,
      elapsed: 0,
      start: start && index < steps.length ? t : 0,
    });
  }
  useEffect(() => {
    if (!start) return;
    const timer = setInterval(() => tick(Date.now()), 100);
    let lock: WakeLockSentinel | undefined,
      disposed = false;
    navigator.wakeLock
      ?.request("screen")
      .then((l) => {
        if (disposed) void l.release();
        else lock = l;
      })
      .catch(() => {});
    return () => {
      disposed = true;
      clearInterval(timer);
      void lock?.release();
    };
  }, [!!start]);
  useEffect(() => {
    if (!start || !step?.time || remaining) return;
    let j = i,
      ms = elapsed + delta;
    while (steps[j]?.time && ms >= steps[j].time * 1000) {
      ms -= steps[j].time * 1000;
      j++;
    }
    set({
      i: j,
      total: total + delta - (j === steps.length ? ms : 0),
      elapsed: ms,
      start: j === steps.length ? 0 : now,
    });
  }, [i, remaining, start]);
  useEffect(() => {
    if (audio && (start || !step))
      speak(
        step
          ? step.name +
              ", " +
              (step.reps ? step.reps + " reps" : step.time + " seconds") +
              (step.kind !== "Work" && next ? ". Up next, " + next.name : "")
          : "Workout complete. Nice work!",
        data.voice,
      );
    return () => window.speechSynthesis?.cancel();
  }, [i, audio, !!start]);
  useEffect(() => {
    if (
      audio &&
      start &&
      remaining > 0 &&
      remaining <= (step.time > 10 ? 5 : step.time > 5 ? 3 : 0)
    )
      speak(String(remaining), data.voice);
  }, [remaining]);
  useEffect(() => {
    if (!step)
      finish({ name: w.name, icon: w.icon ?? 0, date: Date.now(), duration });
  }, [i]);
  return (
    <Dialog
      title={w.name}
      close={() => {
        if (!step || confirm("End this workout without saving it to history?"))
          close();
      }}
    >
      {!step ? (
        <div className="center">
          <h2>Workout complete!</h2>
          <p>
            {clock(duration)} · {count} exercises
          </p>
          <button className="primary" onClick={close}>
            Done
          </button>
        </div>
      ) : (
        <>
          <div className="row">
            <span>
              Round {step.round + 1} of {w.rounds.length} · Set {step.set} of{" "}
              {w.rounds[step.round].sets}
            </span>
            <button aria-label="Toggle voice" onClick={() => mute(!audio)}>
              {audio ? <Volume2 /> : <VolumeX />}
            </button>
          </div>
          <div className="row">
            Exercise {step.index} of {count}
            <b>{Math.round((step.index / count) * 100)}%</b>
          </div>
          <progress value={step.index} max={count} />
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(#b9f000 " +
                (step.time ? (remaining / step.time) * 360 : 360) +
                "deg, #e9ebef 0)",
            }}
          >
            <div>
              {step.kind}
              <strong>
                {step.reps ? step.reps + " reps" : clock(remaining)}
              </strong>
              {step.name}
            </div>
          </div>
          <h3>Up Next</h3>
          <div className="item row">
            {next?.name || "Finish"}
            <b>
              {next && (next.reps ? next.reps + " reps" : clock(next.time))}
            </b>
          </div>
          <footer>
            <button
              className="outline"
              disabled={!i}
              onClick={() => jump(i - 1)}
            >
              <SkipBack />
              Back
            </button>
            <button
              className={start ? "outline" : "primary"}
              onClick={() => {
                const t = Date.now(),
                  d = start ? t - start : 0;
                tick(t);
                set({
                  i,
                  elapsed: elapsed + d,
                  total: total + d,
                  start: start ? 0 : t,
                });
              }}
            >
              {start ? (
                <>
                  <Pause />
                  Pause
                </>
              ) : (
                <>
                  <Play />
                  Play
                </>
              )}
            </button>
            <button className="primary" onClick={() => jump(i + 1)}>
              {step.reps ? (
                <>
                  <Check />
                  Done
                </>
              ) : (
                <>
                  <SkipForward />
                  Skip
                </>
              )}
            </button>
          </footer>
        </>
      )}
    </Dialog>
  );
}
