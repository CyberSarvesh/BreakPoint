import "katex/dist/katex.min.css";
import { useState } from "react";
import { CurveEditor } from "./CurveEditor";
import { LevelShell } from "./LevelShell";
import { type CurveLevel, type Level, levelById } from "./levels";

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

export function App() {
  const [id] = useState(2);
  const level = levelById(id);
  return <Screen key={level.id} level={level} />;
}
