import { useState } from "react";
import { Check, Plus } from "lucide-react";
import {
  type Workout,
  type Round,
  type Exercise,
  exercise,
  uid,
  detail,
  validate,
} from "./data";
import { Dialog, SortList, Art } from "./ui";
type Props<T> = {
  initial: T;
  save: (t: T) => void;
  close: () => void;
  library?: Exercise[];
};
function Time({
  title,
  value,
  set,
}: {
  title: string;
  value: string;
  set: (v: string) => void;
}) {
  const [m, s] = value.split(":");
  return (
    <div>
      {title}
      <div className="time">
        {[m, s].map((v, i) => (
          <label key={i}>
            <input
              aria-label={title + (i ? " seconds" : " minutes")}
              type="number"
              min="0"
              max={i ? 59 : 999}
              required
              value={v}
              onChange={(e) =>
                set(i ? m + ":" + e.target.value : e.target.value + ":" + s)
              }
            />
            {i ? "s" : "m"}
          </label>
        ))}
      </div>
    </div>
  );
}
function Actions({ close }: { close: () => void }) {
  return (
    <footer>
      <button type="button" className="outline" onClick={close}>
        Cancel
      </button>
      <button className="primary">
        <Check />
        Save
      </button>
    </footer>
  );
}
export function ExerciseForm({
  initial,
  save,
  close,
  library,
}: Props<Exercise>) {
  const [e, set] = useState(initial);
  return (
    <Dialog title="Manage Exercise" close={close}>
      {library?.length ? (
        <label>
          Choose from library
          <select
            value=""
            onChange={(ev) => {
              const selected = library.find((l) => l.id === ev.target.value);
              if (selected) set({ ...selected, id: e.id });
            }}
          >
            <option value="">Select exercise…</option>
            {library.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          save({ ...e, name: e.name.trim() });
        }}
      >
        <label>
          Exercise Name
          <input
            required
            pattern=".*\S.*"
            value={e.name}
            onChange={(ev) => set({ ...e, name: ev.target.value })}
          />
        </label>
        <label className="row">
          Timed Exercise
          <input
            type="checkbox"
            checked={e.timed}
            onChange={() =>
              set({
                ...exercise(e.name, !e.timed),
                restDuration: e.restDuration,
                id: e.id,
              })
            }
          />
        </label>
        {e.timed ? (
          <Time
            title="Work Duration"
            value={e.workDuration}
            set={(workDuration) => set({ ...e, workDuration })}
          />
        ) : (
          <label>
            Reps
            <input
              type="number"
              required
              min="1"
              max="999"
              value={e.reps}
              onChange={(ev) => set({ ...e, reps: ev.target.value })}
            />
          </label>
        )}
        <Time
          title="Rest Duration"
          value={e.restDuration}
          set={(restDuration) => set({ ...e, restDuration })}
        />
        {e.timed && e.workDuration.split(":").every((v) => !+v) ? (
          <p role="alert">Enter a positive work duration.</p>
        ) : (
          <Actions close={close} />
        )}
      </form>
    </Dialog>
  );
}
export function replace<T extends { id: string }>(items: T[], item: T) {
  return items.some((i) => i.id === item.id)
    ? items.map((i) => (i.id === item.id ? item : i))
    : [...items, item];
}
function RoundForm({ initial, save, close, library }: Props<Round>) {
  const [r, set] = useState(initial),
    [active, edit] = useState<Exercise>();
  return (
    <Dialog title="Manage Round" close={close}>
      <label>
        Round Name
        <input
          value={r.name}
          onChange={(ev) => set({ ...r, name: ev.target.value })}
        />
      </label>
      <label>
        Sets
        <input
          type="number"
          min="1"
          max="999"
          value={r.sets}
          onChange={(ev) => set({ ...r, sets: ev.target.value })}
        />
      </label>
      <h3>Exercises</h3>
      <SortList
        items={r.exercises}
        change={(exercises) => set({ ...r, exercises })}
        edit={edit}
        subtitle={detail}
      />
      <button className="outline add" onClick={() => edit(exercise())}>
        <Plus />
        Add Exercise
      </button>
      <footer>
        <button className="outline" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={
            !r.name.trim() ||
            !/^[1-9]\d{0,2}$/.test(r.sets) ||
            !r.exercises.length
          }
          onClick={() => save(r)}
        >
          <Check />
          Save
        </button>
      </footer>
      {active && (
        <ExerciseForm
          initial={active}
          library={library}
          close={() => edit(undefined)}
          save={(item) => {
            set({ ...r, exercises: replace(r.exercises, item) });
            edit(undefined);
          }}
        />
      )}
    </Dialog>
  );
}
export function Editor({ initial, save, close, library }: Props<Workout>) {
  const [w, set] = useState(initial),
    [active, edit] = useState<Round>();
  return (
    <Dialog
      title={initial.name ? "Manage Workout" : "New Workout"}
      close={close}
    >
      <label>
        Workout Name
        <input
          value={w.name}
          onChange={(ev) => set({ ...w, name: ev.target.value })}
        />
      </label>
      <div className="icons">
        {[0, 1, 2, 3, 4].map((i) => (
          <button
            aria-label={["Barbell", "Layers", "Fire", "Runner", "Target"][i]}
            key={i}
            aria-pressed={i === (w.icon ?? 0)}
            onClick={() => set({ ...w, icon: i })}
          >
            <Art i={i} />
          </button>
        ))}
      </div>
      <div className="times">
        <Time
          title="Lead In Time"
          value={w.leadInTime}
          set={(leadInTime) => set({ ...w, leadInTime })}
        />
        <Time
          title="Rest Between Rounds"
          value={w.restBetweenRounds}
          set={(restBetweenRounds) => set({ ...w, restBetweenRounds })}
        />
      </div>
      <h3>Rounds</h3>
      <SortList
        items={w.rounds}
        edit={edit}
        change={(rounds) => set({ ...w, rounds })}
        subtitle={(r) =>
          r.sets + " sets · " + r.exercises.length + " exercises"
        }
      />
      <button
        className="outline add"
        onClick={() =>
          edit({
            id: uid(),
            name: "Round " + (w.rounds.length + 1),
            sets: "1",
            exercises: [],
          })
        }
      >
        <Plus />
        Add Round
      </button>
      <footer>
        <button className="outline" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={!validate(w)}
          onClick={() => save(w)}
        >
          <Check />
          Save
        </button>
      </footer>
      {active && (
        <RoundForm
          initial={active}
          library={library}
          close={() => edit(undefined)}
          save={(item) => {
            set({ ...w, rounds: replace(w.rounds, item) });
            edit(undefined);
          }}
        />
      )}
    </Dialog>
  );
}
