import { useEffect } from 'react';
import { inp, lbl, Field, Check, csv, parseCsv } from './editorShared';
import { useEditorTransformationStore, newTransformationId } from '../../stores/editorTransformationStore';
import { useTransformationPreviewStore } from '../../stores/transformationPreviewStore';
import { useSceneEditStore } from '../../stores/sceneEditStore';
import { bakeSlots } from '../../game/transformation/transformationSlotEdit';
import { transformModelSlotKey } from '../../game/transformation/transformPartKey';
import {
  TRANSFORMATION_STAGE_TYPES, CAMERA_SHOT_TYPES, EFFECT_TYPES, MODEL_SLOTS, TRANSFORMATION_MODES,
} from '../../types/game/transformation';
import type {
  TransformationDefinition, TransformationStage, TransformationCameraShot, TransformationEffectTrack,
  TransformationStageType, CameraShotType, EffectType, ModelSlot,
} from '../../types/game/transformation';

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

const Num = ({ label, value, step = 0.1, onChange }: { label: string; value: number | undefined; step?: number; onChange: (v: number) => void }) => (
  <Field label={label}><input type="number" step={step} className={inp} value={value ?? 0} onChange={(e) => onChange(Number(e.target.value) || 0)} /></Field>
);
const Txt = ({ label, value, onChange }: { label: string; value: string | undefined; onChange: (v: string) => void }) => (
  <Field label={label}><input className={inp} value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></Field>
);
const Col = ({ label, value, onChange }: { label: string; value: string | undefined; onChange: (v: string) => void }) => (
  <Field label={label}><input type="color" className="h-7 w-full rounded bg-slate-800" value={value ?? '#ffffff'} onChange={(e) => onChange(e.target.value)} /></Field>
);
function Sel<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return <Field label={label}><select className={inp} value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></Field>;
}
const Row = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-3 gap-2">{children}</div>;
const Section = ({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) => (
  <div className="rounded border border-slate-800 bg-slate-950/40 p-2">
    <div className="mb-1 flex items-center justify-between"><span className={lbl}>{title}</span><button onClick={onAdd} className="rounded bg-sky-700 px-2 py-0.5 text-[11px] text-white hover:bg-sky-600">＋ Add</button></div>
    <div className="flex flex-col gap-2">{children}</div>
  </div>
);
const Del = ({ onClick }: { onClick: () => void }) => <button onClick={onClick} className="rounded bg-rose-800/60 px-2 py-0.5 text-[10px] text-rose-100 hover:bg-rose-700">Remove</button>;

// 🔁 Transform — POLI-native editor for the staged transformation timeline (stages · camera shots · effect
// tracks · backdrop · durations · showcase) with live preview (the world shows the selected timeline in Edit
// Mode). Edits write straight to the editable store; Play (G) reads the same store.
export const TransformationEditorTab = () => {
  const items = useEditorTransformationStore((s) => s.items);
  const timelineId = useTransformationPreviewStore((s) => s.timelineId);
  const preview = useTransformationPreviewStore();
  const def = items.find((t) => t.id === timelineId) ?? items[0];

  // Select the first timeline on open; clear the preview when leaving the tab (so the world returns to normal).
  useEffect(() => {
    if (!useTransformationPreviewStore.getState().timelineId && items[0]) preview.setTimeline(items[0].id);
    return () => useTransformationPreviewStore.getState().setTimeline(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!def) return <div className="p-2 text-xs text-slate-400">No timelines.</div>;
  const store = useEditorTransformationStore.getState();
  const patch = (p: Partial<TransformationDefinition>) => store.update(def.id, p);
  const setStage = (i: number, p: Partial<TransformationStage>) => patch({ stages: def.stages.map((s, idx) => (idx === i ? { ...s, ...p, params: { ...s.params, ...(p.params ?? {}) } } : s)) });
  const setShot = (i: number, p: Partial<TransformationCameraShot>) => patch({ cameraShots: def.cameraShots.map((s, idx) => (idx === i ? { ...s, ...p } : s)) });
  const setFx = (i: number, p: Partial<TransformationEffectTrack>) => patch({ effectTracks: def.effectTracks.map((s, idx) => (idx === i ? { ...s, ...p } : s)) });

  // Bake the slot-gizmo drags (paused/at-rest: drag the vehicle/robot models with the gizmo) into the timeline.
  const bakePlacement = () => {
    const res = bakeSlots(def, useSceneEditStore.getState().overrides);
    if (!res) return;
    store.update(def.id, { modelSlotOffsets: res.modelSlotOffsets });
    const setOv = useSceneEditStore.getState().setOverride;
    for (const k of res.clearKeys) setOv(k, { position: undefined, rotation: undefined, scale: undefined });
  };
  const resetPlacement = () => {
    store.update(def.id, { modelSlotOffsets: {} });
    const setOv = useSceneEditStore.getState().setOverride;
    for (const slot of ['plane', 'robot'] as const) setOv(transformModelSlotKey(def.id, slot), { position: undefined, rotation: undefined, scale: undefined });
  };

  return (
    <div className="flex flex-col gap-3 p-1 text-xs text-slate-200">
      {/* timeline bar */}
      <div className="flex items-center gap-2">
        <select className={inp} value={def.id} onChange={(e) => preview.setTimeline(e.target.value)}>
          {items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <button onClick={() => { const id = newTransformationId(); store.upsert({ ...JSON.parse(JSON.stringify(def)), id, name: 'New Timeline' }); preview.setTimeline(id); }} className="rounded bg-slate-700 px-2 py-1 text-[11px] hover:bg-slate-600">New</button>
        <button onClick={() => { const id = store.duplicate(def.id); if (id) preview.setTimeline(id); }} className="rounded bg-slate-700 px-2 py-1 text-[11px] hover:bg-slate-600">Duplicate</button>
        <button disabled={items.length <= 1} onClick={() => { store.remove(def.id); preview.setTimeline(useEditorTransformationStore.getState().items[0]?.id ?? null); }} className="rounded bg-rose-800/60 px-2 py-1 text-[11px] disabled:opacity-40">Delete</button>
      </div>

      {/* preview transport */}
      <div className="rounded border border-slate-800 bg-slate-950/40 p-2">
        <div className="mb-1 flex items-center gap-2">
          <Sel label="Mode" value={preview.mode} options={TRANSFORMATION_MODES} onChange={preview.setMode} />
          <div className="flex items-end gap-1">
            <button onClick={preview.play} className="rounded bg-emerald-700 px-2 py-1 text-[11px] text-white">▶ Play</button>
            <button onClick={preview.pause} className="rounded bg-amber-700 px-2 py-1 text-[11px] text-white">⏸</button>
            <button onClick={preview.stop} className="rounded bg-slate-700 px-2 py-1 text-[11px] text-white">⏹</button>
          </div>
        </div>
        <input type="range" min={0} max={def.totalDurationSec} step={0.05} value={Math.min(preview.time, def.totalDurationSec)} onChange={(e) => preview.scrub(Number(e.target.value))} className="w-full accent-sky-500" />
        <div className="text-[10px] text-slate-500">t = {preview.time.toFixed(2)} / {def.totalDurationSec}s · Play = cinematic camera; paused = drag the model gizmos</div>
      </div>

      {/* model placement (gizmo) — paused/at rest, click a model + drag the W/E/R gizmo, then Bake */}
      <div className="flex items-center gap-2 rounded border border-slate-800 bg-slate-950/40 p-2">
        <span className={lbl}>Model placement</span>
        <button onClick={bakePlacement} className="rounded bg-emerald-700 px-2 py-1 text-[11px] text-white hover:bg-emerald-600">Bake gizmo → offsets</button>
        <button onClick={resetPlacement} className="rounded bg-slate-700 px-2 py-1 text-[11px] hover:bg-slate-600">Reset</button>
        <span className="text-[10px] text-slate-500">Pause, click a model, drag the gizmo, then Bake.</span>
      </div>

      {/* definition */}
      <Row>
        <Txt label="Name" value={def.name} onChange={(v) => patch({ name: v })} />
        <Num label="Total (s)" value={def.totalDurationSec} onChange={(v) => patch({ totalDurationSec: v })} />
        <Num label="Quick (s)" value={def.quickDurationSec} onChange={(v) => patch({ quickDurationSec: v })} />
      </Row>
      <Row>
        <Col label="Backdrop" value={def.backdropColor} onChange={(v) => patch({ backdropColor: v })} />
        <Col label="Particle" value={def.particleColor} onChange={(v) => patch({ particleColor: v })} />
        <Num label="Model scale" value={def.modelScale} onChange={(v) => patch({ modelScale: v })} />
      </Row>
      <Row>
        <Num label="Base yaw°" value={def.baseYawDeg} onChange={(v) => patch({ baseYawDeg: v })} />
        <Num label="Showcase °/s" value={def.interactionShowcase.rotateSpeedDeg} onChange={(v) => patch({ interactionShowcase: { ...def.interactionShowcase, rotateSpeedDeg: v } })} />
        <div className="flex items-end"><Check label="Showcase" checked={def.interactionShowcase.enabled} onChange={(v) => patch({ interactionShowcase: { ...def.interactionShowcase, enabled: v } })} /></div>
      </Row>
      <Txt label="Showcase poses (csv)" value={csv(def.interactionShowcase.poses)} onChange={(v) => patch({ interactionShowcase: { ...def.interactionShowcase, poses: parseCsv(v) } })} />

      {/* stages */}
      <Section title={`Stages (${def.stages.length})`} onAdd={() => patch({ stages: [...def.stages, { id: uid('st'), type: 'effect-burst', startTime: 0, duration: 0.5, enabled: true, params: {} }] })}>
        {def.stages.map((s, i) => (
          <div key={s.id} className="rounded border border-slate-800 p-1.5">
            <Row>
              <Sel label="Type" value={s.type} options={TRANSFORMATION_STAGE_TYPES} onChange={(v: TransformationStageType) => setStage(i, { type: v })} />
              <Num label="Start" value={s.startTime} onChange={(v) => setStage(i, { startTime: v })} />
              <Num label="Dur" value={s.duration} onChange={(v) => setStage(i, { duration: v })} />
            </Row>
            <Row>
              <Txt label="Label" value={s.label} onChange={(v) => setStage(i, { label: v })} />
              {(s.type === 'model-swap' || s.type === 'model-visibility') && (
                <Sel label="Model slot" value={(s.params.modelSlot ?? 'robot') as ModelSlot} options={MODEL_SLOTS} onChange={(v: ModelSlot) => setStage(i, { params: { modelSlot: v } })} />
              )}
              {s.type === 'backdrop-shift' && <Num label="Backdrop" value={s.params.backdropIntensity} step={0.1} onChange={(v) => setStage(i, { params: { backdropIntensity: v } })} />}
              {(s.type === 'effect-burst' || s.type === 'energy-ring' || s.type === 'speed-line-burst') && <Num label="Intensity" value={s.params.intensity} onChange={(v) => setStage(i, { params: { intensity: v } })} />}
            </Row>
            <div className="mt-1 flex items-center gap-3">
              <Check label="Enabled" checked={s.enabled} onChange={(v) => setStage(i, { enabled: v })} />
              <Check label="Essential" checked={!!s.essential} onChange={(v) => setStage(i, { essential: v })} />
              <div className="ml-auto"><Del onClick={() => patch({ stages: def.stages.filter((_, idx) => idx !== i) })} /></div>
            </div>
          </div>
        ))}
      </Section>

      {/* camera shots */}
      <Section title={`Camera shots (${def.cameraShots.length})`} onAdd={() => patch({ cameraShots: [...def.cameraShots, { id: uid('cs'), type: 'orbit', startTime: 0, duration: 2, distance: 6, height: 1.8, angle: 0, fov: 50 }] })}>
        {def.cameraShots.map((s, i) => (
          <div key={s.id} className="rounded border border-slate-800 p-1.5">
            <Row>
              <Sel label="Type" value={s.type} options={CAMERA_SHOT_TYPES} onChange={(v: CameraShotType) => setShot(i, { type: v })} />
              <Num label="Start" value={s.startTime} onChange={(v) => setShot(i, { startTime: v })} />
              <Num label="Dur" value={s.duration} onChange={(v) => setShot(i, { duration: v })} />
            </Row>
            <Row>
              <Num label="Dist" value={s.distance} onChange={(v) => setShot(i, { distance: v })} />
              <Num label="Height" value={s.height} onChange={(v) => setShot(i, { height: v })} />
              <Num label="Angle°" value={s.angle} step={1} onChange={(v) => setShot(i, { angle: v })} />
            </Row>
            <Row>
              <Num label="FOV" value={s.fov} step={1} onChange={(v) => setShot(i, { fov: v })} />
              <Num label="Shake" value={s.shakeIntensity} step={0.01} onChange={(v) => setShot(i, { shakeIntensity: v })} />
              <div className="flex items-end justify-end"><Del onClick={() => patch({ cameraShots: def.cameraShots.filter((_, idx) => idx !== i) })} /></div>
            </Row>
          </div>
        ))}
      </Section>

      {/* effect tracks */}
      <Section title={`Effects (${def.effectTracks.length})`} onAdd={() => patch({ effectTracks: [...def.effectTracks, { id: uid('fx'), type: 'energy-ring', startTime: 0, duration: 1, color: '#7fd0ff' }] })}>
        {def.effectTracks.map((s, i) => (
          <div key={s.id} className="rounded border border-slate-800 p-1.5">
            <Row>
              <Sel label="Type" value={s.type} options={EFFECT_TYPES} onChange={(v: EffectType) => setFx(i, { type: v })} />
              <Num label="Start" value={s.startTime} onChange={(v) => setFx(i, { startTime: v })} />
              <Num label="Dur" value={s.duration} onChange={(v) => setFx(i, { duration: v })} />
            </Row>
            <Row>
              <Col label="Color" value={s.color} onChange={(v) => setFx(i, { color: v })} />
              <Num label="Intensity" value={s.intensity} onChange={(v) => setFx(i, { intensity: v })} />
              <Num label="Scale" value={s.scale} onChange={(v) => setFx(i, { scale: v })} />
            </Row>
            {s.type === 'ghost-burst' && (
              <Row>
                <Num label="Ghosts" value={s.ghostCount} step={1} onChange={(v) => setFx(i, { ghostCount: v })} />
                <Num label="Spread" value={s.ghostSpread} step={1} onChange={(v) => setFx(i, { ghostSpread: v })} />
                <div className="flex items-end justify-end"><Del onClick={() => patch({ effectTracks: def.effectTracks.filter((_, idx) => idx !== i) })} /></div>
              </Row>
            )}
            {s.type !== 'ghost-burst' && <div className="mt-1 flex justify-end"><Del onClick={() => patch({ effectTracks: def.effectTracks.filter((_, idx) => idx !== i) })} /></div>}
          </div>
        ))}
      </Section>
    </div>
  );
};
