import * as THREE from 'three';

export type UnitAnimState = 'idle' | 'move' | 'attack' | 'skill' | 'hit' | 'death';

export interface PlayClipOptions {
  loop?: boolean;
  fadeDuration?: number;
  timeScale?: number;
  clampWhenFinished?: boolean;
  returnToIdle?: boolean;
}

const STATE_ALIASES: Record<UnitAnimState, string[]> = {
  idle: ['idle', 'stand', 'breath', 'breathe', 'rest', 'parado'],
  move: ['move', 'walk', 'run', 'jog', 'step', 'locomotion', 'andar', 'correr', 'movimento'],
  attack: ['attack', 'atk', 'melee', 'slash', 'strike', 'swing', 'shoot', 'bow', 'atacar', 'ataque', 'golpe'],
  skill: ['skill', 'cast', 'magic', 'spell', 'special', 'ultimate', 'ability', 'magia', 'habilidade'],
  hit: ['hit', 'hurt', 'damage', 'flinch', 'impact', 'react', 'dano'],
  death: ['death', 'die', 'dead', 'defeat', 'fall', 'morte', 'morrer'],
};

function normalizeClipName(raw: string): string {
  // Blender glTF exports sometimes prefix with "Armature|" or suffix with ".001"
  const afterPipe = raw.includes('|') ? raw.split('|').pop() || raw : raw;
  const withoutNumericSuffix = afterPipe.replace(/\.\d+$/, '');
  return withoutNumericSuffix
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function isSpecificSkillClip(rawName: string): boolean {
  const afterPipe = rawName.includes('|') ? rawName.split('|').pop() || rawName : rawName;
  const cleaned = afterPipe.replace(/\.\d+$/, '').trim();
  // Clips named like "skill_golpe_poderoso" or "skill-fireball" are per-skill, not generic "Skill"
  return /^skill[_\-\s]+.+/i.test(cleaned);
}

function findMatchingClip(
  clips: THREE.AnimationClip[],
  aliases: string[],
  excludeSpecificSkills = false
): THREE.AnimationClip | undefined {
  const pool = excludeSpecificSkills ? clips.filter((c) => !isSpecificSkillClip(c.name)) : clips;
  // 1. Exact normalized match
  for (const alias of aliases) {
    const exact = pool.find((c) => normalizeClipName(c.name) === alias);
    if (exact) return exact;
  }
  // 2. Substring match (e.g. "hero_attack_01", "warrior_walk")
  for (const alias of aliases) {
    const partial = pool.find((c) => normalizeClipName(c.name).includes(alias));
    if (partial) return partial;
  }
  return undefined;
}

/**
 * Manages THREE.AnimationMixer playback for a single 3D unit loaded from a Blender .glb file.
 * Maps Blender NLA tracks / Actions (Idle, Walk/Move, Attack, Skill/Cast, Hit, Death)
 * to semantic game states with smooth crossfading and automatic return to Idle.
 */
export class GlbAnimationController {
  private readonly root: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly clips: THREE.AnimationClip[];
  private readonly stateClips = new Map<UnitAnimState, THREE.AnimationClip>();
  private readonly actions = new Map<string, THREE.AnimationAction>();

  private currentAction: THREE.AnimationAction | null = null;
  private currentState: UnitAnimState | null = null;
  private pendingReturnToIdle = false;
  private disposed = false;

  private readonly handleFinished = (event: { action: THREE.AnimationAction }) => {
    if (this.disposed) return;
    if (event.action === this.currentAction && this.pendingReturnToIdle) {
      this.pendingReturnToIdle = false;
      if (this.hasClip('idle')) {
        this.play('idle', { loop: true, fadeDuration: 0.16 });
      }
    }
  };

  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.root = root;
    this.clips = clips;
    this.mixer = new THREE.AnimationMixer(root);

    (Object.keys(STATE_ALIASES) as UnitAnimState[]).forEach((state) => {
      const match = findMatchingClip(clips, STATE_ALIASES[state], state === 'skill');
      if (match) {
        this.stateClips.set(state, match);
      }
    });

    this.mixer.addEventListener('finished', this.handleFinished);
  }

  hasAnyClips(): boolean {
    return this.clips.length > 0;
  }

  hasClip(state: UnitAnimState): boolean {
    return this.stateClips.has(state);
  }

  getClipNames(): string[] {
    return this.clips.map((c) => c.name);
  }

  getCurrentState(): UnitAnimState | null {
    return this.currentState;
  }

  /**
   * Returns the duration of the mapped clip in milliseconds, or null if not found.
   */
  getClipDurationMs(state: UnitAnimState): number | null {
    const clip = this.stateClips.get(state);
    if (!clip || clip.duration <= 0) return null;
    return Math.round(clip.duration * 1000);
  }

  private getOrCreateAction(clip: THREE.AnimationClip): THREE.AnimationAction {
    let action = this.actions.get(clip.name);
    if (!action) {
      action = this.mixer.clipAction(clip);
      this.actions.set(clip.name, action);
    }
    return action;
  }

  /**
   * Plays a semantic state animation (with optional fallback, e.g., 'skill' -> 'attack').
   * Returns true if a Blender clip was found and started, false otherwise.
   */
  play(state: UnitAnimState, options: PlayClipOptions = {}): boolean {
    if (this.disposed) return false;

    let resolvedState: UnitAnimState = state;
    let clip = this.stateClips.get(state);

    // Allow 'skill' to fall back to 'attack' if the model only has an Attack clip
    if (!clip && state === 'skill') {
      clip = this.stateClips.get('attack');
      resolvedState = 'attack';
    }

    if (!clip) return false;

    const {
      loop = resolvedState === 'idle' || resolvedState === 'move',
      fadeDuration = 0.12,
      timeScale = 1,
      clampWhenFinished = resolvedState === 'death',
      returnToIdle = !loop && resolvedState !== 'death',
    } = options;

    const nextAction = this.getOrCreateAction(clip);

    // If already looping this exact action, keep it running smoothly
    if (this.currentAction === nextAction && loop && nextAction.isRunning()) {
      nextAction.timeScale = timeScale;
      return true;
    }

    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    nextAction.timeScale = timeScale;
    nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    nextAction.clampWhenFinished = clampWhenFinished;
    nextAction.reset();

    if (this.currentAction && this.currentAction !== nextAction && fadeDuration > 0) {
      nextAction.play();
      this.currentAction.crossFadeTo(nextAction, fadeDuration, false);
    } else {
      if (this.currentAction && this.currentAction !== nextAction) {
        this.currentAction.stop();
      }
      nextAction.play();
    }

    this.currentAction = nextAction;
    this.currentState = resolvedState;
    this.pendingReturnToIdle = returnToIdle;
    return true;
  }

  /**
   * Finds a skill-specific Blender clip by skill id or display name
   * (e.g. "skill_golpe_poderoso", "golpe_poderoso", "Quebra-Couraça").
   */
  findSkillClip(skillId?: string, skillName?: string): THREE.AnimationClip | undefined {
    const candidates: string[] = [];
    if (skillId) {
      const normId = normalizeClipName(skillId);
      if (normId) {
        candidates.push(`skill${normId}`, normId);
      }
    }
    if (skillName) {
      const normName = normalizeClipName(skillName);
      if (normName && !candidates.includes(normName)) {
        candidates.push(`skill${normName}`, normName);
      }
    }
    if (candidates.length === 0) return undefined;

    // 1. Exact normalized match
    for (const key of candidates) {
      const exact = this.clips.find((c) => normalizeClipName(c.name) === key);
      if (exact) return exact;
    }
    // 2. Substring match (e.g. "warrior_skill_golpe_poderoso")
    for (const key of candidates) {
      if (key.length < 4) continue;
      const partial = this.clips.find((c) => normalizeClipName(c.name).includes(key));
      if (partial) return partial;
    }
    return undefined;
  }

  hasSkillClip(skillId?: string, skillName?: string): boolean {
    return Boolean(this.findSkillClip(skillId, skillName));
  }

  /**
   * Plays a skill-specific Blender clip if present, otherwise falls back to
   * generic 'skill' -> 'attack'.
   */
  playSkill(skillId?: string, skillName?: string, options: PlayClipOptions = {}): boolean {
    if (this.disposed) return false;
    const specificClip = this.findSkillClip(skillId, skillName);
    if (specificClip) {
      const {
        loop = false,
        fadeDuration = 0.08,
        timeScale = 1,
        clampWhenFinished = false,
        returnToIdle = !loop,
      } = options;

      const nextAction = this.getOrCreateAction(specificClip);
      nextAction.enabled = true;
      nextAction.setEffectiveWeight(1);
      nextAction.timeScale = timeScale;
      nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      nextAction.clampWhenFinished = clampWhenFinished;
      nextAction.reset();

      if (this.currentAction && this.currentAction !== nextAction && fadeDuration > 0) {
        nextAction.play();
        this.currentAction.crossFadeTo(nextAction, fadeDuration, false);
      } else {
        if (this.currentAction && this.currentAction !== nextAction) {
          this.currentAction.stop();
        }
        nextAction.play();
      }

      this.currentAction = nextAction;
      this.currentState = 'skill';
      this.pendingReturnToIdle = returnToIdle;
      return true;
    }

    return this.play('skill', options);
  }

  /**
   * Plays a raw clip by exact name (useful for previewing clips in ModelViewer3D).
   */
  playClipByName(clipName: string, loop = true, fadeDuration = 0.12): boolean {
    if (this.disposed) return false;
    const clip = this.clips.find((c) => c.name === clipName);
    if (!clip) return false;

    const nextAction = this.getOrCreateAction(clip);
    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    nextAction.timeScale = 1;
    nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    nextAction.clampWhenFinished = !loop;
    nextAction.reset();

    if (this.currentAction && this.currentAction !== nextAction && fadeDuration > 0) {
      nextAction.play();
      this.currentAction.crossFadeTo(nextAction, fadeDuration, false);
    } else {
      if (this.currentAction && this.currentAction !== nextAction) {
        this.currentAction.stop();
      }
      nextAction.play();
    }

    this.currentAction = nextAction;
    this.currentState = null;
    this.pendingReturnToIdle = false;
    return true;
  }

  stop(): void {
    if (this.disposed) return;
    this.pendingReturnToIdle = false;
    this.mixer.stopAllAction();
    this.currentAction = null;
    this.currentState = null;
  }

  update(deltaSec: number): void {
    if (this.disposed) return;
    // Clamp delta to avoid giant jumps when returning from a background browser tab
    const safeDelta = Math.min(Math.max(deltaSec, 0), 0.05);
    this.mixer.update(safeDelta);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.pendingReturnToIdle = false;
    this.mixer.removeEventListener('finished', this.handleFinished);
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.actions.clear();
    this.currentAction = null;
    this.currentState = null;
  }
}

/**
 * Safely retrieves the GlbAnimationController attached to a unit figure or its miniatureChar child.
 */
export function getUnitGlbAnimator(obj: THREE.Object3D | null | undefined): GlbAnimationController | null {
  if (!obj) return null;
  if (obj.userData?.glbAnimController instanceof GlbAnimationController) {
    return obj.userData.glbAnimController;
  }
  const charChild = obj.getObjectByName('miniatureChar');
  if (charChild?.userData?.glbAnimController instanceof GlbAnimationController) {
    return charChild.userData.glbAnimController;
  }
  return null;
}

