import "katex/dist/katex.min.css";
import { useState } from "react";
import { CurveEditor } from "./CurveEditor";
import { LevelShell } from "./LevelShell";
import { type CurveLevel, FIRST_LEVEL, type Level, levelById } from "./levels";

function CurveScreen({ level }: { level: CurveLevel }) {
  const [curve, setCurve] = useState(level.start);
  return (
    <LevelShell level={level} result={level.check(curve)} onReset={() => setCurve(level.start())}>
      <CurveEditor curve={curve} onChange={setCurve} slopes={level.slopes} />
    </LevelShell>
  );
}

function Screen({ level }: { level: Level }) {
  return <CurveScreen level={level} />;
}

/** Open on level 2 (the hook), or on the level named in the URL, e.g. #3. */
function idFromHash(): number {
  try {
    return Number(window.location.hash.slice(1)) || FIRST_LEVEL;
  } catch {
    return FIRST_LEVEL;
  }
}

export function App() {
  const [id] = useState(idFromHash);
  const level = levelById(id);
  return <Screen key={level.id} level={level} />;
}
