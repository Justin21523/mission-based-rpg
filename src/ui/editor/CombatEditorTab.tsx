import { useState } from 'react';
import { usePlayerStore } from '../../stores/playerStore';
import { useEditorEnemyStore } from '../../stores/editorEnemyStore';
import { useEditorSkillStore } from '../../stores/editorSkillStore';
import { useEditorDefenseStore } from '../../stores/editorDefenseStore';
import { useEditorZoneStore } from '../../stores/editorZoneStore';
import { useEditorSupplyStationStore } from '../../stores/editorSupplyStationStore';
import { useEditorObstacleStore } from '../../stores/editorObstacleStore';
import { useEditorCoopStore } from '../../stores/editorCoopStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { THREAT_KINDS, THREAT_BEHAVIORS, THREAT_WEAKNESSES, ATTACK_EFFECT_TYPES, type ThreatKind, type ThreatBehavior, type ThreatWeakness, type ThreatAttackEffect, type ThreatPhase } from '../../types/threat';
import { ZONE_KINDS, type ZoneKind } from '../../types/zone';
import type { ObstacleWeakness } from '../../types/obstacle';
import { Field, inp, lbl, Check } from './editorShared';

// ⚔ Combat tab — authoring for the combat-depth slice: Enemies (ThreatEntity spawns), Skill (attack/charge/break
// tuning) and Defense (parry/block/dodge tuning). Mirrors the multi-section TracksEditorTab pattern. Character
// supers stay in the 🤖 POLI tab. The skirmish (🧪 Debug → ▶ Combat slice) reads the Enemies list at start.
type Section = 'enemies' | 'skill' | 'defense' | 'levels' | 'stations' | 'obstacles' | 'coop';
const num = (v: string, d = 0) => { const n = parseFloat(v); return Number.isNaN(n) ? d : n; };
const BEHAVIORS = THREAT_BEHAVIORS;             // threat behaviours (full catalogue)
const WEAKNESSES: ThreatWeakness[] = ['impact', 'break']; // obstacle weaknesses (kept narrow for the obstacle form)

// Build a default attackEffect when the editor switches effect type.
function defaultEffect(type: ThreatAttackEffect['type']): ThreatAttackEffect {
  switch (type) {
    case 'knockback': return { type: 'knockback', strength: 8 };
    case 'timerDrain': return { type: 'timerDrain', seconds: 2 };
    case 'slow': return { type: 'slow', factor: 0.5, seconds: 2 };
    case 'energyDrain': return { type: 'energyDrain', amount: 15 };
  }
}
const SECTION_LABEL: Record<Section, string> = {
  enemies: '👾 Enemies', skill: '💥 Skill', defense: '🛡 Defense',
  levels: '🗺 Levels', stations: '🟢 Stations', obstacles: '🧱 Obstacles', coop: '🤝 Co-op',
};

// A zone-gate <select>: "(area-resident)" + every zone across all levels.
const ZoneGateSelect = ({ value, onChange }: { value: string | undefined; onChange: (v: string | undefined) => void }) => {
  const levels = useEditorZoneStore((s) => s.levels);
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} className={inp}>
      <option value="">(area-resident)</option>
      {levels.flatMap((l) => l.zones.map((z) => <option key={z.id} value={z.id}>{l.name} · {z.name}</option>))}
    </select>
  );
};

export const CombatEditorTab = () => {
  const [section, setSection] = useState<Section>('enemies');
  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-1">
        {(Object.keys(SECTION_LABEL) as Section[]).map((s) => (
          <button key={s} onClick={() => setSection(s)} className={`rounded px-2.5 py-1 text-[11px] font-semibold ${section === s ? 'bg-violet-600/30 text-violet-100' : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'}`}>
            {SECTION_LABEL[s]}
          </button>
        ))}
      </div>
      {section === 'enemies' ? <EnemiesSection /> : section === 'skill' ? <SkillSection /> : section === 'defense' ? <DefenseSection />
        : section === 'levels' ? <LevelsSection /> : section === 'stations' ? <StationsSection /> : section === 'obstacles' ? <ObstaclesSection /> : <CoopSection />}
    </div>
  );
};

// Boss phase machine editor (rows of atHpPct / statMult / newBehavior / addShield).
const PhasesEditor = ({ threatId, phases }: { threatId: string; phases?: ThreatPhase[] }) => {
  const st = useEditorEnemyStore.getState();
  const list = phases ?? [];
  const setPhases = (next: ThreatPhase[]) => st.updateThreat(threatId, { phases: next.length ? next : undefined });
  const patch = (i: number, p: Partial<ThreatPhase>) => { const n = [...list]; n[i] = { ...list[i], ...p }; setPhases(n); };
  return (
    <div className="space-y-1 rounded-lg border border-fuchsia-800/40 bg-fuchsia-950/20 p-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-fuchsia-200">Boss phases ({list.length})</span>
        <button onClick={() => setPhases([...list, { atHpPct: 0.6, statMult: 1.3 }])} className="rounded bg-fuchsia-800/40 px-1.5 text-[10px] text-fuchsia-100 hover:bg-fuchsia-700/50">➕ phase</button>
      </div>
      {list.map((ph, i) => (
        <div key={i} className="flex items-end gap-1">
          <Field label="at hp %"><input type="number" step={0.05} value={ph.atHpPct} onChange={(e) => patch(i, { atHpPct: num(e.target.value, 0.5) })} className={inp} /></Field>
          <Field label="stat ×"><input type="number" step={0.1} value={ph.statMult} onChange={(e) => patch(i, { statMult: num(e.target.value, 1) })} className={inp} /></Field>
          <Field label="behavior"><select value={ph.newBehavior ?? ''} onChange={(e) => patch(i, { newBehavior: (e.target.value || undefined) as ThreatBehavior | undefined })} className={inp}><option value="">(keep)</option>{BEHAVIORS.map((b) => <option key={b} value={b}>{b}</option>)}</select></Field>
          <label className="flex shrink-0 items-center gap-1 pb-1 text-[10px] text-slate-300"><input type="checkbox" checked={!!ph.addShield} onChange={(e) => patch(i, { addShield: e.target.checked })} />shield</label>
          <button onClick={() => setPhases(list.filter((_, j) => j !== i))} className="shrink-0 rounded px-1 pb-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
        </div>
      ))}
    </div>
  );
};

// ── Enemies (ThreatSpawnDef list) ────────────────────────────────────────────
const EnemiesSection = () => {
  const threats = useEditorEnemyStore((s) => s.threats);
  const st = useEditorEnemyStore.getState();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5">
        <span className={lbl}>👾 Threats ({threats.length})</span>
        <button onClick={() => st.addThreat()} className="rounded bg-emerald-700/30 px-2 py-0.5 text-[11px] text-emerald-100 hover:bg-emerald-700/50">➕ threat</button>
      </div>
      {threats.length === 0 && <div className="text-[11px] text-slate-500">No threats yet — the skirmish would spawn none.</div>}
      {threats.map((t) => {
        const eff = t.attackEffect;
        return (
          <div key={t.id} className="space-y-1.5 rounded-lg border border-slate-700/60 bg-slate-900/40 p-2">
            <div className="flex items-center gap-1.5">
              <input type="color" value={t.color} onChange={(e) => st.updateThreat(t.id, { color: e.target.value })} className="h-6 w-7 shrink-0 rounded bg-slate-800" />
              <span className="flex-1 text-[11px] text-slate-400">{t.id}</span>
              <button onClick={() => st.duplicateThreat(t.id)} title="Duplicate" className="rounded px-1 text-[11px] text-sky-300 hover:bg-slate-800">⧉</button>
              <button onClick={() => st.removeThreat(t.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="kind"><select value={t.threatKind} onChange={(e) => st.updateThreat(t.id, { threatKind: e.target.value as ThreatKind })} className={inp}>{THREAT_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}</select></Field>
              <Field label="behavior"><select value={t.behavior} onChange={(e) => st.updateThreat(t.id, { behavior: e.target.value as ThreatBehavior })} className={inp}>{BEHAVIORS.map((b) => <option key={b} value={b}>{b}</option>)}</select></Field>
              <Field label="integrity (hp)"><input type="number" step={5} value={t.hp} onChange={(e) => st.updateThreat(t.id, { hp: num(e.target.value, 1) })} className={inp} /></Field>
              <Field label="defense"><input type="number" step={1} value={t.defense} onChange={(e) => st.updateThreat(t.id, { defense: num(e.target.value) })} className={inp} /></Field>
              <Field label="weakness"><select value={t.weakness} onChange={(e) => st.updateThreat(t.id, { weakness: e.target.value as ThreatWeakness })} className={inp}>{THREAT_WEAKNESSES.map((w) => <option key={w} value={w}>{w}</option>)}</select></Field>
              <Field label="move speed"><input type="number" step={0.2} value={t.moveSpeed} onChange={(e) => st.updateThreat(t.id, { moveSpeed: num(e.target.value) })} className={inp} /></Field>
              <Field label="aggro range"><input type="number" step={1} value={t.aggroRange} onChange={(e) => st.updateThreat(t.id, { aggroRange: num(e.target.value) })} className={inp} /></Field>
              <Field label="attack range"><input type="number" step={0.5} value={t.attackRange} onChange={(e) => st.updateThreat(t.id, { attackRange: num(e.target.value) })} className={inp} /></Field>
              <Field label="attack rate (s)"><input type="number" step={0.1} value={t.attackRate} onChange={(e) => st.updateThreat(t.id, { attackRate: num(e.target.value, 1) })} className={inp} /></Field>
              <Field label="attack effect"><select value={eff.type} onChange={(e) => st.updateThreat(t.id, { attackEffect: defaultEffect(e.target.value as ThreatAttackEffect['type']) })} className={inp}>{ATTACK_EFFECT_TYPES.map((k) => <option key={k} value={k}>{k}</option>)}</select></Field>
              {eff.type === 'knockback' && <Field label="knockback strength"><input type="number" step={0.5} value={eff.strength} onChange={(e) => st.updateThreat(t.id, { attackEffect: { type: 'knockback', strength: num(e.target.value) } })} className={inp} /></Field>}
              {eff.type === 'timerDrain' && <Field label="timer drain (s)"><input type="number" step={0.5} value={eff.seconds} onChange={(e) => st.updateThreat(t.id, { attackEffect: { type: 'timerDrain', seconds: num(e.target.value) } })} className={inp} /></Field>}
              {eff.type === 'slow' && <><Field label="slow ×"><input type="number" step={0.05} value={eff.factor} onChange={(e) => st.updateThreat(t.id, { attackEffect: { type: 'slow', factor: num(e.target.value, 0.5), seconds: eff.seconds } })} className={inp} /></Field>
                <Field label="slow (s)"><input type="number" step={0.5} value={eff.seconds} onChange={(e) => st.updateThreat(t.id, { attackEffect: { type: 'slow', factor: eff.factor, seconds: num(e.target.value, 2) } })} className={inp} /></Field></>}
              {eff.type === 'energyDrain' && <Field label="energy drain"><input type="number" step={1} value={eff.amount} onChange={(e) => st.updateThreat(t.id, { attackEffect: { type: 'energyDrain', amount: num(e.target.value, 15) } })} className={inp} /></Field>}
            </div>
            <Check label="shielded (needs Break to expose)" checked={t.shielded} onChange={(v) => st.updateThreat(t.id, { shielded: v })} />
            {/* Catalogue extras (optional). */}
            <div className="grid grid-cols-2 gap-2">
              <Field label="display name"><input value={t.displayName ?? ''} onChange={(e) => st.updateThreat(t.id, { displayName: e.target.value || undefined })} className={inp} placeholder="(boss bar)" /></Field>
              <Field label="visual scale"><input type="number" step={0.1} value={t.scale ?? 1} onChange={(e) => st.updateThreat(t.id, { scale: num(e.target.value, 1) })} className={inp} /></Field>
              {(t.threatKind === 'repairTower' || t.threatKind === 'repairUnit') && <>
                <Field label="heal rate (s)"><input type="number" step={0.5} value={t.healRate ?? 0} onChange={(e) => st.updateThreat(t.id, { healRate: num(e.target.value) })} className={inp} /></Field>
                <Field label="heal range"><input type="number" step={1} value={t.healRange ?? 8} onChange={(e) => st.updateThreat(t.id, { healRange: num(e.target.value, 8) })} className={inp} /></Field>
                <Field label="heal amount"><input type="number" step={1} value={t.healAmount ?? 10} onChange={(e) => st.updateThreat(t.id, { healAmount: num(e.target.value, 10) })} className={inp} /></Field>
              </>}
              {t.threatKind === 'disasterCore' && <Field label="AoE radius"><input type="number" step={0.5} value={t.aoeRadius ?? 6} onChange={(e) => st.updateThreat(t.id, { aoeRadius: num(e.target.value, 6) })} className={inp} /></Field>}
              <Field label="env link (on defeat)"><input value={t.linkedEnvState ?? ''} onChange={(e) => st.updateThreat(t.id, { linkedEnvState: e.target.value || undefined })} className={inp} placeholder="(optional)" /></Field>
              <Field label="incident link"><input value={t.linkedIncidentId ?? ''} onChange={(e) => st.updateThreat(t.id, { linkedIncidentId: e.target.value || undefined })} className={inp} placeholder="(optional)" /></Field>
            </div>
            <PhasesEditor threatId={t.id} phases={t.phases} />
            <Field label="spawn offset from player (x / y / z)">
              <div className="flex gap-1">
                {([0, 1, 2] as const).map((a) => (
                  <input key={a} type="number" step={0.5} value={t.spawnOffset[a]} className={inp + ' w-0 flex-1'} onChange={(e) => {
                    const next = [...t.spawnOffset] as [number, number, number]; next[a] = num(e.target.value); st.updateThreat(t.id, { spawnOffset: next });
                  }} />
                ))}
              </div>
            </Field>
          </div>
        );
      })}
      <div className="text-[9px] text-slate-500">Start a fight with 🧪 Debug → ▶ Combat slice. Threats spawn relative to the player. “shielded” threats need the Break attack (B) to expose before they take damage.</div>
    </div>
  );
};

// ── Skill (combat tuning config) ─────────────────────────────────────────────
const SkillSection = () => {
  const c = useEditorSkillStore();
  const set = useEditorSkillStore.getState().set;
  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5"><span className={lbl}>💥 Skill / attack tuning</span></div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="default super cost"><input type="number" step={1} value={c.defaultSuperCost} onChange={(e) => set({ defaultSuperCost: num(e.target.value) })} className={inp} /></Field>
        <Field label="charge max (s)"><input type="number" step={0.1} value={c.chargeMaxSec} onChange={(e) => set({ chargeMaxSec: num(e.target.value, 1) })} className={inp} /></Field>
        <Field label="charge max ×"><input type="number" step={0.1} value={c.chargeMaxMult} onChange={(e) => set({ chargeMaxMult: num(e.target.value, 1) })} className={inp} /></Field>
        <Field label="break cost"><input type="number" step={1} value={c.breakCost} onChange={(e) => set({ breakCost: num(e.target.value) })} className={inp} /></Field>
        <Field label="break damage"><input type="number" step={1} value={c.breakDamage} onChange={(e) => set({ breakDamage: num(e.target.value) })} className={inp} /></Field>
        <Field label="break range"><input type="number" step={0.5} value={c.breakRange} onChange={(e) => set({ breakRange: num(e.target.value) })} className={inp} /></Field>
        <Field label="ability damage (Q)"><input type="number" step={1} value={c.abilityDamage} onChange={(e) => set({ abilityDamage: num(e.target.value) })} className={inp} /></Field>
      </div>
      <button onClick={() => useEditorSkillStore.getState().reset()} className="rounded bg-slate-800/70 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-700">↺ reset to defaults</button>
      <div className="text-[9px] text-slate-500">Supers (1–6) cost energy (= the boost meter). Hold a super key to charge up to “charge max ×”. B fires the Break shield-strip. Per-character supers are edited in the 🤖 POLI tab.</div>
    </div>
  );
};

// ── Defense (parry / block / dodge tuning) ───────────────────────────────────
const DefenseSection = () => {
  const c = useEditorDefenseStore();
  const set = useEditorDefenseStore.getState().set;
  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5"><span className={lbl}>🛡 Defense tuning (no-death)</span></div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="parry window (s)"><input type="number" step={0.02} value={c.parryWindowSec} onChange={(e) => set({ parryWindowSec: num(e.target.value, 0.2) })} className={inp} /></Field>
        <Field label="dodge i-frames (s)"><input type="number" step={0.05} value={c.dodgeIFramesSec} onChange={(e) => set({ dodgeIFramesSec: num(e.target.value, 0.3) })} className={inp} /></Field>
        <Field label="counter window (s)"><input type="number" step={0.1} value={c.counterWindowSec} onChange={(e) => set({ counterWindowSec: num(e.target.value, 0.6) })} className={inp} /></Field>
        <Field label="block knockback ×"><input type="number" step={0.05} value={c.blockKnockbackMult} onChange={(e) => set({ blockKnockbackMult: num(e.target.value) })} className={inp} /></Field>
        <Field label="parry energy reward"><input type="number" step={1} value={c.parryEnergyReward} onChange={(e) => set({ parryEnergyReward: num(e.target.value) })} className={inp} /></Field>
        <Field label="telegraph (s)"><input type="number" step={0.05} value={c.telegraphSec} onChange={(e) => set({ telegraphSec: num(e.target.value, 0.5) })} className={inp} /></Field>
        <Field label="parry slow-mo (s)"><input type="number" step={0.05} value={c.parrySlowmoSec} onChange={(e) => set({ parrySlowmoSec: num(e.target.value, 0.45) })} className={inp} /></Field>
        <Field label="parry counter dmg"><input type="number" step={1} value={c.parryCounterDamage} onChange={(e) => set({ parryCounterDamage: num(e.target.value, 40) })} className={inp} /></Field>
      </div>
      <button onClick={() => useEditorDefenseStore.getState().reset()} className="rounded bg-slate-800/70 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-700">↺ reset to defaults</button>
      <div className="text-[9px] text-slate-500">Z = tap to parry (negate + reward energy + counter window) / hold to block (softens knockback). X = dodge (i-frames). The player never dies — hits only knock back / drain the timer.</div>
    </div>
  );
};

// ── Levels (staged zones) ────────────────────────────────────────────────────
const LevelsSection = () => {
  const areaId = usePlayerStore((s) => s.currentAreaId);
  const levels = useEditorZoneStore((s) => s.levels);
  const threats = useEditorEnemyStore((s) => s.threats);
  const st = useEditorZoneStore.getState();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5">
        <span className={lbl}>🗺 Levels ({levels.length})</span>
        <button onClick={() => st.addLevel(areaId)} className="rounded bg-emerald-700/30 px-2 py-0.5 text-[11px] text-emerald-100 hover:bg-emerald-700/50">➕ level (this area)</button>
      </div>
      {levels.map((l) => (
        <div key={l.id} className="space-y-1.5 rounded-lg border border-slate-700/60 bg-slate-900/40 p-2">
          <div className="flex items-center gap-1.5">
            <input value={l.name} onChange={(e) => st.updateLevel(l.id, { name: e.target.value })} className={inp + ' flex-1'} placeholder="level name" />
            <button onClick={() => st.removeLevel(l.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
          </div>
          <Field label="host area id"><input value={l.areaId} onChange={(e) => st.updateLevel(l.id, { areaId: e.target.value })} className={inp} /></Field>
          <div className="rounded border border-slate-700/50 bg-slate-900/50 p-1.5">
            <div className="flex items-center justify-between"><span className={lbl}>zones ({l.zones.length})</span>
              <button onClick={() => st.addZone(l.id, 'combat')} className="rounded bg-sky-700/30 px-1.5 text-[11px] text-sky-100 hover:bg-sky-700/50">➕ zone</button></div>
            {l.zones.map((z, i) => (
              <div key={z.id} className="mt-1 space-y-1 rounded border border-slate-700/40 p-1">
                <div className="flex items-center gap-1">
                  <span className="w-5 shrink-0 text-center text-[11px] font-bold text-sky-300">{i + 1}</span>
                  <input value={z.name} onChange={(e) => st.updateZone(l.id, z.id, { name: e.target.value })} className={inp + ' flex-1'} placeholder="zone name" />
                  <select value={z.kind} onChange={(e) => st.updateZone(l.id, z.id, { kind: e.target.value as ZoneKind })} className={inp + ' w-24'}>{ZONE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                  <button onClick={() => st.moveZone(l.id, z.id, -1)} className="rounded px-1 text-[11px] text-slate-300 hover:bg-slate-800">▲</button>
                  <button onClick={() => st.moveZone(l.id, z.id, 1)} className="rounded px-1 text-[11px] text-slate-300 hover:bg-slate-800">▼</button>
                  <button onClick={() => st.removeZone(l.id, z.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
                </div>
                {(z.kind === 'combat' || z.kind === 'boss') && (
                  <div className="flex flex-wrap gap-2 pl-6">
                    {threats.length === 0 && <span className="text-[10px] text-slate-500">No threats — add some in 👾 Enemies.</span>}
                    {threats.map((t) => {
                      const on = (z.threatIds ?? []).includes(t.id);
                      return (
                        <label key={t.id} className="flex items-center gap-1 text-[10px] text-slate-300">
                          <input type="checkbox" checked={on} onChange={(e) => {
                            const cur = z.threatIds ?? [];
                            st.updateZone(l.id, z.id, { threatIds: e.target.checked ? [...cur, t.id] : cur.filter((x) => x !== t.id) });
                          }} />{t.id}
                        </label>
                      );
                    })}
                  </div>
                )}
                {z.kind === 'explore' && (
                  <div className="grid grid-cols-4 gap-1 pl-6">
                    {([0, 1, 2] as const).map((a) => (
                      <input key={a} type="number" step={0.5} title={['exit x', 'exit y', 'exit z'][a]} value={(z.exitPoint ?? [0, 0, 0])[a]} className={inp} onChange={(e) => {
                        const next = [...(z.exitPoint ?? [0, 0, 0])] as [number, number, number]; next[a] = num(e.target.value); st.updateZone(l.id, z.id, { exitPoint: next });
                      }} />
                    ))}
                    <input type="number" step={0.5} title="radius" value={z.exitRadius ?? 3} className={inp} onChange={(e) => st.updateZone(l.id, z.id, { exitRadius: num(e.target.value, 3) })} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="text-[9px] text-slate-500">Play a level with 🧪 Debug → ▶ Start level. combat/boss zones spawn the checked threats (skirmish); explore zones clear when the player reaches the exit point (x / y / z / radius).</div>
    </div>
  );
};

// ── Supply stations ──────────────────────────────────────────────────────────
const StationsSection = () => {
  const areaId = usePlayerStore((s) => s.currentAreaId);
  const stations = useEditorSupplyStationStore((s) => s.stations);
  const st = useEditorSupplyStationStore.getState();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5">
        <span className={lbl}>🟢 Supply Stations ({stations.length})</span>
        <button onClick={() => st.addStation(areaId)} className="rounded bg-emerald-700/30 px-2 py-0.5 text-[11px] text-emerald-100 hover:bg-emerald-700/50">➕ station</button>
      </div>
      {stations.map((s) => (
        <div key={s.id} className="space-y-1.5 rounded-lg border border-slate-700/60 bg-slate-900/40 p-2">
          <div className="flex items-center gap-1.5">
            <input type="color" value={s.color} onChange={(e) => st.updateStation(s.id, { color: e.target.value })} className="h-6 w-7 shrink-0 rounded bg-slate-800" />
            <input value={s.label ?? ''} onChange={(e) => st.updateStation(s.id, { label: e.target.value })} className={inp + ' flex-1'} placeholder="label" />
            <button onClick={() => st.removeStation(s.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
          </div>
          <Field label="host area id"><input value={s.areaId} onChange={(e) => st.updateStation(s.id, { areaId: e.target.value })} className={inp} /></Field>
          <Field label="position (x / y / z)">
            <div className="flex gap-1">
              {([0, 1, 2] as const).map((a) => (
                <input key={a} type="number" step={0.5} value={s.position[a]} className={inp + ' w-0 flex-1'} onChange={(e) => {
                  const next = [...s.position] as [number, number, number]; next[a] = num(e.target.value); st.updateStation(s.id, { position: next });
                }} />
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="radius"><input type="number" step={0.5} value={s.radius} onChange={(e) => st.updateStation(s.id, { radius: num(e.target.value, 3) })} className={inp} /></Field>
            <Field label="restore energy (0 = full)"><input type="number" step={5} value={s.restoreEnergy} onChange={(e) => st.updateStation(s.id, { restoreEnergy: num(e.target.value) })} className={inp} /></Field>
            <Field label="uses (-1 = ∞)"><input type="number" step={1} value={s.usesRemaining} onChange={(e) => st.updateStation(s.id, { usesRemaining: Math.round(num(e.target.value, -1)) })} className={inp} /></Field>
            <Field label="active in zone"><ZoneGateSelect value={s.zoneId} onChange={(v) => st.updateStation(s.id, { zoneId: v })} /></Field>
            <Field label="mission segment (id)"><input value={s.missionSegmentId ?? ''} onChange={(e) => st.updateStation(s.id, { missionSegmentId: e.target.value || undefined })} className={inp} placeholder="(none)" /></Field>
          </div>
          <div className="flex flex-wrap gap-3">
            <Check label="enabled" checked={s.enabled} onChange={(v) => st.updateStation(s.id, { enabled: v })} />
            <Check label="reset super-boost" checked={s.resetSuperBoost} onChange={(v) => st.updateStation(s.id, { resetSuperBoost: v })} />
            <Check label="requires unlock (clear threats)" checked={s.requiresUnlock} onChange={(v) => st.updateStation(s.id, { requiresUnlock: v })} />
          </div>
        </div>
      ))}
      <div className="text-[9px] text-slate-500">Walk onto a pad to restore ENERGY (no HP — no-death model). Absolute positions per area.</div>
    </div>
  );
};

// ── Obstacles (destructibles) ────────────────────────────────────────────────
const ObstaclesSection = () => {
  const areaId = usePlayerStore((s) => s.currentAreaId);
  const obstacles = useEditorObstacleStore((s) => s.obstacles);
  const st = useEditorObstacleStore.getState();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5">
        <span className={lbl}>🧱 Obstacles ({obstacles.length})</span>
        <button onClick={() => st.addObstacle(areaId)} className="rounded bg-emerald-700/30 px-2 py-0.5 text-[11px] text-emerald-100 hover:bg-emerald-700/50">➕ obstacle</button>
      </div>
      {obstacles.map((o) => (
        <div key={o.id} className="space-y-1.5 rounded-lg border border-slate-700/60 bg-slate-900/40 p-2">
          <div className="flex items-center gap-1.5">
            <input type="color" value={o.color} onChange={(e) => st.updateObstacle(o.id, { color: e.target.value })} className="h-6 w-7 shrink-0 rounded bg-slate-800" />
            <input value={o.label ?? ''} onChange={(e) => st.updateObstacle(o.id, { label: e.target.value })} className={inp + ' flex-1'} placeholder="label" />
            <button onClick={() => st.removeObstacle(o.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
          </div>
          <Field label="host area id"><input value={o.areaId} onChange={(e) => st.updateObstacle(o.id, { areaId: e.target.value })} className={inp} /></Field>
          <Field label="position (x / y / z)">
            <div className="flex gap-1">
              {([0, 1, 2] as const).map((a) => (
                <input key={a} type="number" step={0.5} value={o.position[a]} className={inp + ' w-0 flex-1'} onChange={(e) => {
                  const next = [...o.position] as [number, number, number]; next[a] = num(e.target.value); st.updateObstacle(o.id, { position: next });
                }} />
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="integrity (hp)"><input type="number" step={5} value={o.hp} onChange={(e) => st.updateObstacle(o.id, { hp: num(e.target.value, 1) })} className={inp} /></Field>
            <Field label="defense"><input type="number" step={1} value={o.defense} onChange={(e) => st.updateObstacle(o.id, { defense: num(e.target.value) })} className={inp} /></Field>
            <Field label="weakness"><select value={o.weakness} onChange={(e) => st.updateObstacle(o.id, { weakness: e.target.value as ObstacleWeakness })} className={inp}>{WEAKNESSES.map((w) => <option key={w} value={w}>{w}</option>)}</select></Field>
            <Field label="active in zone"><ZoneGateSelect value={o.zoneId} onChange={(v) => st.updateObstacle(o.id, { zoneId: v })} /></Field>
            <Field label="mission segment (id)"><input value={o.missionSegmentId ?? ''} onChange={(e) => st.updateObstacle(o.id, { missionSegmentId: e.target.value || undefined })} className={inp} placeholder="(none)" /></Field>
          </div>
          <div className="flex flex-wrap gap-3">
            <Check label="enabled" checked={o.enabled} onChange={(v) => st.updateObstacle(o.id, { enabled: v })} />
            <Check label="shielded (needs Break)" checked={o.shielded} onChange={(v) => st.updateObstacle(o.id, { shielded: v })} />
            <Check label="blocks" checked={o.blocks} onChange={(v) => st.updateObstacle(o.id, { blocks: v })} />
          </div>
        </div>
      ))}
      <div className="text-[9px] text-slate-500">Attack to clear (impact). Shielded obstacles need B (Break) to expose first. Absolute positions per area.</div>
    </div>
  );
};

// ── Co-op (fusion) skills ────────────────────────────────────────────────────
const CoopSection = () => {
  const skills = useEditorCoopStore((s) => s.skills);
  const st = useEditorCoopStore.getState();
  const playable = CORE_TEAM.filter((c) => c.modelVehiclePath && c.modelRobotPath);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-900/40 px-2 py-1.5">
        <span className={lbl}>🤝 Co-op Skills ({skills.length})</span>
        <button onClick={() => st.addSkill()} className="rounded bg-emerald-700/30 px-2 py-0.5 text-[11px] text-emerald-100 hover:bg-emerald-700/50">➕ co-op</button>
      </div>
      {skills.map((s) => (
        <div key={s.id} className="space-y-1.5 rounded-lg border border-slate-700/60 bg-slate-900/40 p-2">
          <div className="flex items-center gap-1.5">
            <input type="color" value={s.color} onChange={(e) => st.updateSkill(s.id, { color: e.target.value })} className="h-6 w-7 shrink-0 rounded bg-slate-800" />
            <input value={s.name} onChange={(e) => st.updateSkill(s.id, { name: e.target.value })} className={inp + ' flex-1'} placeholder="name" />
            <button onClick={() => st.removeSkill(s.id)} className="rounded px-1 text-[11px] text-rose-400 hover:bg-slate-800">🗑</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="partner"><select value={s.partnerCharId} onChange={(e) => st.updateSkill(s.id, { partnerCharId: e.target.value })} className={inp}>{playable.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="energy cost"><input type="number" step={1} value={s.energyCost} onChange={(e) => st.updateSkill(s.id, { energyCost: num(e.target.value) })} className={inp} /></Field>
            <Field label="damage"><input type="number" step={1} value={s.damage} onChange={(e) => st.updateSkill(s.id, { damage: num(e.target.value) })} className={inp} /></Field>
            <Field label="radius"><input type="number" step={0.5} value={s.radius} onChange={(e) => st.updateSkill(s.id, { radius: num(e.target.value) })} className={inp} /></Field>
            <Field label="cooldown (s)"><input type="number" step={0.5} value={s.cooldownSec} onChange={(e) => st.updateSkill(s.id, { cooldownSec: num(e.target.value) })} className={inp} /></Field>
          </div>
          <Check label="enabled" checked={s.enabled} onChange={(v) => st.updateSkill(s.id, { enabled: v })} />
        </div>
      ))}
      <div className="text-[9px] text-slate-500">Press N in play to fire the first enabled co-op: a fusion burst (hits threats + obstacles) + the partner joins as a brief auto-helping ally. Costs energy, has a cooldown.</div>
    </div>
  );
};
