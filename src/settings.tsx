import { useEffect, useState } from "react";
import { defaultWorkouts } from "./default-workouts";
import { copy, type Data, type Workout } from "./data";
import { getSpeech, getVoices, speak } from "./speech";
import { Dialog } from "./ui";
export function Settings({
  data,
  update,
  close,
}: {
  data: Data;
  update: (patch: Partial<Data>) => Promise<boolean>;
  close: () => void;
}) {
  const [speech] = useState(getSpeech);
  const [voices, setVoices] = useState<
      Pick<SpeechSynthesisVoice, "name" | "lang" | "voiceURI">[]
    >([]),
    [value, write] = useState(""),
    [status, report] = useState("");
  useEffect(() => {
    if (!speech) return;
    const refresh = () => {
      try {
        setVoices(
          getVoices(speech).map(({ name, lang, voiceURI }) => ({
            name,
            lang,
            voiceURI,
          })),
        );
      } catch {
        setVoices([]);
      }
    };
    refresh();
    try {
      speech.addEventListener?.("voiceschanged", refresh);
    } catch {
      return;
    }
    return () => {
      try {
        speech.removeEventListener?.("voiceschanged", refresh);
      } catch {
        // Some browsers restrict access after initialization.
      }
    };
  }, [speech]);
  async function add(items: Workout[]) {
    if (!Array.isArray(items) || !items.length) throw Error();
    if (!(await update({ workouts: [...data.workouts, ...items.map(copy)] })))
      return;
    report(items.length + " workouts added.");
    write("");
  }
  return (
    <Dialog title="Settings" close={close}>
      <label className="row">
        Voice guidance
        <input
          type="checkbox"
          checked={data.audio}
          onChange={() => update({ audio: !data.audio })}
        />
      </label>
      <label>
        Voice
        <select
          value={data.voice}
          onChange={(e) => update({ voice: e.target.value })}
        >
          <option value="">System default</option>
          {voices.map((v, i) => (
            <option key={i} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </label>
      <button
        className="outline"
        disabled={!speech?.speak}
        onClick={() =>
          speak("Get ready. Your workout starts in five seconds.", data.voice)
        }
      >
        Test voice
      </button>
      <h3>Workout data</h3>
      <textarea
        aria-label="Workout backup"
        placeholder="Paste a Base64 workout backup here"
        value={value}
        onChange={(e) => write(e.target.value)}
      />
      <div className="row">
        <button
          className="outline"
          onClick={() => {
            write(
              btoa(
                Array.from(
                  new TextEncoder().encode(JSON.stringify(data.workouts)),
                  (b) => String.fromCharCode(b),
                ).join(""),
              ),
            );
            report("Copy the text above to save your workout backup.");
          }}
        >
          Export
        </button>
        <button
          className="primary"
          onClick={async () => {
            try {
              await add(
                JSON.parse(
                  new TextDecoder().decode(
                    Uint8Array.from(atob(value), (c) => c.charCodeAt(0)),
                  ),
                ),
              );
            } catch {
              report("Invalid workout backup.");
            }
          }}
        >
          Import
        </button>
      </div>
      <p role="status">{status}</p>
      <button className="outline add" onClick={() => add(defaultWorkouts)}>
        Add 6 native workouts
      </button>
      <button
        className="danger add"
        onClick={() => {
          if (
            confirm(
              "Delete all workouts, exercises and history and reset settings?",
            )
          ) {
            update({
              library: [],
              workouts: [],
              history: [],
              audio: true,
              voice: "",
            });
            close();
          }
        }}
      >
        Delete all data
      </button>
      <h3>About Repiit</h3>
      <p>
        Build. Play. Burn. Your routines and history are saved in this browser.
        Export your workouts before clearing site data.
      </p>
    </Dialog>
  );
}
