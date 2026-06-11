import type {
  TransformationDefinition, TransformationStage, TransformationCameraShot, TransformationEffectTrack,
} from '../types/game/transformation';

// POLI staged transformation — a ~5s dual-model-swap showcase (vehicle shown → robot revealed at the swap),
// played IN the world at the player's spot (no procedural parts, no descent sink). Editable in Batch B's
// Transform tab. The "plane" slot = the character's vehicle GLB, "robot" slot = its robot GLB.
const STAGES: TransformationStage[] = [
  { id: 's_enter', type: 'enter-stage', startTime: 0, duration: 0.2, enabled: true, label: 'enter', params: {} },
  { id: 's_backdrop', type: 'backdrop-shift', startTime: 0.2, duration: 0.3, enabled: true, label: 'backdrop on', params: { backdropIntensity: 1 } },
  { id: 's_speed', type: 'speed-line-burst', startTime: 0.4, duration: 4.0, enabled: true, label: 'speed lines', params: { intensity: 1 } },
  // BIG moment — the white flash (effect) covers the cut as the robot model is revealed and the vehicle hides.
  { id: 's_swap', type: 'model-swap', startTime: 2.6, duration: 0.1, enabled: true, essential: true, label: 'reveal robot', params: { modelSlot: 'robot' } },
  { id: 's_finish', type: 'finish-pose', startTime: 3.8, duration: 0.8, enabled: true, essential: true, label: 'finish pose', params: {} },
  { id: 's_show', type: 'interactive-showcase', startTime: 4.6, duration: 0.4, enabled: true, label: 'showcase', params: {} },
  { id: 's_fade', type: 'backdrop-shift', startTime: 4.4, duration: 0.6, enabled: true, essential: true, easing: 'easeInOut', label: 'backdrop fade', params: { backdropIntensity: 0 } },
];

const SHOTS: TransformationCameraShot[] = [
  { id: 'c_orbit', type: 'orbit', startTime: 0, duration: 2.5, distance: 6, height: 1.8, angle: 0, fov: 50, easing: 'easeInOut' },
  { id: 'c_burst', type: 'pull-back', startTime: 2.4, duration: 1.2, distance: 7.5, height: 2.2, angle: 30, fov: 55, shakeIntensity: 0.12, easing: 'easeOut' },
  { id: 'c_hero', type: 'finish-hero-shot', startTime: 3.4, duration: 1.6, distance: 5.5, height: 1.5, angle: 20, fov: 45, shakeIntensity: 0.05, easing: 'easeOut' },
];

const EFFECTS: TransformationEffectTrack[] = [
  { id: 'fx_ring', type: 'energy-ring', startTime: 0.5, duration: 1.2, color: '#7fd0ff', scale: 2.4 },
  { id: 'fx_sparkle', type: 'sparkle', startTime: 1.0, duration: 1.8, color: '#fde047' },
  { id: 'fx_flash', type: 'white-flash', startTime: 2.5, duration: 0.5, color: '#ffffff', intensity: 1 },
  { id: 'fx_ghost', type: 'ghost-burst', startTime: 2.6, duration: 2.0, color: '#7fd0ff', intensity: 1, ghostCount: 6, ghostSpread: 10 },
  { id: 'fx_glow', type: 'glow-pulse', startTime: 2.6, duration: 2.4, color: '#bfe9ff', intensity: 1 },
];

export const DEFAULT_TRANSFORMATION: TransformationDefinition = {
  id: 'xf_default',
  name: 'Staged Transformation',
  formStrategy: 'dual-model-swap',
  modeAvailability: { full: true, interactive: true, quick: true },
  totalDurationSec: 5,
  quickDurationSec: 2,
  baseYawDeg: 0,
  modelScale: 1,
  backdropColor: '#101820',
  particleColor: '#7fd0ff',
  parts: [],
  stages: STAGES,
  cameraShots: SHOTS,
  effectTracks: EFFECTS,
  audioCues: [],
  interactionShowcase: { enabled: true, rotateSpeedDeg: 90, poses: ['Pose A', 'Pose B', 'Pose C'], promptText: 'A/D rotate · Enter confirm' },
  controllerSwitchConfig: { planeControllerDisableTime: 0, robotControllerEnableTime: 2.6 },
  physicsSwitchConfig: { planeColliderDisableTime: 0, robotColliderEnableTime: 2.6 },
  momentumTransferConfig: { preserveHorizontalVelocity: false, horizontalVelocityMultiplier: 0, initialDescentVelocity: 0, clampMaxDescentSpeed: 0, faceCameraOnExit: false },
};

export const TRANSFORMATIONS: TransformationDefinition[] = [DEFAULT_TRANSFORMATION];
