import { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Dumbbell,
  History,
  Plus,
  Play,
  EllipsisVertical,
  Search,
  ArrowUp,
  ArrowDown,
  Trash2,
  Copy,
  Pencil,
  CheckCircle2,
  BookOpen,
  Settings as Gear,
} from "lucide-react";
import {
  load,
  save,
  clock,
  copy,
  detail,
  exercise,
  exercises,
  hiit,
  uid,
  type Data,
  type Workout,
  type Exercise,
} from "./data";
import { Editor, ExerciseForm, replace } from "./editor";
import { Art, Dialog, move } from "./ui";
import { Settings } from "./settings";
import { Player } from "./player";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/outfit/index.css";
import "./style.css";
const pages = ["Workouts", "Exercises", "History"];
function App({ initial }: { initial: Data }) {
  const [data, set] = useState(initial),
    [page, go] = useState(0),
    [settings, configure] = useState(false),
    [query, search] = useState("");
  const [workout, edit] = useState<Workout>(),
    [active, play] = useState<Workout>(),
    [item, manage] = useState<Exercise>(),
    [menu, open] = useState<number>(),
    [error, warn] = useState(false);
  const drag = useRef(-1);
  const { workouts, library, history } = data;
  async function update(patch: Partial<Data>) {
    const next = { ...data, ...patch };
    try {
      await save(next);
      set(next);
      warn(false);
      return true;
    } catch {
      warn(true);
      alert("Could not save changes. Check available browser storage.");
      return false;
    }
  }
  const selected = menu === undefined ? undefined : workouts[menu];
  function reorder(i: number, j: number) {
    update({ workouts: move(workouts, i, j) });
    open(undefined);
  }
  return (
    <>
      <header>
        <div className="wrap row">
          <button className="brand" onClick={() => go(0)}>
            <img src="/logo.svg" alt="" />
            <span>
              Repiit<sup>™</sup>
              <small>Build. Play. Burn.</small>
            </span>
          </button>
          <nav>
            {pages.map((name, i) => {
              const Icon = [Dumbbell, BookOpen, History][i];
              return (
                <button
                  key={name}
                  aria-current={i === page ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <button
            className="gear"
            aria-label="Settings"
            onClick={() => configure(true)}
          >
            <Gear />
          </button>
        </div>
      </header>
      <main>
        {error && (
          <p role="alert">Storage error. Your last change was not saved.</p>
        )}
        <div className="heading row">
          <h1>{pages[page]}</h1>
          {page !== 2 ? (
            <button
              className="primary"
              onClick={() =>
                page
                  ? manage(exercise())
                  : edit({
                      id: uid(),
                      name: "",
                      leadInTime: "0:10",
                      restBetweenRounds: "0:30",
                      rounds: [],
                    })
              }
            >
              <Plus />
              {page ? "New Exercise" : "New Workout"}
            </button>
          ) : (
            !!history.length && (
              <button
                className="outline"
                onClick={() =>
                  confirm("Clear workout history?") && update({ history: [] })
                }
              >
                Clear history
              </button>
            )
          )}
        </div>
        {page === 0 ? (
          <>
            {!workouts.length && <p>Create a workout to get started.</p>}
            {workouts.map((w, i) => {
              const count = exercises(w).length;
              return (
                <article
                  className="card row"
                  key={w.id}
                  draggable
                  onDragStart={() => (drag.current = i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (drag.current >= 0) reorder(drag.current, i);
                  }}
                  onDragEnd={() => (drag.current = -1)}
                >
                  <button className="summary" onClick={() => edit(w)}>
                    <Art i={w.icon ?? 0} />
                    <span>
                      {w.name}
                      <small>
                        {w.rounds.length} Round
                        {w.rounds.length !== 1 ? "s" : ""} <em>·</em> {count}{" "}
                        Exercise{count !== 1 ? "s" : ""}
                      </small>
                    </span>
                  </button>
                  <span className={hiit(w) ? "badge lime" : "badge"}>
                    {hiit(w) ? "HIIT" : "Mixed"}
                  </span>
                  <button
                    className="play"
                    aria-label={"Play " + w.name}
                    onClick={() => play(w)}
                  >
                    <Play fill="currentColor" />
                  </button>
                  <button
                    className="more"
                    aria-label={"Options for " + w.name}
                    onClick={() => open(i)}
                  >
                    <EllipsisVertical />
                  </button>
                </article>
              );
            })}
          </>
        ) : page === 1 ? (
          <>
            <label className="search">
              <Search />
              <input
                type="search"
                placeholder="Search exercises..."
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {library
              .filter((e) =>
                e.name.toLowerCase().includes(query.trim().toLowerCase()),
              )
              .map((e) => (
                <div key={e.id} className="row card">
                  <button className="summary" onClick={() => manage(e)}>
                    <Art i={e.timed ? 3 : 0} />
                    <span>
                      {e.name}
                      <small>{detail(e)}</small>
                    </span>
                  </button>
                  <button
                    className="danger"
                    aria-label={"Delete " + e.name}
                    onClick={() =>
                      confirm(
                        "Remove " +
                          e.name +
                          " from the library? Existing workouts will stay the same.",
                      ) &&
                      update({ library: library.filter((l) => l.id !== e.id) })
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            {!library.some((e) =>
              e.name.toLowerCase().includes(query.trim().toLowerCase()),
            ) && <p>No exercises found.</p>}
          </>
        ) : (
          <>
            {!history.length && <p>Completed workouts will appear here.</p>}
            {history.map((h, i) => (
              <div className="card row" key={i}>
                <div className="summary">
                  <Art i={h.icon} />
                  <span>
                    {h.name}
                    <small>{new Date(h.date).toLocaleString()}</small>
                  </span>
                </div>
                <b>
                  {clock(h.duration)}
                  <small>
                    <CheckCircle2 size={15} color="green" /> Completed
                  </small>
                </b>
              </div>
            ))}
          </>
        )}
      </main>
      {selected && menu !== undefined && (
        <Dialog title={selected.name} close={() => open(undefined)}>
          <div className="options">
            <button
              onClick={() => {
                edit(selected);
                open(undefined);
              }}
            >
              <Pencil />
              Edit workout
            </button>
            <button
              onClick={() => {
                update({
                  workouts: [
                    ...workouts,
                    { ...copy(selected), name: selected.name + " (copy)" },
                  ],
                });
                open(undefined);
              }}
            >
              <Copy />
              Duplicate
            </button>
            <button disabled={!menu} onClick={() => reorder(menu, menu - 1)}>
              <ArrowUp />
              Move up
            </button>
            <button
              disabled={menu === workouts.length - 1}
              onClick={() => reorder(menu, menu + 1)}
            >
              <ArrowDown />
              Move down
            </button>
            <button
              className="danger"
              onClick={() => {
                if (confirm("Delete " + selected.name + "?")) {
                  update({
                    workouts: workouts.filter((w) => w.id !== selected.id),
                  });
                  open(undefined);
                }
              }}
            >
              <Trash2 />
              Delete workout
            </button>
          </div>
        </Dialog>
      )}
      {settings && (
        <Settings data={data} update={update} close={() => configure(false)} />
      )}
      {active && (
        <Player
          w={active}
          data={data}
          finish={(h) => update({ history: [h, ...history] })}
          close={() => play(undefined)}
        />
      )}
      {item && (
        <ExerciseForm
          initial={item}
          save={async (e) => {
            if (!(await update({ library: replace(library, e) }))) return;
            manage(undefined);
            search("");
          }}
          close={() => manage(undefined)}
        />
      )}
      {workout && (
        <Editor
          initial={workout}
          library={library}
          close={() => edit(undefined)}
          save={async (w) => {
            const names = new Set(library.map((e) => e.name.toLowerCase()));
            const additions = exercises(w)
              .filter((e) => {
                const n = e.name.toLowerCase();
                if (names.has(n)) return false;
                names.add(n);
                return true;
              })
              .map((e) => ({ ...e, id: uid() }));
            if (
              !(await update({
                workouts: replace(workouts, w),
                library: [...library, ...additions],
              }))
            )
              return;
            edit(undefined);
          }}
        />
      )}
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
load()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <main>Unable to open Repiit. Allow site storage and reload.</main>,
    ),
  );
