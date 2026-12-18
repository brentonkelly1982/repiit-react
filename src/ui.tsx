import { useRef, useEffect, type ReactNode } from "react";
import { X, ArrowUp, ArrowDown, Trash2, GripVertical } from "lucide-react";
export function Art({ i }: { i: number }) {
  return (
    <svg className="art" viewBox="0 0 56 56" aria-hidden="true">
      {[
        <g fill="#98d100" stroke="#192004" strokeWidth="2.2">
          <rect x="4" y="25" width="48" height="6" rx="2" />
          {[8, 16, 34, 42].map((x, j) => (
            <rect
              key={x}
              x={x}
              y={j === 0 || j === 3 ? 16 : 10}
              width="6"
              height={j === 0 || j === 3 ? 24 : 36}
              rx="2"
              fill={j % 3 ? "#bded14" : "#8eb800"}
            />
          ))}
        </g>,
        <g stroke="#141615" strokeWidth="3.4" strokeLinejoin="round">
          {[12, 6, 0].map((y) => (
            <path
              key={y}
              transform={"translate(0 " + y * 1.55 + ")"}
              fill={y === 6 ? "white" : "#c1f127"}
              d="M28 6 50 16 28 26 6 16Z"
            />
          ))}
        </g>,
        <g>
          <path
            fill="#ff4829"
            d="M27 3c0 11-11 13-9 24-4-2-5-6-5-10C-6 47 30 62 44 44q12-13-5-32 1 8-4 10Q36 12 27 3"
          />
          <path
            fill="#ff941e"
            d="M27 21q-1 8-8 14-8 14 9 15 19-1 10-19l-4 6z"
          />
          <path fill="white" d="M27 33c0 6-12 10-4 16q15 4 10-8l-2 2z" />
        </g>,
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="38" cy="10" r="5.7" fill="#141815" />
          <path
            d="m9 44 10-1 7-11 9 6-7 12"
            stroke="#151815"
            strokeWidth="5.5"
          />
          <path d="m12 24 9-8 11 4 6 8 10-5" stroke="#83b900" strokeWidth="5" />
          <path d="m31 20-7 11" stroke="#a3d900" strokeWidth="9" />
        </g>,
        <g fill="none" strokeWidth="5">
          <circle cx="28" cy="28" r="21" stroke="#93c800" />
          <circle cx="28" cy="28" r="12" stroke="#191c19" />
          <circle cx="28" cy="28" r="5" fill="#a3da00" />
        </g>,
      ][i] || null}
    </svg>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function move<T>(items: T[], from: number, to: number) {
  const result = items.slice();
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}
export function SortList<T extends { id: string; name: string }>({
  items,
  edit,
  change,
  subtitle,
}: {
  items: T[];
  edit: (item: T) => void;
  change: (items: T[]) => void;
  subtitle: (item: T) => string;
}) {
  const drag = useRef(-1);
  return items.map((item, i) => (
    <div
      className="row item"
      draggable
      onDragStart={() => (drag.current = i)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => {
        if (drag.current >= 0) change(move(items, drag.current, i));
      }}
      onDragEnd={() => (drag.current = -1)}
      key={item.id}
    >
      <GripVertical size={16} />
      <button className="label" onClick={() => edit(item)}>
        {item.name}
        <small>{subtitle(item)}</small>
      </button>
      <button
        disabled={!i}
        aria-label="Move up"
        onClick={() => change(move(items, i, i - 1))}
      >
        <ArrowUp />
      </button>
      <button
        disabled={i === items.length - 1}
        aria-label="Move down"
        onClick={() => change(move(items, i, i + 1))}
      >
        <ArrowDown />
      </button>
      <button
        className="danger"
        aria-label={"Delete " + item.name}
        onClick={() => change(items.filter((_, j) => i !== j))}
      >
        <Trash2 />
      </button>
    </div>
  ));
}
