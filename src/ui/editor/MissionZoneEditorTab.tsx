import { useEditorMissionZoneStore } from '../../stores/editorMissionZoneStore';
import type { MissionZoneType, ZoneSegmentType } from '../../types/missionZone';
import { Field, inp, lbl, Check, csv, parseCsv } from './editorShared';

// 🧭 Mission Zones editor (v1) — Mission Zone list + form, Segment list + form, marker positions. No drag gizmo
// (markers are clickable in 3D to select a segment here). Objectives/conditions/unlock-rules edit via the
// domain's JSON ⬇/📋/⬆ strip (full depth); segments reference them by id (comma lists).
const ZONE_TYPES: MissionZoneType[] = ['rescueIncident', 'combatExploration', 'repairOperation', 'trafficControl', 'environmentHazard', 'mixed'];
const SEGMENT_TYPES: ZoneSegmentType[] = ['entry', 'navigation', 'rescue', 'repair', 'combatPlaceholder', 'hazard', 'supply', 'final'];
const num = (v: string, d = 0) => { const n = parseFloat(v); return Number.isNaN(n) ? d : n; };

export const MissionZoneEditorTab = () => {
  const zones = useEditorMissionZoneStore((s) => s.zones);
  const segments = useEditorMissionZoneStore((s) => s.segments);
  const selectedZoneId = useEditorMissionZoneStore((s) => s.selectedZoneId);
  const selectedSegmentId = useEditorMissionZoneStore((s) => s.selectedSegmentId);
  const st = useEditorMissionZoneStore.getState();
  const zone = zones.find((z) => z.id === selectedZoneId) ?? zones[0];
  const zoneSegs = zone ? segments.filter((s) => s.missionZoneId === zone.id).sort((a, b) => a.order - b.order) : [];
  const seg = zoneSegs.find((s) => s.id === selectedSegmentId);

  return (
    <div className="space-y-3 text-xs">
      {/* ── Mission Zone list ── */}
      <div className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5">
        <span className={lbl}>🧭 Mission Zones ({zones.length})</span>
        <button onClick={() => st.addZone('rescue_hq')} className="rounded bg-emerald-700/30 px-2 py-0.5 text-[11px] text-emerald-100 hover:bg-emerald-700/50">➕ zone</button>
      </div>
      <div className="flex flex-wrap gap-1">
        {zones.map((z) => (
          <button key={z.id} onClick={() => st.selectZone(z.id)} className={`rounded px-2 py-0.5 text-[10px] ${(zone?.id === z.id) ? 'bg-violet-600/40 text-violet-50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>{z.enabled ? '' : '∅ '}{z.title}</button>
        ))}
      </div>

      {zone && (
        <div className="space-y-1.5 rounded-lg border border-slate-700/60 bg-slate-900/40 p-2">
          <div className="flex items-center gap-1.5">
            <input value={zone.title} onChange={(e) => st.updateZone(zone.id, { title: e.target.value })} className={inp + ' flex-1'} placeholder="zone title" />
            <button onClick={() => st.duplicateZone(zone.id)} title="Duplicate" className="rounded px-1 text-[11px] text-sky-300 hover:bg-slate-800">⧉</button>
            <button onClick={() => st.removeZone(zone.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
          </div>
          <Field label="description"><input value={zone.description} onChange={(e) => st.updateZone(zone.id, { description: e.target.value })} className={inp} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="zone type"><select value={zone.zoneType} onChange={(e) => st.updateZone(zone.id, { zoneType: e.target.value as MissionZoneType })} className={inp}>{ZONE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></Field>
            <Field label="location (area id)"><input value={zone.locationId} onChange={(e) => st.updateZone(zone.id, { locationId: e.target.value })} className={inp} /></Field>
            <Field label="entry segment id"><input value={zone.entrySegmentId} onChange={(e) => st.updateZone(zone.id, { entrySegmentId: e.target.value })} className={inp} /></Field>
            <Field label="final segment id"><input value={zone.finalSegmentId} onChange={(e) => st.updateZone(zone.id, { finalSegmentId: e.target.value })} className={inp} /></Field>
          </div>
          <Field label="recommended characters"><input value={csv(zone.recommendedCharacters)} onChange={(e) => st.updateZone(zone.id, { recommendedCharacters: parseCsv(e.target.value) })} className={inp} /></Field>
          <Field label="tags"><input value={csv(zone.editModeMetadata.tags)} onChange={(e) => st.updateZone(zone.id, { editModeMetadata: { ...zone.editModeMetadata, tags: parseCsv(e.target.value) } })} className={inp} /></Field>
          <div className="flex flex-wrap gap-3">
            <Check label="enabled" checked={zone.enabled} onChange={(v) => st.updateZone(zone.id, { enabled: v })} />
            <Check label="auto-start on enter" checked={!!zone.autoStartOnEnter} onChange={(v) => st.updateZone(zone.id, { autoStartOnEnter: v })} />
          </div>

          {/* ── Segment list ── */}
          <div className="rounded border border-slate-700/50 bg-slate-900/50 p-1.5">
            <div className="flex items-center justify-between"><span className={lbl}>segments ({zoneSegs.length})</span>
              <button onClick={() => st.addSegment(zone.id)} className="rounded bg-sky-700/30 px-1.5 text-[11px] text-sky-100 hover:bg-sky-700/50">➕ segment</button></div>
            {zoneSegs.map((s, i) => (
              <div key={s.id} className="mt-1 flex items-center gap-1">
                <span className="w-5 shrink-0 text-center text-[11px] font-bold text-sky-300">{i + 1}</span>
                <button onClick={() => st.selectSegment(s.id)} className={`flex-1 truncate rounded px-1.5 py-0.5 text-left text-[11px] ${selectedSegmentId === s.id ? 'bg-violet-600/30 text-violet-100' : 'text-slate-300 hover:bg-slate-800'}`}>{s.title} <span className="text-[9px] text-slate-500">· {s.segmentType}</span></button>
                <button onClick={() => st.moveSegment(s.id, -1)} className="rounded px-1 text-[11px] text-slate-300 hover:bg-slate-800">▲</button>
                <button onClick={() => st.moveSegment(s.id, 1)} className="rounded px-1 text-[11px] text-slate-300 hover:bg-slate-800">▼</button>
                <button onClick={() => st.removeSegment(s.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Segment form ── */}
      {seg && (
        <div className="space-y-1.5 rounded-lg border border-sky-700/40 bg-slate-900/40 p-2">
          <div className="flex items-center gap-1.5">
            <span className={lbl}>Segment</span>
            <input value={seg.title} onChange={(e) => st.updateSegment(seg.id, { title: e.target.value })} className={inp + ' flex-1'} placeholder="segment title" />
          </div>
          <Field label="description"><input value={seg.description} onChange={(e) => st.updateSegment(seg.id, { description: e.target.value })} className={inp} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="segment type"><select value={seg.segmentType} onChange={(e) => st.updateSegment(seg.id, { segmentType: e.target.value as ZoneSegmentType })} className={inp}>{SEGMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></Field>
            <Field label="order"><input type="number" step={1} value={seg.order} onChange={(e) => st.updateSegment(seg.id, { order: Math.round(num(e.target.value)) })} className={inp} /></Field>
          </div>
          <Field label="objective ids"><input value={csv(seg.objectiveIds)} onChange={(e) => st.updateSegment(seg.id, { objectiveIds: parseCsv(e.target.value) })} className={inp} /></Field>
          <Field label="completion condition ids"><input value={csv(seg.completionConditionIds)} onChange={(e) => st.updateSegment(seg.id, { completionConditionIds: parseCsv(e.target.value) })} className={inp} /></Field>
          <Field label="unlocks segment ids"><input value={csv(seg.unlocksSegmentIds)} onChange={(e) => st.updateSegment(seg.id, { unlocksSegmentIds: parseCsv(e.target.value) })} className={inp} /></Field>
          <Field label="marker position (x / y / z)">
            <div className="flex gap-1">
              {([0, 1, 2] as const).map((a) => (
                <input key={a} type="number" step={0.5} value={(seg.editModeMetadata.markerPosition ?? [0, 0, 0])[a]} className={inp + ' w-0 flex-1'} onChange={(e) => {
                  const next = [...(seg.editModeMetadata.markerPosition ?? [0, 0, 0])] as [number, number, number]; next[a] = num(e.target.value);
                  st.updateSegment(seg.id, { editModeMetadata: { ...seg.editModeMetadata, markerPosition: next } });
                }} />
              ))}
            </div>
          </Field>
          <div className="flex flex-wrap gap-3">
            <Check label="optional" checked={seg.isOptional} onChange={(v) => st.updateSegment(seg.id, { isOptional: v })} />
            <Check label="can return to previous" checked={seg.canReturnToPrevious} onChange={(v) => st.updateSegment(seg.id, { canReturnToPrevious: v })} />
          </div>
          <Field label="tags"><input value={csv(seg.editModeMetadata.tags)} onChange={(e) => st.updateSegment(seg.id, { editModeMetadata: { ...seg.editModeMetadata, tags: parseCsv(e.target.value) } })} className={inp} /></Field>
        </div>
      )}
      <div className="text-[9px] text-slate-500">Objectives / conditions / unlock-rules edit via the 🧩 JSON strip above (full depth). Click a segment marker in 3D (Edit Mode) to select it here. Play-test via 🧪 Debug → Mission Zone.</div>
    </div>
  );
};
