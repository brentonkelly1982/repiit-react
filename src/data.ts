import { openDB } from "idb";
import { defaultWorkouts } from "./default-workouts";
export type Workout = (typeof defaultWorkouts)[number] & { icon?: number };
export type Round = Workout["rounds"][number];
export type Exercise = Round["exercises"][number];
export const uid = () => crypto.randomUUID();
export const exercise = (name = "", timed = true): Exercise => ({
  id: uid(),
  name,
  timed,
  reps: timed ? "" : "12",
  workDuration: timed ? "0:40" : "",
  restDuration: "0:20",
});
export const exercises = (w: Workout) => w.rounds.flatMap((r) => r.exercises);
export const hiit = (w: Workout) => exercises(w).every((e) => e.timed);
export const sec = (s: string) => {
  const [m, t] = s.split(":");
  return +m * 60 + Number(t || 0);
};
export const clock = (n: number) =>
  [Math.floor(n / 60), n % 60].map((i) => String(i).padStart(2, "0")).join(":");
export const detail = (e: Exercise) =>
  (e.timed ? "Work " + clock(sec(e.workDuration)) : e.reps + " reps") +
  " · Rest " +
  clock(sec(e.restDuration));
export function sequence(w: Workout) {
  const steps: {
    name: string;
    time: number;
    reps: string;
    round: number;
    set: number;
    kind: string;
    index: number;
  }[] = [];
  let index = 0;
  if (sec(w.leadInTime))
    steps.push({
      name: "Get ready",
      kind: "Lead in",
      time: sec(w.leadInTime),
      round: 0,
      set: 1,
      index,
      reps: "",
    });
  w.rounds.forEach((r, round) => {
    for (let set = 1; set <= +r.sets; set++)
      r.exercises.forEach((e, i) => {
        steps.push({
          name: e.name,
          time: e.timed ? sec(e.workDuration) : 0,
          reps: e.timed ? "" : e.reps,
          round,
          set,
          index: ++index,
          kind: "Work",
        });
        const last = i === r.exercises.length - 1;
        const time = sec(last ? w.restBetweenRounds : e.restDuration);
        if (time && (!last || set < +r.sets || round < w.rounds.length - 1))
          steps.push({
            name: "Rest",
            kind: "Rest",
            round,
            set,
            time,
            index,
            reps: "",
          });
      });
  });
  return steps;
}
function starters(): Workout[] {
  return [
    [
      "Full Body Blast",
      "Jumping Jack,Burpee,Air Squat,Mountain Climber",
      "Push Up,Plank,Shoulder Tap,High Knees",
      "Jump Squat,Bicycle Crunch,Side Plank,Skater",
    ],
    [
      "Strength Builder",
      "Goblet Squat,Reverse Lunge",
      "Bent Over Row,Push Up",
      "Shoulder Press,Bicep Curl",
      "Deadlift,Plank",
    ],
    [
      "Cardio Crush",
      "Jumping Jack,High Knees",
      "Burpee,Skater",
      "Jump Squat,Mountain Climber",
      "Fast Feet,Butt Kicks",
      "Sprint,Jump Rope",
    ],
    [
      "Upper Body Focus",
      "Push Up,Bent Over Row",
      "Shoulder Press,Bicep Curl",
      "Tricep Dip,Plank",
    ],
    [
      "Core & Conditioning",
      "Plank,Crunch,Leg Raise",
      "Russian Twist,Mountain Climber,Side Plank",
      "Bicycle Crunch,Burpee,Dead Bug",
    ],
  ].map(([name, ...rounds], icon) => ({
    id: uid(),
    icon,
    name,
    leadInTime: "0:10",
    restBetweenRounds: "0:30",
    rounds: rounds.map((names, i) => ({
      id: uid(),
      name: "Round " + (i + 1),
      sets: icon === 0 ? "3" : "1",
      exercises: names
        .split(",")
        .map((n) =>
          exercise(
            n,
            icon === 0 || icon === 2 || /Plank|Climber|Burpee/.test(n),
          ),
        ),
    })),
  }));
}
export type Entry = {
  name: string;
  icon: number;
  date: number;
  duration: number;
};
export type Data = {
  workouts: Workout[];
  library: Exercise[];
  history: Entry[];
  voice: string;
  audio: boolean;
};
// Browsers can throw synchronously when site storage is blocked.
const db = Promise.resolve().then(() =>
  openDB("repiit", 1, {
    upgrade(d) {
      d.createObjectStore("app");
    },
  }),
);
export async function save(data: Data) {
  await (await db).put("app", data, "data");
}
export async function load(): Promise<Data> {
  const saved = await (await db).get("app", "data");
  if (saved) return saved;
  const workouts = starters();
  const library = Array.from(
    new Map(
      [...workouts, ...defaultWorkouts]
        .flatMap(exercises)
        .map((e) => [e.name, e]),
    ).values(),
  ).sort((a, b) => a.name.localeCompare(b.name));
  const data = { workouts, library, history: [], voice: "", audio: true };
  await save(data);
  return data;
}
export function validate(w: Workout) {
  const name = (s: string) => typeof s === "string" && s.trim();
  const time = (s: string) =>
    typeof s === "string" && /^\d{1,3}:[0-5]?\d$/.test(s);
  const count = (s: string) =>
    typeof s === "string" && /^[1-9]\d{0,2}$/.test(s);
  return (
    name(w.name) &&
    time(w.leadInTime) &&
    time(w.restBetweenRounds) &&
    Array.isArray(w.rounds) &&
    w.rounds.length > 0 &&
    w.rounds.every(
      (r) =>
        name(r.name) &&
        count(r.sets) &&
        Array.isArray(r.exercises) &&
        r.exercises.length &&
        r.exercises.every(
          (e: Exercise) =>
            name(e.name) &&
            typeof e.timed === "boolean" &&
            time(e.restDuration) &&
            (e.timed
              ? time(e.workDuration) && sec(e.workDuration) > 0
              : count(e.reps)),
        ),
    )
  );
}
export function copy(w: Workout): Workout {
  if (!validate(w)) throw Error("Invalid workout");
  return {
    ...w,
    icon: Number.isInteger(w.icon) && w.icon! >= 0 && w.icon! < 5 ? w.icon : 0,
    id: uid(),
    rounds: w.rounds.map((r) => ({
      ...r,
      id: uid(),
      exercises: r.exercises.map((e) => ({ ...e, id: uid() })),
    })),
  };
}
