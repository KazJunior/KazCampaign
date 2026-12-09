import * as THREE from 'three';
import type { VFXSequence, VFXProjectileStep, VFXCasterMotion } from './vfxTypes';
import {
  createMeteorMesh,
  createFirePillarMesh,
  createGroundCrater,
  createIceSpikeMesh,
  createCastingRuneMesh,
  createSlashWaveMesh,
  createProjectileArrowMesh,
  createBlackHoleMesh,
  createShieldDomeMesh,
  disposeHierarchy,
} from './VFXPrimitives';
import {
  createTarotCardMesh,
  createSpectralScytheMesh,
  createBrassGearMesh,
  createClockworkDialMesh,
  createAlchemyFlaskMesh,
  createMusicalNoteMesh,
  createLotusBloomMesh,
  createSpectralSkullMesh,
  createAngelicWingsMesh,
  createCelestialSwordMesh,
  createTribalMaskMesh,
  createJoustingLanceMesh,
  createTornadoFunnelMesh,
  createRuneObeliskMesh,
  createFloorSigilMesh,
} from './ClassSignaturePrimitives';

export interface VFXSequencerDependencies {
  scene: THREE.Scene;
  particlesGroup: THREE.Group;
  addTask: (task: {
    id: string;
    type: 'move' | 'attack' | 'skill' | 'heal' | 'death' | 'hit' | 'projectile';
    startTime: number;
    duration: number;
    onUpdate: (progress: number) => void;
    onComplete: () => void;
    isComplete: boolean;
  }) => void;
  onCameraShake?: (intensity: number, duration: number) => void;
  spawnFireParticles: (x: number, y: number, z: number, count: number) => void;
  spawnFireExplosion: (x: number, y: number, z: number, isBig: boolean) => void;
  spawnIceShatter: (x: number, y: number, z: number, isBig: boolean) => void;
  spawnElectricSparks: (x: number, y: number, z: number, color: number) => void;
  spawnGoldenStars: (x: number, y: number, z: number, count: number) => void;
  spawnDustParticles: (x: number, y: number, z: number, count: number) => void;
  spawnSlashParticles: (x: number, y: number, z: number, color: number) => void;
  spawnParticleDot: (x: number, y: number, z: number, color: number, size: number, decay: number) => void;
  playHitReaction: (targetObj: THREE.Object3D, damageType: 'physical' | 'magical' | 'healing', duration?: number) => Promise<void>;
  playAoEAnimation: (centerX: number, centerY: number, radius: number, color?: number, duration?: number) => Promise<void>;
}

export class VFXSequencer {
  private deps: VFXSequencerDependencies;
  private idCounter = 0;

  constructor(dependencies: VFXSequencerDependencies) {
    this.deps = dependencies;
  }

  /**
   * Executes a VFX sequence timeline
   */
  playSequence(
    sequence: VFXSequence,
    attackerObj: THREE.Object3D,
    attackerX: number,
    attackerY: number,
    targetObj: THREE.Object3D | undefined,
    targetX: number,
    targetY: number,
    aoeRadius: number = 0,
    damageType: 'physical' | 'magical' | 'healing' = 'magical'
  ): Promise<void> {
    return new Promise((resolve) => {
      const casterPos = new THREE.Vector3(attackerX + 0.5, 0.5, attackerY + 0.5);
      const targetPos = new THREE.Vector3(targetX + 0.5, 0.35, targetY + 0.5);

      // Rotate caster toward target if not self-targeting
      const dir = new THREE.Vector3().subVectors(targetPos, casterPos);
      dir.y = 0;
      if (dir.lengthSq() > 0.001) {
        dir.normalize();
        attackerObj.rotation.y = Math.atan2(dir.x, dir.z);
      } else {
        dir.set(0, 0, 1);
      }

      // Schedule Screen Shake
      if (sequence.screenShake) {
        const shake = sequence.screenShake;
        const delay = shake.delayMs ?? 200;
        setTimeout(() => {
          this.deps.onCameraShake?.(shake.intensity, shake.durationMs);
        }, delay);
      }

      // Schedule Hit Reaction
      if (targetObj && sequence.hitReactionDelayMs && damageType !== 'healing') {
        setTimeout(() => {
          this.deps.playHitReaction(targetObj, damageType, 300);
        }, sequence.hitReactionDelayMs);
      }

      // 1. Cast Anticipation Phase
      if (sequence.cast) {
        this.runCastPhase(sequence.cast, casterPos);
      }

      // 2. Caster Miniature 3D Choreography
      const motion = sequence.casterMotion ?? this.inferDefaultMotion(sequence);
      if (motion && motion !== 'none') {
        this.runCasterChoreography(
          motion,
          attackerObj,
          attackerX,
          attackerY,
          targetX,
          targetY,
          sequence.durationMs || 550,
          sequence.primaryColor ?? 0x9d4edd
        );
      }

      const finish = () => {
        this.triggerImpactEffects(sequence, targetPos, targetX, targetY, aoeRadius);
        resolve();
      };

      // 3. Main Effect Phase
      switch (sequence.type) {
        case 'meteor_shower':
          this.runMeteorShower(sequence, casterPos, targetPos, targetX, targetY, aoeRadius, resolve);
          break;

        case 'fire_pillar':
          this.runFirePillar(sequence, targetPos, aoeRadius, finish);
          break;

        case 'combustion':
          this.runCombustion(sequence, targetObj, targetPos, finish);
          break;

        case 'flamethrower':
          this.runFlamethrower(sequence, casterPos, targetPos, finish);
          break;

        case 'ice_spikes':
          this.runIceSpikes(sequence, targetPos, aoeRadius, finish);
          break;

        case 'frost_nova':
          this.runFrostNova(sequence, targetPos, aoeRadius, finish);
          break;

        case 'lightning_storm':
          this.runLightningStorm(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'holy_pillar':
          this.runHolyPillar(sequence, targetObj, targetPos, aoeRadius, finish);
          break;

        case 'void_miasma':
          this.runVoidMiasma(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'heavy_slam':
          this.runHeavySlam(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'blade_tempest':
          this.runBladeTempest(sequence, casterPos, targetPos, dir, aoeRadius, finish);
          break;

        case 'sniper_shot':
          this.runSniperShot(sequence, casterPos, targetPos, dir, finish);
          break;

        case 'arrow_volley':
          this.runArrowVolley(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'cannon_barrage':
          this.runCannonBarrage(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'black_hole':
          this.runBlackHole(sequence, targetPos, aoeRadius, finish);
          break;

        case 'crimson_horizon':
          this.runCrimsonHorizon(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'prismatic_apocalypse':
          this.runPrismaticApocalypse(sequence, targetPos, aoeRadius, finish);
          break;

        case 'glitch_overclock':
          this.runGlitchOverclock(sequence, casterPos, aoeRadius, finish);
          break;

        case 'dimensional_wave':
          this.runDimensionalWave(sequence, casterPos, targetPos, dir, aoeRadius, finish);
          break;

        case 'chain_hook':
          this.runChainHook(sequence, casterPos, targetPos, finish);
          break;

        case 'sonic_symphony':
          this.runSonicSymphony(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'shield_bastion':
          this.runShieldBastion(sequence, targetPos, aoeRadius, finish);
          break;

        // --- Unique Class Visual Signatures ---
        case 'tarot_cascade':
          this.runTarotCascade(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'reaper_scythe':
          this.runReaperScythe(sequence, casterPos, targetPos, dir, aoeRadius, finish);
          break;

        case 'chrono_clockwork':
          this.runChronoClockwork(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'alchemical_flask':
          this.runAlchemicalFlask(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'summon_portal':
          this.runSummonPortal(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'totem_ritual':
          this.runTotemRitual(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'hextech_artifice':
          this.runHextechArtifice(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'cannon_bombard':
          this.runCannonBombard(sequence, casterPos, targetPos, dir, aoeRadius, finish);
          break;

        case 'cavalry_charge':
          this.runCavalryCharge(sequence, casterPos, targetPos, dir, aoeRadius, finish);
          break;

        case 'bard_melody':
          this.runBardMelody(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'druid_bloom':
          this.runDruidBloom(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'necrotic_grasp':
          this.runNecroticGrasp(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'celestial_wings':
          this.runCelestialWings(sequence, casterPos, targetPos, dir, aoeRadius, finish);
          break;

        case 'gale_vortex':
          this.runGaleVortex(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'rune_obelisk':
          this.runRuneObelisk(sequence, casterPos, targetPos, aoeRadius, finish);
          break;

        case 'generic_melee':
          this.runBladeTempest(sequence, casterPos, targetPos, dir, aoeRadius, finish);
          break;

        case 'generic_magic':
        default:
          this.runGenericMagic(sequence, casterPos, targetPos, aoeRadius, finish);
          break;
      }
    });
  }

  private inferDefaultMotion(sequence: VFXSequence): VFXCasterMotion {
    switch (sequence.type) {
      case 'heavy_slam':
        return 'leap_slam';
      case 'blade_tempest':
      case 'generic_melee':
        return sequence.slashStyle === 'spin' ? 'whirlwind' : 'lunge';
      case 'sniper_shot':
      case 'cannon_barrage':
      case 'cannon_bombard':
        return 'recoil_shot';
      case 'shield_bastion':
        return 'stance_guard';
      case 'reaper_scythe':
        return sequence.signatureStyle === 'buff' ? 'stance_guard' : 'lunge';
      case 'cavalry_charge':
        return sequence.signatureStyle === 'buff' || sequence.signatureStyle === 'heal' ? 'stance_guard' : 'dash_through';
      case 'crimson_horizon':
      case 'black_hole':
      case 'lightning_storm':
      case 'frost_nova':
      case 'tarot_cascade':
      case 'chrono_clockwork':
      case 'summon_portal':
      case 'totem_ritual':
      case 'bard_melody':
      case 'druid_bloom':
      case 'necrotic_grasp':
      case 'celestial_wings':
      case 'gale_vortex':
      case 'rune_obelisk':
        return 'levitate_cast';
      case 'glitch_overclock':
        return 'glitch_desync';
      default:
        return 'none';
    }
  }

  // ==========================================
  // CASTER 3D MINIATURE CHOREOGRAPHY
  // ==========================================
  private runCasterChoreography(
    motion: VFXCasterMotion,
    attackerObj: THREE.Object3D,
    attackerX: number,
    attackerY: number,
    targetX: number,
    targetY: number,
    durationMs: number,
    color: number
  ): void {
    const startPos = new THREE.Vector3(attackerX + 0.5, 0, attackerY + 0.5);
    const targetGround = new THREE.Vector3(targetX + 0.5, 0, targetY + 0.5);
    const diff = new THREE.Vector3().subVectors(targetGround, startPos);
    const dist = diff.length();
    const dir = dist > 0.01 ? diff.clone().normalize() : new THREE.Vector3(0, 0, 1);
    const origRotY = attackerObj.rotation.y;

    const strikeStop = dist > 0.5
      ? new THREE.Vector3(
          targetGround.x - dir.x * 0.48,
          0,
          targetGround.z - dir.z * 0.48
        )
      : startPos.clone().addScaledVector(dir, 0.35);

    const passThroughPos = new THREE.Vector3(
      targetGround.x + dir.x * 0.55,
      0,
      targetGround.z + dir.z * 0.55
    );

    this.deps.addTask({
      id: `vfx_caster_motion_${this.idCounter++}`,
      type: 'attack',
      startTime: Date.now(),
      duration: durationMs,
      isComplete: false,
      onUpdate: (progress) => {
        switch (motion) {
          case 'lunge': {
            const lungePos = startPos.clone().addScaledVector(dir, Math.min(0.65, dist * 0.65 || 0.45));
            if (progress < 0.4) {
              const t = progress / 0.4;
              attackerObj.position.lerpVectors(startPos, lungePos, t);
              attackerObj.rotation.x = Math.sin(t * Math.PI) * 0.25;
            } else if (progress < 0.65) {
              attackerObj.position.copy(lungePos);
              attackerObj.rotation.x = 0.12;
            } else {
              const t = (progress - 0.65) / 0.35;
              attackerObj.position.lerpVectors(lungePos, startPos, t);
              attackerObj.rotation.x = 0;
            }
            break;
          }

          case 'dash_through': {
            if (progress < 0.28) {
              // Fast Iaijutsu dash through the enemy
              const t = progress / 0.28;
              attackerObj.position.lerpVectors(startPos, passThroughPos, t);
              attackerObj.rotation.x = 0.32;
              this.deps.spawnParticleDot(attackerObj.position.x, 0.35, attackerObj.position.z, color, 0.045, 0.04);
            } else if (progress < 0.72) {
              // Pose behind target while slashes detonate
              attackerObj.position.copy(passThroughPos);
              attackerObj.rotation.x = 0.08;
            } else {
              // Return to origin
              const t = (progress - 0.72) / 0.28;
              attackerObj.position.lerpVectors(passThroughPos, startPos, t);
              attackerObj.rotation.x = 0;
            }
            break;
          }

          case 'leap_slam': {
            if (progress < 0.48) {
              const t = progress / 0.48;
              attackerObj.position.lerpVectors(startPos, strikeStop, t);
              attackerObj.position.y = Math.sin(t * Math.PI) * 1.15;
              attackerObj.rotation.x = -Math.sin(t * Math.PI) * 0.45;
            } else if (progress < 0.7) {
              attackerObj.position.copy(strikeStop);
              attackerObj.position.y = 0;
              attackerObj.rotation.x = 0.25;
            } else {
              const t = (progress - 0.7) / 0.3;
              attackerObj.position.lerpVectors(strikeStop, startPos, t);
              attackerObj.position.y = Math.sin(t * Math.PI) * 0.3;
              attackerObj.rotation.x = 0;
            }
            break;
          }

          case 'sky_dragoon': {
            if (progress < 0.32) {
              // Launch high into the sky
              const t = progress / 0.32;
              attackerObj.position.set(startPos.x, t * t * 5.2, startPos.z);
              attackerObj.rotation.x = -0.5;
              this.deps.spawnParticleDot(startPos.x, attackerObj.position.y, startPos.z, color, 0.05, 0.04);
            } else if (progress < 0.58) {
              // Meteoric dive onto target
              const t = (progress - 0.32) / 0.26;
              attackerObj.position.lerpVectors(
                new THREE.Vector3(strikeStop.x, 5.2, strikeStop.z),
                strikeStop,
                t * t
              );
              attackerObj.rotation.x = 0.55;
              this.deps.spawnParticleDot(attackerObj.position.x, attackerObj.position.y + 0.3, attackerObj.position.z, color, 0.05, 0.04);
            } else if (progress < 0.75) {
              attackerObj.position.copy(strikeStop);
              attackerObj.rotation.x = 0.2;
            } else {
              const t = (progress - 0.75) / 0.25;
              attackerObj.position.lerpVectors(strikeStop, startPos, t);
              attackerObj.position.y = Math.sin(t * Math.PI) * 0.45;
              attackerObj.rotation.x = 0;
            }
            break;
          }

          case 'whirlwind': {
            attackerObj.rotation.y = origRotY + progress * Math.PI * 6;
            if (dist > 0.5 && progress < 0.65) {
              const t = Math.sin((progress / 0.65) * Math.PI);
              attackerObj.position.lerpVectors(startPos, strikeStop, t * 0.65);
            } else {
              attackerObj.position.copy(startPos);
            }
            break;
          }

          case 'blink_strike': {
            if (progress < 0.2) {
              // Shrink into dimensional rift
              const s = Math.max(0.05, 1 - (progress / 0.2));
              attackerObj.scale.setScalar(s);
            } else if (progress < 0.75) {
              // Reappear at target & strike
              attackerObj.scale.setScalar(1);
              attackerObj.position.copy(strikeStop);
              attackerObj.rotation.x = Math.sin(((progress - 0.2) / 0.55) * Math.PI) * 0.28;
            } else {
              // Blink back
              attackerObj.position.copy(startPos);
              attackerObj.rotation.x = 0;
              attackerObj.scale.setScalar(1);
            }
            break;
          }

          case 'recoil_shot': {
            if (progress > 0.15 && progress < 0.55) {
              const t = Math.sin(((progress - 0.15) / 0.4) * Math.PI);
              attackerObj.position.set(
                startPos.x - dir.x * 0.22 * t,
                t * 0.08,
                startPos.z - dir.z * 0.22 * t
              );
              attackerObj.rotation.x = -0.22 * t;
            } else {
              attackerObj.position.copy(startPos);
              attackerObj.rotation.x = 0;
            }
            break;
          }

          case 'levitate_cast': {
            const floatT = Math.sin(progress * Math.PI);
            attackerObj.position.set(startPos.x, floatT * 0.55, startPos.z);
            break;
          }

          case 'stance_guard': {
            const crouchT = Math.sin(progress * Math.PI);
            attackerObj.scale.set(1 + crouchT * 0.08, 1 - crouchT * 0.08, 1 + crouchT * 0.08);
            attackerObj.rotation.y = origRotY - crouchT * 0.35;
            break;
          }

          case 'glitch_desync': {
            // Quantized 0-FPS frame-snap teleport jitters around caster tile
            const step = Math.floor(progress * 14);
            if (progress < 0.78) {
              const offsets = [
                [0.24, 0.14, -0.18],
                [-0.26, 0.32, 0.16],
                [0.18, 0.42, 0.24],
                [-0.22, 0.22, -0.24],
                [0, 0.55, 0],
                [0.28, 0.18, 0],
                [-0.28, 0.28, 0],
              ];
              const off = offsets[step % offsets.length];
              attackerObj.position.set(startPos.x + off[0], off[1], startPos.z + off[2]);
              attackerObj.rotation.y = origRotY + (step % 2 === 0 ? 0.45 : -0.45);
              const squash = step % 3 === 0 ? 1.24 : 0.86;
              attackerObj.scale.set(squash, 2 - squash, squash);
            } else {
              const settleT = (progress - 0.78) / 0.22;
              attackerObj.position.set(startPos.x, (1 - settleT) * 0.35, startPos.z);
              attackerObj.rotation.y = origRotY;
              attackerObj.scale.setScalar(1);
            }
            break;
          }
        }
      },
      onComplete: () => {
        attackerObj.position.copy(startPos);
        attackerObj.rotation.x = 0;
        attackerObj.rotation.z = 0;
        attackerObj.rotation.y = origRotY;
        attackerObj.scale.setScalar(1);
      },
    });
  }

  // ==========================================
  // IMPACT EFFECTS HELPER
  // ==========================================
  private triggerImpactEffects(
    sequence: VFXSequence,
    targetPos: THREE.Vector3,
    targetX: number,
    targetY: number,
    aoeRadius: number
  ): void {
    const imp = sequence.impact;
    if (!imp) return;

    if (imp.shockwave) {
      const rad = Math.max(0.8, aoeRadius > 0 ? aoeRadius : 0.9);
      this.deps.playAoEAnimation(
        targetX,
        targetY,
        rad,
        imp.shockwaveColor ?? sequence.primaryColor ?? 0xff4500,
        420
      );
    }

    if (imp.craterDecal) {
      const crater = createGroundCrater(0.75 + aoeRadius * 0.4, imp.craterColor ?? sequence.primaryColor ?? 0xff4500);
      crater.position.set(targetPos.x, 0.03, targetPos.z);
      this.deps.particlesGroup.add(crater);

      this.deps.addTask({
        id: `vfx_imp_crater_${this.idCounter++}`,
        type: 'skill',
        startTime: Date.now(),
        duration: 950,
        isComplete: false,
        onUpdate: (p) => {
          if (crater.material instanceof THREE.MeshBasicMaterial) {
            crater.material.opacity = Math.max(0, 0.85 * (1 - p));
          }
        },
        onComplete: () => {
          this.deps.particlesGroup.remove(crater);
          disposeHierarchy(crater);
        },
      });
    }

    const burstColor = imp.shockwaveColor ?? sequence.primaryColor ?? 0xffffff;
    switch (imp.particleType) {
      case 'fire':
        this.deps.spawnFireExplosion(targetPos.x, 0.4, targetPos.z, (imp.particleBurstCount ?? 16) > 20);
        break;
      case 'ice':
        this.deps.spawnIceShatter(targetPos.x, 0.4, targetPos.z, (imp.particleBurstCount ?? 16) > 20);
        break;
      case 'sparks':
        this.deps.spawnElectricSparks(targetPos.x, 0.45, targetPos.z, burstColor);
        break;
      case 'stars':
        this.deps.spawnGoldenStars(targetPos.x, 0.25, targetPos.z, imp.particleBurstCount ?? 12);
        break;
      case 'dust':
        this.deps.spawnDustParticles(targetPos.x, 0.12, targetPos.z, imp.particleBurstCount ?? 14);
        break;
      case 'shadow':
        this.deps.spawnSlashParticles(targetPos.x, 0.45, targetPos.z, burstColor);
        break;
    }
  }

  // ==========================================
  // PHASE: CAST ANTICIPATION
  // ==========================================
  private runCastPhase(
    cast: NonNullable<VFXSequence['cast']>,
    casterPos: THREE.Vector3
  ): void {
    const rune = createCastingRuneMesh(cast.ringRadius ?? 0.8, cast.color);
    rune.position.set(casterPos.x, 0.04, casterPos.z);
    this.deps.particlesGroup.add(rune);

    this.deps.addTask({
      id: `vfx_cast_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration: cast.durationMs,
      isComplete: false,
      onUpdate: (progress) => {
        rune.rotation.y += 0.08;
        const scale = 0.5 + progress * 0.7;
        rune.scale.set(scale, 1, scale);
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(rune);
        disposeHierarchy(rune);
      },
    });
  }

  // ==========================================
  // 1. METEOR SHOWER (Multi-Impact Sky Drop or Ballistic Orb)
  // ==========================================
  private runMeteorShower(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    targetX: number,
    targetY: number,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const defaultColor = sequence.primaryColor ?? 0xff4500;
    const steps = sequence.projectiles && sequence.projectiles.length > 0
      ? sequence.projectiles
      : [{ delayMs: 0, fromSky: true, skyHeight: 6.5, skyAngleDeg: 60, size: 0.28, color: defaultColor }];

    let completedCount = 0;
    const totalCount = steps.length;

    steps.forEach((step, idx) => {
      setTimeout(() => {
        this.spawnSingleMeteor(step, casterPos, targetPos, idx === totalCount - 1, () => {
          completedCount++;
          if (completedCount >= totalCount) {
            this.triggerImpactEffects(sequence, targetPos, targetX, targetY, aoeRadius);
            onCompleteCallback();
          }
        });
      }, step.delayMs);
    });
  }

  private spawnSingleMeteor(
    step: VFXProjectileStep,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    isFinal: boolean,
    onLanded: () => void
  ): void {
    const offsetX = step.targetOffset?.x ?? 0;
    const offsetZ = step.targetOffset?.z ?? 0;
    const landing = new THREE.Vector3(targetPos.x + offsetX, 0.35, targetPos.z + offsetZ);

    const isSky = step.fromSky !== false;
    const skyHeight = step.skyHeight ?? 6.5;
    const skyDist = skyHeight * 0.5;
    const start = isSky
      ? new THREE.Vector3(landing.x - skyDist, skyHeight, landing.z - skyDist)
      : casterPos.clone().add(new THREE.Vector3(0, 0.25, 0));

    const color = step.color ?? 0xff4500;
    const innerColor = step.innerColor ?? 0xfef08a;
    const sz = step.size ?? (isSky ? 0.3 : 0.24);

    const rootGroup = new THREE.Group();
    this.deps.particlesGroup.add(rootGroup);

    // 1. Ground targeting / scorch sigil (warns impact zone before detonation)
    const sigilRad = isSky ? Math.max(0.85, sz * 3.4) : Math.max(0.75, sz * 3.1);
    const groundSigil = createFloorSigilMesh(sigilRad, color, innerColor);
    groundSigil.position.set(landing.x, 0.045, landing.z);
    groundSigil.scale.setScalar(0.01);
    rootGroup.add(groundSigil);

    // 2. Projectile Mesh: Blazing Plasma Fireball (fromSky === false) vs Atmospheric Re-entry Meteor (fromSky === true)
    const projGroup = new THREE.Group();
    let ringA: THREE.Mesh | null = null;
    let ringB: THREE.Mesh | null = null;
    let tailCone: THREE.Mesh | null = null;

    if (!isSky) {
      // BLAZING MAGICAL FIREBALL: White-hot core + turbulent orange plasma + 2 solar flare rings + comet tail
      const coreMesh = new THREE.Mesh(
        new THREE.SphereGeometry(sz * 0.72, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      const midFlame = new THREE.Mesh(
        new THREE.IcosahedronGeometry(sz * 1.15, 1),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const outerHalo = new THREE.Mesh(
        new THREE.SphereGeometry(sz * 1.55, 12, 10),
        new THREE.MeshBasicMaterial({
          color: innerColor,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      projGroup.add(coreMesh, midFlame, outerHalo);

      ringA = new THREE.Mesh(
        new THREE.TorusGeometry(sz * 1.45, sz * 0.16, 8, 20),
        new THREE.MeshBasicMaterial({
          color: innerColor,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ringB = new THREE.Mesh(
        new THREE.TorusGeometry(sz * 1.72, sz * 0.12, 8, 20),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ringB.rotation.x = Math.PI / 2;
      projGroup.add(ringA, ringB);

      // Swept blazing comet tail pointing backward along -Z
      const tailGeo = new THREE.ConeGeometry(sz * 1.25, sz * 4.8, 10, 1, true);
      tailGeo.rotateX(-Math.PI / 2);
      tailGeo.translate(0, 0, -sz * 2.4);
      tailCone = new THREE.Mesh(
        tailGeo,
        new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      projGroup.add(tailCone);
    } else {
      // SKY METEOR: Volcanic magma rock + incandescent re-entry plasma cone + blazing halo
      const meteor = createMeteorMesh(sz * 1.15, color, step.innerColor ?? 0x1f2937);
      projGroup.add(meteor);

      const entryGeo = new THREE.ConeGeometry(sz * 1.65, sz * 6.5, 12, 1, true);
      entryGeo.rotateX(-Math.PI / 2);
      entryGeo.translate(0, 0, -sz * 3.1);
      tailCone = new THREE.Mesh(
        entryGeo,
        new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      projGroup.add(tailCone);

      ringA = new THREE.Mesh(
        new THREE.TorusGeometry(sz * 1.55, sz * 0.14, 8, 20),
        new THREE.MeshBasicMaterial({
          color: innerColor,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      projGroup.add(ringA);
    }

    projGroup.position.copy(start);
    rootGroup.add(projGroup);

    // 3. Detonation 3D Blast Dome + Ring of Flame Tongues + Double Shockwave
    const blastGroup = new THREE.Group();
    blastGroup.position.set(landing.x, 0.05, landing.z);
    blastGroup.visible = false;
    rootGroup.add(blastGroup);

    const blastDomeMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const blastDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      blastDomeMat
    );
    blastGroup.add(blastDome);

    const coreFlashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreFlash = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), coreFlashMat);
    coreFlash.position.y = 0.22;
    blastGroup.add(coreFlash);

    // 8 Erupting 3D Flame Tongues / Magma Shards
    const tongueCount = 8;
    const tongues: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; angle: number; speed: number }[] = [];
    for (let i = 0; i < tongueCount; i++) {
      const a = (i / tongueCount) * Math.PI * 2;
      const tMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? color : innerColor,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const tGeo = new THREE.ConeGeometry(0.14, 0.72, 5);
      tGeo.translate(0, 0.36, 0);
      const tMesh = new THREE.Mesh(tGeo, tMat);
      tMesh.rotation.z = -0.45;
      const holder = new THREE.Group();
      holder.rotation.y = a;
      holder.add(tMesh);
      blastGroup.add(holder);
      tongues.push({ mesh: tMesh, mat: tMat, angle: a, speed: 0.8 + (i % 3) * 0.25 });
    }

    const shockMat = new THREE.MeshBasicMaterial({
      color: innerColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockGeo = new THREE.RingGeometry(0.32, 0.56, 26);
    shockGeo.rotateX(-Math.PI / 2);
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    shockRing.position.y = 0.08;
    blastGroup.add(shockRing);

    const flightDuration = isSky ? 460 : 560;
    const totalDuration = flightDuration + 320;
    const flightFrac = flightDuration / totalDuration;
    const arcH = step.arcHeight ?? (isSky ? 0 : 0.75);
    const prevPos = start.clone();
    let landedTriggered = false;

    this.deps.addTask({
      id: `vfx_meteor_${this.idCounter++}`,
      type: 'projectile',
      startTime: Date.now(),
      duration: totalDuration,
      isComplete: false,
      onUpdate: (progress) => {
        groundSigil.rotation.y += 0.08;

        if (progress < flightFrac) {
          const fp = progress / flightFrac;
          groundSigil.scale.setScalar(Math.max(0.01, Math.min(1, fp * 1.4)));
          (groundSigil.material as THREE.MeshBasicMaterial).opacity = 0.85 * Math.min(1, fp * 1.8);

          if (!isSky && fp < 0.16) {
            // Brief dramatic fiery charge-up in front of caster
            const cp = fp / 0.16;
            projGroup.position.copy(start);
            projGroup.scale.setScalar(0.35 + cp * 0.85);
          } else {
            const moveP = isSky ? fp * fp : (fp - 0.16) / 0.84;
            prevPos.copy(projGroup.position);
            projGroup.position.lerpVectors(start, landing, moveP);
            if (!isSky && arcH > 0) {
              projGroup.position.y += Math.sin(moveP * Math.PI) * arcH;
            }
            projGroup.scale.setScalar(isSky ? 0.85 + moveP * 0.45 : 1.05 + Math.sin(moveP * Math.PI) * 0.25);

            // Orient comet tail along velocity direction
            const vel = new THREE.Vector3().subVectors(projGroup.position, prevPos);
            if (vel.lengthSq() > 0.0001) {
              vel.normalize();
              projGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vel);
            }
          }

          if (ringA) ringA.rotation.z += 0.35;
          if (ringB) ringB.rotation.y += 0.42;

          // Dense blazing ember trail
          this.deps.spawnFireParticles(projGroup.position.x, projGroup.position.y, projGroup.position.z, 2);
          this.deps.spawnParticleDot(
            projGroup.position.x + (Math.random() - 0.5) * 0.2,
            projGroup.position.y + (Math.random() - 0.5) * 0.2,
            projGroup.position.z + (Math.random() - 0.5) * 0.2,
            Math.random() > 0.4 ? color : innerColor,
            0.06,
            0.032
          );
        } else {
          // Detonation Phase!
          const bp = (progress - flightFrac) / (1 - flightFrac);
          projGroup.visible = false;
          blastGroup.visible = true;

          if (!landedTriggered) {
            landedTriggered = true;
            this.deps.spawnFireExplosion(landing.x, 0.45, landing.z, isFinal || isSky);
            this.deps.spawnFireParticles(landing.x, 0.4, landing.z, isSky ? 18 : 14);
            this.deps.spawnDustParticles(landing.x, 0.15, landing.z, isSky ? 12 : 6);

            const crater = createGroundCrater(0.62 + sz * 1.8, color);
            crater.position.set(landing.x, 0.03, landing.z);
            this.deps.particlesGroup.add(crater);
            this.deps.addTask({
              id: `vfx_crater_${this.idCounter++}`,
              type: 'skill',
              startTime: Date.now(),
              duration: 1050,
              isComplete: false,
              onUpdate: (p) => {
                if (crater.material instanceof THREE.MeshBasicMaterial) {
                  crater.material.opacity = Math.max(0, 0.9 * (1 - p));
                }
              },
              onComplete: () => {
                this.deps.particlesGroup.remove(crater);
                disposeHierarchy(crater);
              },
            });
          }

          const domeScale = 0.8 + bp * (isSky ? 3.2 : 2.5);
          blastDome.scale.set(domeScale, domeScale * (1.1 - bp * 0.35), domeScale);
          blastDomeMat.opacity = Math.max(0, 0.82 * (1 - bp));

          coreFlash.scale.setScalar(1 + bp * 2.2);
          coreFlashMat.opacity = Math.max(0, 0.95 * (1 - bp * 1.4));

          shockRing.scale.setScalar(0.8 + bp * (isSky ? 4.2 : 3.2));
          shockMat.opacity = Math.max(0, 0.95 * (1 - bp));
          (groundSigil.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - bp));

          tongues.forEach((t) => {
            t.mesh.position.x = 0.15 + bp * t.speed * 1.15;
            t.mesh.scale.set(1 - bp * 0.3, Math.sin(bp * Math.PI) * 1.45, 1 - bp * 0.3);
            t.mat.opacity = Math.max(0, 0.92 * (1 - bp));
          });
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(rootGroup);
        disposeHierarchy(rootGroup);
        onLanded();
      },
    });
  }

  // ==========================================
  // 2. FIRE / ENERGY PILLAR (Rising Ground Eruption)
  // ==========================================
  private runFirePillar(
    sequence: VFXSequence,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const outerColor = sequence.pillar?.color ?? sequence.primaryColor ?? 0xff3b00;
    const innerColor = sequence.pillar?.innerCoreColor ?? sequence.secondaryColor ?? 0xfef08a;
    const pillarConfig = sequence.pillar ?? { height: 5.0, radius: 0.9, color: outerColor, innerCoreColor: innerColor };
    const rad = aoeRadius > 0 ? Math.max(pillarConfig.radius, aoeRadius * 0.78) : pillarConfig.radius;

    const group = new THREE.Group();
    group.position.set(targetPos.x, 0, targetPos.z);
    this.deps.particlesGroup.add(group);

    // 1. Glowing Procedural Floor Sigil
    const sigil = createFloorSigilMesh(rad * 1.35, outerColor, innerColor);
    sigil.position.y = 0.045;
    group.add(sigil);

    // 2. Dual-layer Swirling Fire Pillar
    const pillar = createFirePillarMesh(rad, pillarConfig.height, outerColor, innerColor);
    pillar.scale.set(1, 0.05, 1);
    group.add(pillar);

    // 3. 3 Rising Vortex Flame Rings climbing up the pillar
    const vortexRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const vrMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? innerColor : outerColor,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const vrGeo = new THREE.TorusGeometry(rad * (0.85 + i * 0.14), 0.075, 8, 24);
      vrGeo.rotateX(Math.PI / 2);
      const vr = new THREE.Mesh(vrGeo, vrMat);
      vr.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.16;
      group.add(vr);
      vortexRings.push({ mesh: vr, mat: vrMat, phase: i * 0.22 });
    }

    // 4. 6 Erupting Base Flame Tongues
    const baseFlames: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fGeo = new THREE.ConeGeometry(rad * 0.28, rad * 1.55, 5);
      fGeo.translate(0, rad * 0.78, 0);
      const fMesh = new THREE.Mesh(
        fGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? outerColor : innerColor,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      fMesh.position.set(Math.cos(a) * rad * 0.65, 0.05, Math.sin(a) * rad * 0.65);
      fMesh.rotation.z = -Math.cos(a) * 0.38;
      fMesh.rotation.x = Math.sin(a) * 0.38;
      group.add(fMesh);
      baseFlames.push(fMesh);
    }

    const duration = sequence.durationMs || 720;
    let peakBurst = false;

    this.deps.addTask({
      id: `vfx_pillar_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        sigil.rotation.y += 0.08;
        const sigilPop = progress < 0.2 ? progress / 0.2 : progress > 0.78 ? Math.max(0.01, (1 - progress) / 0.22) : 1;
        sigil.scale.setScalar(Math.max(0.01, sigilPop));

        if (progress < 0.32) {
          const t = progress / 0.32;
          const scaleY = Math.sin((t * Math.PI) / 2) * 1.18;
          pillar.scale.set(0.75 + t * 0.35, scaleY, 0.75 + t * 0.35);
        } else if (progress < 0.68) {
          pillar.scale.set(1.1, 1.04 + Math.sin(progress * Math.PI * 10) * 0.05, 1.1);
          if (!peakBurst) {
            peakBurst = true;
            this.deps.spawnFireParticles(targetPos.x, 0.8, targetPos.z, 14);
          }
        } else {
          const fadeT = (progress - 0.68) / 0.32;
          pillar.scale.set(1.1 - fadeT * 0.45, Math.max(0.01, 1 - fadeT), 1.1 - fadeT * 0.45);
          pillar.traverse((child) => {
            if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
              child.material.opacity = Math.max(0, 0.85 * (1 - fadeT));
            }
          });
        }

        const outer = pillar.userData.outerMesh as THREE.Mesh;
        const inner = pillar.userData.innerMesh as THREE.Mesh;
        if (outer) outer.rotation.y += 0.14;
        if (inner) inner.rotation.y -= 0.2;

        vortexRings.forEach((vr) => {
          const lt = (progress * 1.3 + vr.phase) % 1;
          vr.mesh.position.y = 0.2 + lt * (pillarConfig.height * 0.82);
          vr.mesh.rotation.y += 0.18;
          vr.mesh.scale.setScalar(0.8 + Math.sin(lt * Math.PI) * 0.55);
          vr.mat.opacity = Math.sin(lt * Math.PI) * (1 - Math.max(0, (progress - 0.7) / 0.3)) * 0.9;
        });

        baseFlames.forEach((bf, idx) => {
          const pulse = Math.sin(progress * Math.PI) * (1 + Math.sin(progress * Math.PI * 8 + idx) * 0.2);
          bf.scale.set(1, Math.max(0.01, pulse), 1);
        });

        if (Math.random() < 0.85) {
          this.deps.spawnParticleDot(
            targetPos.x + (Math.random() - 0.5) * rad * 1.4,
            Math.random() * (pillarConfig.height * 0.7),
            targetPos.z + (Math.random() - 0.5) * rad * 1.4,
            Math.random() > 0.45 ? outerColor : innerColor,
            0.055,
            0.032
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 3. COMBUSTION (Implosion -> Supernova Burst)
  // ==========================================
  private runCombustion(
    sequence: VFXSequence,
    targetObj: THREE.Object3D | undefined,
    targetPos: THREE.Vector3,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 640;
    const color = sequence.primaryColor ?? 0xef4444;
    const secondColor = sequence.secondaryColor ?? 0xfbbf24;

    const group = new THREE.Group();
    group.position.set(targetPos.x, 0, targetPos.z);
    this.deps.particlesGroup.add(group);

    const sigil = createFloorSigilMesh(1.1, color, secondColor);
    sigil.position.y = 0.05;
    group.add(sigil);

    // 6 Inward-converging plasma embers -> outward supernova shards
    const shards: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; angle: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const sMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? color : secondColor,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), sMat);
      group.add(sMesh);
      shards.push({ mesh: sMesh, mat: sMat, angle: (i / 8) * Math.PI * 2 });
    }

    const coreMat = new THREE.MeshBasicMaterial({
      color: secondColor,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), coreMat);
    core.position.y = 0.5;
    group.add(core);

    const domeMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const blastDome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), domeMat);
    blastDome.position.y = 0.45;
    group.add(blastDome);

    let burstFired = false;

    this.deps.addTask({
      id: `vfx_combust_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        sigil.rotation.y += 0.1;
        if (progress < 0.44) {
          // Implosion build-up
          const t = progress / 0.44;
          const pulse = 1 + Math.sin(progress * 42) * 0.14;
          if (targetObj) targetObj.scale.setScalar(pulse);
          sigil.scale.setScalar(1.35 - t * 0.75);
          core.scale.setScalar(0.35 + t * 1.1);
          shards.forEach((s, idx) => {
            const r = 1.25 * (1 - t);
            const a = s.angle + t * Math.PI * 2.2;
            s.mesh.position.set(Math.cos(a) * r, 0.45 + Math.sin(t * Math.PI + idx) * 0.35, Math.sin(a) * r);
            s.mesh.rotation.y += 0.25;
          });
          this.deps.spawnParticleDot(targetPos.x, 0.5 + Math.random() * 0.4, targetPos.z, color, 0.05, 0.03);
        } else {
          // Explosive Supernova Detonation!
          if (targetObj) targetObj.scale.setScalar(1);
          const bt = (progress - 0.44) / 0.56;
          if (!burstFired) {
            burstFired = true;
            this.deps.spawnFireExplosion(targetPos.x, 0.5, targetPos.z, true);
          }
          sigil.scale.setScalar(0.6 + bt * 2.1);
          (sigil.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - bt));

          blastDome.scale.setScalar(0.8 + bt * 3.8);
          domeMat.opacity = Math.max(0, 0.85 * (1 - bt));

          core.scale.setScalar(1.4 + bt * 2.2);
          coreMat.opacity = Math.max(0, 0.95 * (1 - bt * 1.4));

          shards.forEach((s) => {
            const r = 0.2 + bt * 1.85;
            s.mesh.position.set(Math.cos(s.angle) * r, 0.45 + Math.sin(bt * Math.PI) * 0.8, Math.sin(s.angle) * r);
            s.mesh.scale.setScalar(1.4 * (1 - bt));
            s.mat.opacity = Math.max(0, 0.95 * (1 - bt));
          });
        }
      },
      onComplete: () => {
        if (targetObj) targetObj.scale.setScalar(1);
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 4. FLAMETHROWER / DUAL-LAYER CONE PLASMA STREAM
  // ==========================================
  private runFlamethrower(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 700;
    const primary = sequence.stream?.color ?? sequence.primaryColor ?? 0xff4500;
    const secondary = sequence.stream?.secondaryColor ?? sequence.secondaryColor ?? 0xfbbf24;

    const diff = new THREE.Vector3().subVectors(targetPos, casterPos);
    const dist = Math.max(1.3, diff.length());
    const dir = diff.clone().normalize();

    const streamGroup = new THREE.Group();
    streamGroup.position.copy(casterPos);
    streamGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    this.deps.particlesGroup.add(streamGroup);

    // Outer Swirling Flame Cone
    const outerGeo = new THREE.ConeGeometry(0.82, dist, 16, 1, true);
    outerGeo.translate(0, -dist / 2, 0);
    outerGeo.rotateX(-Math.PI / 2);
    const outerMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerCone = new THREE.Mesh(outerGeo, outerMat);
    streamGroup.add(outerCone);

    // Hot Inner Plasma Core Cone
    const innerGeo = new THREE.ConeGeometry(0.42, dist * 0.95, 12, 1, true);
    innerGeo.translate(0, -(dist * 0.95) / 2, 0);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color: secondary,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerCone = new THREE.Mesh(innerGeo, innerMat);
    streamGroup.add(innerCone);

    // 4 Traveling Vortex Flame Rings along the cone
    const jetRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? secondary : primary,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), rMat);
      streamGroup.add(rMesh);
      jetRings.push({ mesh: rMesh, mat: rMat, phase: i * 0.25 });
    }

    this.deps.addTask({
      id: `vfx_flame_stream_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        outerCone.rotation.z += 0.26;
        innerCone.rotation.z -= 0.34;
        const env = Math.sin(progress * Math.PI);
        outerMat.opacity = env * 0.65;
        innerMat.opacity = env * 0.82;

        jetRings.forEach((jr) => {
          const lt = (progress * 2.2 + jr.phase) % 1;
          jr.mesh.position.z = lt * dist;
          jr.mesh.scale.setScalar(0.55 + lt * 2.4);
          jr.mat.opacity = Math.sin(lt * Math.PI) * env * 0.9;
        });

        if (progress < 0.85) {
          for (let i = 0; i < 5; i++) {
            const t = Math.random();
            const px = THREE.MathUtils.lerp(casterPos.x, targetPos.x, t) + (Math.random() - 0.5) * 0.75 * t;
            const py = THREE.MathUtils.lerp(casterPos.y, targetPos.y, t) + (Math.random() - 0.5) * 0.35;
            const pz = THREE.MathUtils.lerp(casterPos.z, targetPos.z, t) + (Math.random() - 0.5) * 0.75 * t;
            this.deps.spawnParticleDot(px, py, pz, Math.random() > 0.4 ? primary : secondary, 0.055, 0.036);
          }
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(streamGroup);
        disposeHierarchy(streamGroup);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 5. ICE SPIKES / GLACIAL CRYSTAL ERUPTION
  // ==========================================
  private runIceSpikes(
    sequence: VFXSequence,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 680;
    const primary = sequence.primaryColor ?? 0x38bdf8;
    const secondary = sequence.secondaryColor ?? 0x0284c7;
    const spikeGroup = new THREE.Group();
    spikeGroup.position.set(targetPos.x, 0, targetPos.z);
    this.deps.particlesGroup.add(spikeGroup);

    const spread = Math.max(0.45, aoeRadius * 0.62);
    const sigil = createFloorSigilMesh(spread * 1.65, primary, 0xe0f2fe);
    sigil.position.y = 0.045;
    spikeGroup.add(sigil);

    const frostRingMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const frostRingGeo = new THREE.RingGeometry(0.25, 0.48, 24);
    frostRingGeo.rotateX(-Math.PI / 2);
    const frostRing = new THREE.Mesh(frostRingGeo, frostRingMat);
    frostRing.position.y = 0.08;
    spikeGroup.add(frostRing);

    const spikesContainer = new THREE.Group();
    spikeGroup.add(spikesContainer);

    const offsets = [
      { x: 0, z: 0, h: 1.75, r: 0.3, tilt: 0 },
      { x: -spread, z: spread * 0.6, h: 1.25, r: 0.22, tilt: 0.28 },
      { x: spread, z: -spread * 0.55, h: 1.32, r: 0.24, tilt: -0.26 },
      { x: -spread * 0.55, z: -spread, h: 1.15, r: 0.2, tilt: 0.24 },
      { x: spread * 0.65, z: spread * 0.75, h: 1.2, r: 0.21, tilt: -0.24 },
      { x: 0, z: spread * 0.95, h: 1.05, r: 0.18, tilt: 0.3 },
      { x: -spread * 0.95, z: 0, h: 1.08, r: 0.19, tilt: -0.3 },
    ];

    offsets.forEach((o, idx) => {
      const spike = createIceSpikeMesh(o.h, o.r, idx === 0 ? 0xe0f2fe : primary, secondary);
      spike.position.set(o.x, -o.h * 0.4, o.z);
      spike.rotation.y = (idx / offsets.length) * Math.PI * 2;
      spike.rotation.z = o.tilt;
      spikesContainer.add(spike);
    });

    let shatterTriggered = false;

    this.deps.addTask({
      id: `vfx_ice_spikes_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        sigil.rotation.y += 0.05;
        frostRing.scale.setScalar(0.6 + progress * (spread * 4.2));
        frostRingMat.opacity = Math.max(0, 0.9 * (1 - progress));

        if (progress < 0.28) {
          const t = progress / 0.28;
          const ease = 1 - Math.pow(1 - t, 3);
          spikesContainer.scale.set(1, Math.max(0.05, ease), 1);
          spikesContainer.position.y = (ease - 1) * 0.45;
        } else if (progress < 0.72) {
          spikesContainer.scale.setScalar(1);
          spikesContainer.position.y = 0;
          if (!shatterTriggered) {
            shatterTriggered = true;
            this.deps.spawnIceShatter(targetPos.x, 0.65, targetPos.z, aoeRadius >= 1);
          }
        } else {
          const fadeT = (progress - 0.72) / 0.28;
          spikesContainer.scale.setScalar(Math.max(0.01, 1 - fadeT));
          (sigil.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - fadeT));
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(spikeGroup);
        disposeHierarchy(spikeGroup);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 6. FROST NOVA / RADIAL GLACIAL SHATTER
  // ==========================================
  private runFrostNova(
    sequence: VFXSequence,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 700;
    const primary = sequence.primaryColor ?? 0x38bdf8;
    const secondary = sequence.secondaryColor ?? 0xbae6fd;
    const maxRad = Math.max(1.25, (aoeRadius + 0.85) * 1.15);

    const group = new THREE.Group();
    group.position.set(targetPos.x, 0.05, targetPos.z);

    const sigil = createFloorSigilMesh(maxRad * 1.05, primary, secondary);
    group.add(sigil);

    // Expanding Frost Dome
    const domeMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      domeMat
    );
    group.add(dome);

    // Expanding Frost Ring
    const ringGeo = new THREE.RingGeometry(0.2, 0.58, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: secondary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);

    // 12 Radial Crystal Shards
    const shards: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const shard = createIceSpikeMesh(0.85, 0.16, i % 2 === 0 ? secondary : primary, primary);
      shard.rotation.z = -Math.PI / 3;
      const holder = new THREE.Group();
      holder.rotation.y = angle;
      holder.add(shard);
      group.add(holder);
      shards.push(shard);
    }

    this.deps.particlesGroup.add(group);
    this.deps.spawnIceShatter(targetPos.x, 0.45, targetPos.z, aoeRadius >= 1);

    this.deps.addTask({
      id: `vfx_frost_nova_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        sigil.rotation.y -= 0.06;
        (sigil.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * 0.9;

        const s = 1 + progress * maxRad * 2.5;
        ring.scale.setScalar(s);
        ringMat.opacity = Math.max(0, 0.95 * (1 - progress));

        dome.scale.setScalar(0.6 + progress * maxRad * 2.1);
        domeMat.opacity = Math.max(0, 0.42 * (1 - progress));

        shards.forEach((sh) => {
          sh.position.x = progress * maxRad * 0.95;
          sh.scale.setScalar(Math.sin(progress * Math.PI) * 1.35);
        });

        if (Math.random() < 0.75) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * maxRad;
          this.deps.spawnParticleDot(
            targetPos.x + Math.cos(a) * r,
            0.3 + Math.random() * 0.7,
            targetPos.z + Math.sin(a) * r,
            secondary,
            0.05,
            0.03
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 7. VOLUMETRIC 3D LIGHTNING STORM / CHAIN VOLT
  // ==========================================
  private runLightningStorm(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 580;
    const primary = sequence.primaryColor ?? 0x00f0ff;
    const secondary = sequence.secondaryColor ?? 0xfef08a;

    const boltGroup = new THREE.Group();
    this.deps.particlesGroup.add(boltGroup);

    const sigilRad = Math.max(0.85, aoeRadius * 0.65 + 0.75);
    const sigil = createFloorSigilMesh(sigilRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.045, targetPos.z);
    boltGroup.add(sigil);

    // Storm halo cloud ring above target
    const cloudGeo = new THREE.TorusGeometry(sigilRad * 0.75, 0.12, 8, 22);
    cloudGeo.rotateX(Math.PI / 2);
    const cloudMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cloudRing = new THREE.Mesh(cloudGeo, cloudMat);
    cloudRing.position.set(targetPos.x, 4.8, targetPos.z);
    boltGroup.add(cloudRing);

    // Volumetric 3D jagged lightning bolts (cylinder segments instead of 1px WebGL lines!)
    const boltCount = aoeRadius > 0 ? 4 : 2;
    const segs = 8;
    const segGeo = new THREE.CylinderGeometry(1, 1, 1, 5);
    const boltSpecs: {
      start: THREE.Vector3;
      end: THREE.Vector3;
      coreSegs: THREE.Mesh[];
      glowSegs: THREE.Mesh[];
    }[] = [];

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
    });
    const glowMatA = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowMatB = new THREE.MeshBasicMaterial({
      color: secondary,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (let b = 0; b < boltCount; b++) {
      const offsetX = b === 0 ? 0 : (Math.random() - 0.5) * Math.max(0.85, aoeRadius * 1.4);
      const offsetZ = b === 0 ? 0 : (Math.random() - 0.5) * Math.max(0.85, aoeRadius * 1.4);
      const end = new THREE.Vector3(targetPos.x + offsetX, 0.2, targetPos.z + offsetZ);
      const isChain = b === 1 && aoeRadius === 0 && casterPos.distanceTo(targetPos) > 0.5;
      const start = isChain
        ? casterPos.clone().add(new THREE.Vector3(0, 0.25, 0))
        : new THREE.Vector3(end.x + (Math.random() - 0.5) * 0.7, 5.2, end.z + (Math.random() - 0.5) * 0.7);

      const coreSegs: THREE.Mesh[] = [];
      const glowSegs: THREE.Mesh[] = [];
      for (let i = 0; i < segs; i++) {
        const cm = new THREE.Mesh(segGeo, coreMat);
        const gm = new THREE.Mesh(segGeo, b % 2 === 0 ? glowMatA : glowMatB);
        boltGroup.add(cm, gm);
        coreSegs.push(cm);
        glowSegs.push(gm);
      }
      boltSpecs.push({ start, end, coreSegs, glowSegs });
    }

    // Impact electric orb + expanding voltage shockwave
    const flashGeo = new THREE.IcosahedronGeometry(0.42 + aoeRadius * 0.22, 1);
    const flashMat = new THREE.MeshBasicMaterial({
      color: primary,
      wireframe: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.copy(targetPos);
    boltGroup.add(flash);

    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpMid = new THREE.Vector3();

    const updateBoltGeometry = () => {
      for (const spec of boltSpecs) {
        const pts: THREE.Vector3[] = [spec.start.clone()];
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          pts.push(
            new THREE.Vector3(
              THREE.MathUtils.lerp(spec.start.x, spec.end.x, t) + (Math.random() - 0.5) * 0.42,
              THREE.MathUtils.lerp(spec.start.y, spec.end.y, t) + (Math.random() - 0.5) * 0.2,
              THREE.MathUtils.lerp(spec.start.z, spec.end.z, t) + (Math.random() - 0.5) * 0.42
            )
          );
        }
        pts.push(spec.end.clone());

        for (let i = 0; i < segs; i++) {
          tmpA.copy(pts[i]);
          tmpB.copy(pts[i + 1]);
          tmpDir.subVectors(tmpB, tmpA);
          const len = Math.max(0.01, tmpDir.length());
          tmpDir.divideScalar(len);
          tmpMid.addVectors(tmpA, tmpB).multiplyScalar(0.5);

          const cm = spec.coreSegs[i];
          cm.position.copy(tmpMid);
          cm.quaternion.setFromUnitVectors(upVec, tmpDir);
          cm.scale.set(0.032, len, 0.032);

          const gm = spec.glowSegs[i];
          gm.position.copy(tmpMid);
          gm.quaternion.setFromUnitVectors(upVec, tmpDir);
          gm.scale.set(0.095, len * 1.04, 0.095);
        }
      }
    };

    updateBoltGeometry();
    let frameTick = 0;

    this.deps.addTask({
      id: `vfx_lightning_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        frameTick++;
        if (frameTick % 2 === 0) updateBoltGeometry();

        const flicker = progress > 0.72 ? Math.max(0, (1 - progress) / 0.28) : 0.75 + Math.random() * 0.25;
        coreMat.opacity = flicker;
        glowMatA.opacity = flicker * 0.75;
        glowMatB.opacity = flicker * 0.75;
        cloudRing.rotation.z += 0.14;
        cloudMat.opacity = Math.sin(progress * Math.PI) * 0.7;

        sigil.rotation.y += 0.12;
        (sigil.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * 0.9;

        flash.rotation.y += 0.35;
        flash.scale.setScalar(0.9 + Math.sin(progress * Math.PI * 5) * 0.45);
        flashMat.opacity = Math.max(0, 1 - progress);

        if (Math.random() < 0.85) {
          this.deps.spawnElectricSparks(targetPos.x, 0.48, targetPos.z, Math.random() > 0.4 ? primary : secondary);
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(boltGroup);
        disposeHierarchy(boltGroup);
        segGeo.dispose();
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 8. HOLY PILLAR / CELESTIAL BLESSING
  // ==========================================
  private runHolyPillar(
    sequence: VFXSequence,
    targetObj: THREE.Object3D | undefined,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 650;
    const primary = sequence.pillar?.color ?? sequence.primaryColor ?? 0xfef08a;
    const secondary = sequence.pillar?.innerCoreColor ?? sequence.secondaryColor ?? 0xfacc15;
    const radius = aoeRadius > 0 ? Math.max(0.75, aoeRadius * 0.65) : (sequence.pillar?.radius ?? 0.65);

    const group = new THREE.Group();
    group.position.set(targetPos.x, 0, targetPos.z);

    const pillarGeo = new THREE.CylinderGeometry(radius * 0.85, radius, 6.5, 18, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 3.25;
    group.add(pillar);

    // Ascending Halo Rings
    const halos: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const hGeo = new THREE.RingGeometry(radius * 0.75, radius * 1.05, 24);
      hGeo.rotateX(-Math.PI / 2);
      const hMat = new THREE.MeshBasicMaterial({ color: secondary, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      const hMesh = new THREE.Mesh(hGeo, hMat);
      hMesh.position.y = 0.1 + i * 0.5;
      group.add(hMesh);
      halos.push(hMesh);
    }

    this.deps.particlesGroup.add(group);
    this.deps.spawnGoldenStars(targetPos.x, 0.25, targetPos.z, 14);

    this.deps.addTask({
      id: `vfx_holy_${this.idCounter++}`,
      type: 'heal',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        pillarMat.opacity = Math.sin(progress * Math.PI) * 0.65;
        pillar.rotation.y += 0.06;

        halos.forEach((h, idx) => {
          const offsetP = (progress + idx * 0.25) % 1;
          h.position.y = offsetP * 2.4;
          h.scale.setScalar(0.8 + Math.sin(offsetP * Math.PI) * 0.4);
        });

        if (targetObj?.scale && typeof targetObj.scale.setScalar === 'function') {
          targetObj.scale.setScalar(1 + Math.sin(progress * Math.PI) * 0.12);
        }
      },
      onComplete: () => {
        if (targetObj?.scale && typeof targetObj.scale.setScalar === 'function') {
          targetObj.scale.setScalar(1);
        }
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 9. VOID MIASMA & NECROMANTIC LIFE DRAIN
  // ==========================================
  private runVoidMiasma(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 650;
    const primary = sequence.primaryColor ?? 0x8b5cf6;
    const secondary = sequence.secondaryColor ?? 0x10b981;

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    // Swirling Miasma Ring at Target
    const rad = Math.max(0.65, aoeRadius * 0.7);
    const vortexGeo = new THREE.RingGeometry(0.15, rad, 20);
    vortexGeo.rotateX(-Math.PI / 2);
    const vortexMat = new THREE.MeshBasicMaterial({ color: primary, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const vortex = new THREE.Mesh(vortexGeo, vortexMat);
    vortex.position.set(targetPos.x, 0.06, targetPos.z);
    group.add(vortex);

    // Siphon Orbs traveling from target back to caster
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const oGeo = new THREE.OctahedronGeometry(0.11, 0);
      const oMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? primary : secondary });
      const orb = new THREE.Mesh(oGeo, oMat);
      orb.position.copy(targetPos);
      group.add(orb);
      orbs.push(orb);
    }

    this.deps.addTask({
      id: `vfx_miasma_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        vortex.rotation.z += 0.18;
        vortex.scale.setScalar(0.8 + Math.sin(progress * Math.PI) * 0.5);
        vortexMat.opacity = Math.max(0, 0.85 * (1 - progress * 0.8));

        orbs.forEach((orb, idx) => {
          const localP = Math.max(0, Math.min(1, (progress - idx * 0.1) / 0.7));
          orb.position.lerpVectors(targetPos, casterPos, localP);
          orb.position.y += Math.sin(localP * Math.PI) * (0.45 + idx * 0.1);
          orb.rotation.x += 0.2;
          orb.rotation.y += 0.2;
        });

        if (Math.random() < 0.7) {
          this.deps.spawnParticleDot(
            targetPos.x + (Math.random() - 0.5) * 0.5,
            0.3 + Math.random() * 0.5,
            targetPos.z + (Math.random() - 0.5) * 0.5,
            primary,
            0.045,
            0.035
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 10. HEAVY SLAM & SEISMIC ROCK ERUPTION
  // ==========================================
  private runHeavySlam(
    sequence: VFXSequence,
    _casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 600;
    const primary = sequence.primaryColor ?? 0xf59e0b;
    const secondary = sequence.secondaryColor ?? 0x78716c;

    const slamGroup = new THREE.Group();
    slamGroup.position.set(targetPos.x, 0, targetPos.z);
    this.deps.particlesGroup.add(slamGroup);

    const baseDist = Math.max(0.65, aoeRadius * 0.72);

    // Double Seismic Shockwave Rings
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const r1Geo = new THREE.RingGeometry(0.28, 0.52, 26);
    r1Geo.rotateX(-Math.PI / 2);
    const ring1 = new THREE.Mesh(r1Geo, ring1Mat);
    ring1.position.y = 0.06;
    slamGroup.add(ring1);

    // 6 Radial Glowing Ground Fissure Wedges
    const fissures: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fMat = new THREE.MeshBasicMaterial({
        color: primary,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const fGeo = new THREE.PlaneGeometry(0.14, baseDist * 1.65);
      fGeo.rotateX(-Math.PI / 2);
      fGeo.translate(0, 0.045, baseDist * 0.82);
      const fMesh = new THREE.Mesh(fGeo, fMat);
      fMesh.rotation.y = a;
      slamGroup.add(fMesh);
      fissures.push({ mesh: fMesh, mat: fMat });
    }

    // Radial erupting boulders
    const rocks: { mesh: THREE.Mesh; angle: number; dist: number; peakY: number }[] = [];
    const rockCount = aoeRadius > 0 ? 12 : 8;

    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 2;
      const rGeo = new THREE.DodecahedronGeometry(0.16 + Math.random() * 0.1, 0);
      const rMat = new THREE.MeshStandardMaterial({
        color: secondary,
        emissive: primary,
        emissiveIntensity: 0.65,
        roughness: 0.8,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.scale.setScalar(0.01);
      slamGroup.add(rMesh);
      rocks.push({
        mesh: rMesh,
        angle,
        dist: baseDist * (0.7 + Math.random() * 0.6),
        peakY: 0.55 + Math.random() * 0.55,
      });
    }

    let impactDone = false;

    this.deps.addTask({
      id: `vfx_slam_${this.idCounter++}`,
      type: 'attack',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        if (progress > 0.34) {
          const p = (progress - 0.34) / 0.66;
          if (!impactDone) {
            impactDone = true;
            this.deps.spawnDustParticles(targetPos.x, 0.25, targetPos.z, aoeRadius > 0 ? 22 : 14);
            this.deps.spawnElectricSparks(targetPos.x, 0.35, targetPos.z, primary);
          }

          ring1.scale.setScalar(0.8 + p * (baseDist * 3.8));
          ring1Mat.opacity = Math.max(0, 0.92 * (1 - p));

          fissures.forEach((f) => {
            f.mesh.scale.set(1, 1, Math.min(1, p * 2.4));
            f.mat.opacity = Math.max(0, 0.88 * (1 - p));
          });

          rocks.forEach(({ mesh, angle, dist, peakY }) => {
            const curD = dist * Math.min(1, p * 1.75);
            mesh.position.set(
              Math.cos(angle) * curD,
              Math.sin(p * Math.PI) * peakY,
              Math.sin(angle) * curD
            );
            mesh.scale.setScalar(Math.sin(p * Math.PI) * 1.3);
            mesh.rotation.x += 0.2;
            mesh.rotation.z += 0.18;
          });
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(slamGroup);
        disposeHierarchy(slamGroup);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 11. BLADE TEMPEST (Multi-Slash / X-Slash / Cone / Spin / Guillotine)
  // ==========================================
  private runBladeTempest(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dir: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 520;
    const primary = sequence.primaryColor ?? 0x9d4edd;
    const secondary = sequence.secondaryColor ?? 0xffffff;
    const style = sequence.slashStyle ?? 'single';
    const slashCount = sequence.slashCount ?? (style === 'cross_x' ? 2 : style === 'flurry' ? 5 : style === 'cone_slashes' ? 4 : 1);

    const slashGroup = new THREE.Group();
    const center = style === 'cone_slashes'
      ? casterPos.clone().addScaledVector(dir, 1.1)
      : targetPos.clone();
    slashGroup.position.set(center.x, 0.45, center.z);
    this.deps.particlesGroup.add(slashGroup);

    const baseAngleY = Math.atan2(dir.x, dir.z);
    const radius = style === 'spin'
      ? Math.max(0.95, aoeRadius + 0.4)
      : style === 'cone_slashes'
      ? 1.15
      : Math.max(0.68, aoeRadius * 0.55 + 0.65);

    const slashes: { mesh: THREE.Group; startP: number; endP: number; rotZ: number; rotY: number; rotX: number }[] = [];

    for (let i = 0; i < slashCount; i++) {
      const arcAngle = style === 'spin' ? Math.PI * 1.65 : style === 'cone_slashes' ? Math.PI * 0.75 : Math.PI * 0.9;
      const slashMesh = createSlashWaveMesh(radius, 0.26, arcAngle, i % 2 === 0 ? primary : secondary, secondary);
      slashMesh.visible = false;
      slashGroup.add(slashMesh);

      let rotZ = 0;
      let rotY = baseAngleY;
      let rotX = 0;

      if (style === 'cross_x') {
        rotZ = i === 0 ? Math.PI / 4 : -Math.PI / 4;
      } else if (style === 'guillotine') {
        rotZ = Math.PI / 2;
      } else if (style === 'flurry') {
        rotZ = (i * 1.15) - 1.2;
        rotY = baseAngleY + (i - slashCount / 2) * 0.35;
      } else if (style === 'cone_slashes') {
        rotZ = (i % 2 === 0 ? 0.2 : -0.2);
        rotY = baseAngleY + (i - (slashCount - 1) / 2) * 0.28;
      }

      const span = Math.min(0.45, 0.85 / slashCount);
      const startP = (i / slashCount) * (1 - span);
      slashes.push({ mesh: slashMesh, startP, endP: startP + span, rotZ, rotY, rotX });
    }

    this.deps.addTask({
      id: `vfx_blade_${this.idCounter++}`,
      type: 'attack',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        slashes.forEach((s) => {
          if (progress >= s.startP && progress <= s.endP) {
            if (!s.mesh.visible) {
              s.mesh.visible = true;
              this.deps.spawnSlashParticles(center.x, 0.45, center.z, primary);
            }
            const localP = (progress - s.startP) / (s.endP - s.startP);
            s.mesh.rotation.set(s.rotX, s.rotY, s.rotZ);
            if (style === 'spin') {
              s.mesh.rotation.y = s.rotY + localP * Math.PI * 3;
            } else {
              s.mesh.rotation.y = s.rotY + (localP - 0.5) * 1.2;
            }
            s.mesh.scale.setScalar(0.65 + Math.sin(localP * Math.PI) * 0.65);
          } else {
            s.mesh.visible = false;
          }
        });
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(slashGroup);
        disposeHierarchy(slashGroup);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 12. SNIPER SHOT (Laser Lock-On + Sonic Rings)
  // ==========================================
  private runSniperShot(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dir: THREE.Vector3,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 480;
    const primary = sequence.primaryColor ?? 0xfacc15;
    const secondary = sequence.secondaryColor ?? 0xef4444;

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    // Laser Sight Line
    const laserGeo = new THREE.BufferGeometry().setFromPoints([casterPos, targetPos]);
    const laserMat = new THREE.LineBasicMaterial({ color: secondary, transparent: true, opacity: 0.9 });
    const laserLine = new THREE.Line(laserGeo, laserMat);
    group.add(laserLine);

    // Target Crosshair Ring
    const crossGeo = new THREE.RingGeometry(0.22, 0.32, 16);
    crossGeo.rotateX(-Math.PI / 2);
    const crossMat = new THREE.MeshBasicMaterial({ color: secondary, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const crosshair = new THREE.Mesh(crossGeo, crossMat);
    crosshair.position.set(targetPos.x, 0.45, targetPos.z);
    crosshair.lookAt(casterPos);
    group.add(crosshair);

    // High-Velocity Bullet Mesh
    const bullet = createProjectileArrowMesh(primary, 0xffffff, 1.2);
    bullet.position.copy(casterPos);
    bullet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    bullet.visible = false;
    group.add(bullet);

    // Sonic Boom Rings along path
    const sonicRings: THREE.Mesh[] = [];
    for (let i = 1; i <= 3; i++) {
      const rGeo = new THREE.RingGeometry(0.08, 0.16, 16);
      const rMat = new THREE.MeshBasicMaterial({ color: primary, side: THREE.DoubleSide, transparent: true, opacity: 0 });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.lerpVectors(casterPos, targetPos, i / 4);
      rMesh.lookAt(targetPos);
      group.add(rMesh);
      sonicRings.push(rMesh);
    }

    this.deps.addTask({
      id: `vfx_sniper_${this.idCounter++}`,
      type: 'projectile',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        if (progress < 0.38) {
          // Lock-on phase
          const lockP = progress / 0.38;
          crosshair.scale.setScalar(1.8 - lockP * 0.9);
          crosshair.rotation.z += 0.2;
        } else {
          // Supersonic shot phase
          laserLine.visible = false;
          bullet.visible = true;
          const shotP = Math.min(1, (progress - 0.38) / 0.35);
          bullet.position.lerpVectors(casterPos, targetPos, shotP);

          sonicRings.forEach((ring, idx) => {
            const triggerT = (idx + 1) / 4;
            if (shotP >= triggerT) {
              const rp = Math.min(1, (shotP - triggerT) * 2.5);
              ring.scale.setScalar(1 + rp * 3.2);
              (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - rp));
            }
          });
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 13. ARROW VOLLEY / RAIN OF ARROWS
  // ==========================================
  private runArrowVolley(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 560;
    const primary = sequence.primaryColor ?? 0x43c878;
    const secondary = sequence.secondaryColor ?? 0xfacc15;
    const isRain = aoeRadius > 0 || (sequence.projectiles?.some((p) => p.fromSky) ?? false);

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const count = isRain ? Math.max(9, aoeRadius * 6) : (sequence.projectiles?.length || 3);
    const arrows: { mesh: THREE.Group; start: THREE.Vector3; end: THREE.Vector3; delay: number }[] = [];

    for (let i = 0; i < count; i++) {
      const arrow = createProjectileArrowMesh(0x854d0e, i % 2 === 0 ? primary : secondary, 1.0);
      group.add(arrow);

      const spreadR = isRain ? Math.max(0.65, aoeRadius * 0.85) : 0.25;
      const angle = (i / count) * Math.PI * 2;
      const rad = isRain ? Math.random() * spreadR : (i - (count - 1) / 2) * 0.22;
      const end = new THREE.Vector3(
        targetPos.x + (isRain ? Math.cos(angle) * rad : rad),
        0.15,
        targetPos.z + (isRain ? Math.sin(angle) * rad : rad)
      );
      const start = isRain
        ? new THREE.Vector3(end.x - 1.2, 5.2 + Math.random() * 1.5, end.z - 1.2)
        : casterPos.clone();

      arrows.push({ mesh: arrow, start, end, delay: (i / count) * 0.35 });
    }

    this.deps.addTask({
      id: `vfx_volley_${this.idCounter++}`,
      type: 'projectile',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        arrows.forEach(({ mesh, start, end, delay }) => {
          const localP = Math.max(0, Math.min(1, (progress - delay) / (1 - delay)));
          const arcY = isRain ? 0 : Math.sin(localP * Math.PI) * 0.85;
          const cur = new THREE.Vector3().lerpVectors(start, end, localP);
          cur.y += arcY;
          mesh.position.copy(cur);

          const dir = new THREE.Vector3().subVectors(end, start).normalize();
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
        });
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 14. CANNON BARRAGE / ALCHEMICAL BOMB
  // ==========================================
  private runCannonBarrage(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 580;
    const primary = sequence.primaryColor ?? 0xf97316;
    const secondary = sequence.secondaryColor ?? 0x334155;

    const bombGeo = new THREE.SphereGeometry(0.18, 10, 10);
    const bombMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: primary,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.7,
    });
    const bomb = new THREE.Mesh(bombGeo, bombMat);
    bomb.position.copy(casterPos);
    this.deps.particlesGroup.add(bomb);

    this.deps.addTask({
      id: `vfx_cannon_${this.idCounter++}`,
      type: 'projectile',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        bomb.position.lerpVectors(casterPos, targetPos, progress);
        bomb.position.y += Math.sin(progress * Math.PI) * 1.45;
        bomb.rotation.x += 0.25;
        this.deps.spawnParticleDot(bomb.position.x, bomb.position.y + 0.1, bomb.position.z, primary, 0.04, 0.03);
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(bomb);
        bombGeo.dispose();
        bombMat.dispose();
        this.deps.spawnFireExplosion(targetPos.x, 0.35, targetPos.z, aoeRadius > 0);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 15. BLACK HOLE (Samurai do Vazio / Singularity Cross Pull)
  // ==========================================
  private runBlackHole(
    sequence: VFXSequence,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 780;
    const primary = sequence.primaryColor ?? 0x9d4edd;
    const secondary = sequence.secondaryColor ?? 0xef4444;

    const group = new THREE.Group();
    group.position.set(targetPos.x, 0.55, targetPos.z);
    this.deps.particlesGroup.add(group);

    const bh = createBlackHoleMesh(0.42, 0x05020a, primary, secondary);
    group.add(bh);

    // 4 Cardinal Cross Pull Beams on Ground (2 tiles each direction)
    const crossLen = Math.max(2.2, aoeRadius + 0.4) * 2;
    const beamMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beamXGeo = new THREE.PlaneGeometry(crossLen, 0.55);
    beamXGeo.rotateX(-Math.PI / 2);
    const beamX = new THREE.Mesh(beamXGeo, beamMat);
    beamX.position.y = -0.49;
    group.add(beamX);

    const beamZGeo = new THREE.PlaneGeometry(0.55, crossLen);
    beamZGeo.rotateX(-Math.PI / 2);
    const beamZ = new THREE.Mesh(beamZGeo, beamMat);
    beamZ.position.y = -0.49;
    group.add(beamZ);

    // Inward Implosion Rings
    const pullRingGeo = new THREE.RingGeometry(1.6, 1.85, 28);
    pullRingGeo.rotateX(-Math.PI / 2);
    const pullRingMat = new THREE.MeshBasicMaterial({ color: secondary, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const pullRing = new THREE.Mesh(pullRingGeo, pullRingMat);
    pullRing.position.y = -0.48;
    group.add(pullRing);

    this.deps.addTask({
      id: `vfx_blackhole_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const { rim, disk, subRing } = bh.userData;
        if (rim) rim.rotation.y -= 0.18;
        if (disk) disk.rotation.z += 0.22;
        if (subRing) {
          subRing.rotation.y += 0.25;
          subRing.rotation.x += 0.12;
        }

        // Pull ring shrinks INWARD toward center (gravitational suction)
        const suctionP = (progress * 2.5) % 1;
        pullRing.scale.setScalar(Math.max(0.1, 1.3 - suctionP * 1.2));

        if (progress < 0.25) {
          bh.scale.setScalar(progress / 0.25);
        } else if (progress < 0.78) {
          bh.scale.setScalar(1 + Math.sin(progress * 30) * 0.12);
        } else {
          // Violent implosion then burst
          const endT = (progress - 0.78) / 0.22;
          bh.scale.setScalar(Math.max(0.02, 1 - endT));
          beamMat.opacity = Math.max(0, 0.65 * (1 - endT));
        }

        // Spawn particles being pulled from cross arms to center
        if (Math.random() < 0.85) {
          const arm = Math.floor(Math.random() * 4);
          const dist = (1 - progress * 0.8) * 2.0;
          const px = targetPos.x + (arm === 0 ? dist : arm === 1 ? -dist : 0);
          const pz = targetPos.z + (arm === 2 ? dist : arm === 3 ? -dist : 0);
          this.deps.spawnParticleDot(px, 0.35, pz, Math.random() > 0.4 ? primary : secondary, 0.05, 0.045);
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 16. CRIMSON HORIZON (Ultimate: Lágrimas Rubras do Horizonte Falso 5x5)
  // ==========================================
  private runCrimsonHorizon(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 1050;
    const primary = sequence.primaryColor ?? 0xdc2626;     // Crimson red
    const secondary = sequence.secondaryColor ?? 0x9d4edd; // Abyssal violet/white
    const center = aoeRadius >= 2 ? casterPos : targetPos;

    const group = new THREE.Group();
    group.position.set(center.x, 0, center.z);
    this.deps.particlesGroup.add(group);

    // 1. Monochrome / Abyssal 5x5 World-Darkening Dome
    const domeRad = Math.max(2.6, aoeRadius + 0.8);
    const domeGeo = new THREE.SphereGeometry(domeRad, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x07030d,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    group.add(dome);

    // 2. False Crimson Horizon Ring
    const horizonGeo = new THREE.RingGeometry(domeRad * 0.88, domeRad * 1.04, 32);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.MeshBasicMaterial({
      color: primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    });
    const horizon = new THREE.Mesh(horizonGeo, horizonMat);
    horizon.position.y = 0.06;
    group.add(horizon);

    // 3. 28 Criss-Crossing Dimensional Crimson Slash Threads across the 5x5 space
    const slashLines: THREE.Line[] = [];
    for (let i = 0; i < 28; i++) {
      const a1 = Math.random() * Math.PI * 2;
      const a2 = a1 + Math.PI + (Math.random() - 0.5) * 1.1;
      const p1 = new THREE.Vector3(Math.cos(a1) * domeRad, 0.15 + Math.random() * 1.8, Math.sin(a1) * domeRad);
      const p2 = new THREE.Vector3(Math.cos(a2) * domeRad, 0.15 + Math.random() * 1.8, Math.sin(a2) * domeRad);
      const lGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const lMat = new THREE.LineBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : i % 3 === 1 ? primary : secondary,
        transparent: true,
        opacity: 0,
      });
      const line = new THREE.Line(lGeo, lMat);
      group.add(line);
      slashLines.push(line);
    }

    // 4. Giant Final Horizon Crescent Wave
    const giantSlash = createSlashWaveMesh(domeRad * 0.95, 0.45, Math.PI * 1.5, primary, 0xffffff);
    giantSlash.position.y = 0.65;
    giantSlash.visible = false;
    group.add(giantSlash);

    this.deps.addTask({
      id: `vfx_crimson_horizon_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        if (progress < 0.28) {
          // Phase 1: World loses color (dome expands slowly and dramatically)
          const t = progress / 0.28;
          const smoothT = 1 - Math.pow(1 - t, 2);
          dome.scale.setScalar(smoothT);
          horizon.scale.setScalar(smoothT);
          horizon.rotation.z = progress * Math.PI * 2;
        } else if (progress < 0.80) {
          // Phase 2: Deliberate flurry of crimson horizon threads & falling crimson tears
          dome.scale.setScalar(1);
          horizon.scale.setScalar(1);
          horizon.rotation.z = progress * Math.PI * 2;
          const flurryP = (progress - 0.28) / 0.52;
          slashLines.forEach((line, idx) => {
            const appearT = idx / slashLines.length;
            const mat = line.material as THREE.LineBasicMaterial;
            if (flurryP >= appearT) {
              mat.opacity = Math.sin(Math.min(1, (flurryP - appearT) * 2.4) * Math.PI);
            }
          });

          // Crimson tears raining in 5x5
          for (let k = 0; k < 2; k++) {
            const rx = center.x + (Math.random() - 0.5) * domeRad * 1.6;
            const rz = center.z + (Math.random() - 0.5) * domeRad * 1.6;
            this.deps.spawnParticleDot(rx, 0.3 + Math.random() * 1.5, rz, Math.random() > 0.3 ? primary : secondary, 0.055, 0.032);
          }
        } else {
          // Phase 3: Final Horizon Cleave shatters the dome in slow motion
          const endT = (progress - 0.80) / 0.20;
          giantSlash.visible = true;
          giantSlash.rotation.y += 0.14;
          giantSlash.scale.setScalar(0.8 + endT * 0.55);
          domeMat.opacity = Math.max(0, 0.72 * (1 - endT));
          horizonMat.opacity = Math.max(0, 0.95 * (1 - endT));
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 16B. PRISMATIC APOCALYPSE (Ultimate do Omnimago: Apocalipse Prismático 5x5)
  // ==========================================
  private runPrismaticApocalypse(
    sequence: VFXSequence,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 3000;
    const center = targetPos;
    const domeRad = Math.max(2.6, aoeRadius + 0.8);

    const group = new THREE.Group();
    group.position.set(center.x, 0, center.z);
    this.deps.particlesGroup.add(group);

    // 4 Elemental colors: Fire, Ice, Lightning, Wind
    const elemColors = [0xff5722, 0x06b6d4, 0xfacc15, 0x14b8a6];
    const prismaticColor = sequence.primaryColor ?? 0xd946ef;

    // 1. Cosmic-Prismatic Dome enveloping the 5x5 zone
    const domeGeo = new THREE.SphereGeometry(domeRad, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x160826,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    group.add(dome);

    // 2. Counter-rotating ground arcane rings
    const outerRingGeo = new THREE.RingGeometry(domeRad * 0.88, domeRad * 1.03, 36);
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: prismaticColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.position.y = 0.06;
    group.add(outerRing);

    const innerRingGeo = new THREE.RingGeometry(domeRad * 0.45, domeRad * 0.56, 24);
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = 0.08;
    group.add(innerRing);

    // 3. 4 Orbiting Elemental Orbs (Fire, Ice, Lightning, Wind) spiraling inward
    const orbs: THREE.Mesh[] = [];
    const orbGeo = new THREE.SphereGeometry(0.24, 14, 12);
    for (let i = 0; i < 4; i++) {
      const orbMat = new THREE.MeshBasicMaterial({
        color: elemColors[i],
        transparent: true,
        opacity: 0.95,
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      group.add(orb);
      orbs.push(orb);
    }

    // 4. Central Prismatic Core Sphere
    const coreGeo = new THREE.SphereGeometry(0.32, 16, 14);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 1.65;
    group.add(core);

    // 5. Colossal Vertical Prismatic Sky Beam
    const pillarGeo = new THREE.CylinderGeometry(0.55, 0.85, 8.5, 20, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: prismaticColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 4.25;
    group.add(pillar);

    const innerBeamGeo = new THREE.CylinderGeometry(0.22, 0.35, 8.5, 16, 1, true);
    const innerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const innerBeam = new THREE.Mesh(innerBeamGeo, innerBeamMat);
    innerBeam.position.y = 4.25;
    group.add(innerBeam);

    // 6. 4 Staggered Expanding Elemental Shockwave Rings
    const shockwaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; delay: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const swGeo = new THREE.RingGeometry(0.35, 0.62, 32);
      swGeo.rotateX(-Math.PI / 2);
      const swMat = new THREE.MeshBasicMaterial({
        color: elemColors[i],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sw = new THREE.Mesh(swGeo, swMat);
      sw.position.y = 0.1 + i * 0.04;
      group.add(sw);
      shockwaves.push({ mesh: sw, mat: swMat, delay: i * 0.08 });
    }

    let burstFireDone = false;
    let burstIceDone = false;
    let burstElecDone = false;
    let burstStarsDone = false;

    this.deps.addTask({
      id: `vfx_prismatic_apocalypse_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        outerRing.rotation.z = progress * Math.PI * 3;
        innerRing.rotation.z = -progress * Math.PI * 5;

        if (progress < 0.36) {
          // Phase 1: Convergence — Dome opens & 4 elemental orbs spiral inward into the central core
          const t = progress / 0.36;
          const easeOut = 1 - Math.pow(1 - t, 2);
          dome.scale.setScalar(easeOut);
          outerRing.scale.setScalar(easeOut);
          innerRing.scale.setScalar(easeOut);

          const orbitRadius = domeRad * 0.92 * (1 - t * 0.88);
          const orbitAngleBase = t * Math.PI * 3.5;
          const orbHeight = 0.45 + t * 1.2;

          for (let i = 0; i < 4; i++) {
            const angle = orbitAngleBase + (i * Math.PI) / 2;
            const ox = Math.cos(angle) * orbitRadius;
            const oz = Math.sin(angle) * orbitRadius;
            orbs[i].position.set(ox, orbHeight, oz);
            orbs[i].scale.setScalar(0.8 + t * 0.5);
            this.deps.spawnParticleDot(
              center.x + ox,
              orbHeight,
              center.z + oz,
              elemColors[i],
              0.075,
              0.032
            );
          }

          coreMat.opacity = t * 0.95;
          core.scale.setScalar(0.35 + t * 1.15);
        } else if (progress < 0.72) {
          // Phase 2: Prismatic Cataclysm — Sky beam strikes + 4 elemental bursts unleash
          const t = (progress - 0.36) / 0.36;
          dome.scale.setScalar(1);
          outerRing.scale.setScalar(1);
          innerRing.scale.setScalar(1);

          for (let i = 0; i < 4; i++) {
            orbs[i].visible = false;
          }

          const beamPulse = Math.sin(t * Math.PI);
          pillarMat.opacity = 0.82 * beamPulse;
          pillar.scale.set(0.9 + t * 0.9, 1, 0.9 + t * 0.9);
          pillar.rotation.y = progress * Math.PI * 6;

          innerBeamMat.opacity = 0.95 * beamPulse;
          innerBeam.scale.set(0.8 + t * 0.6, 1, 0.8 + t * 0.6);

          coreMat.opacity = Math.max(0, 1 - t * 0.7);
          core.scale.setScalar(1.5 + t * 1.6);

          // Sequential multi-element bursts across the 5x5 area
          if (!burstFireDone) {
            burstFireDone = true;
            this.deps.spawnFireExplosion(center.x, 0.45, center.z, true);
          }
          if (t >= 0.22 && !burstIceDone) {
            burstIceDone = true;
            this.deps.spawnIceShatter(center.x, 0.45, center.z, true);
          }
          if (t >= 0.44 && !burstElecDone) {
            burstElecDone = true;
            this.deps.spawnElectricSparks(center.x, 0.55, center.z, 0xfacc15);
          }
          if (t >= 0.66 && !burstStarsDone) {
            burstStarsDone = true;
            this.deps.spawnGoldenStars(center.x, 0.4, center.z, 28);
          }

          // Continuous multi-element particle storm inside the dome
          for (let k = 0; k < 3; k++) {
            const randColor = elemColors[Math.floor(Math.random() * 4)];
            const rx = center.x + (Math.random() - 0.5) * domeRad * 1.7;
            const rz = center.z + (Math.random() - 0.5) * domeRad * 1.7;
            this.deps.spawnParticleDot(rx, 0.2 + Math.random() * 2.0, rz, randColor, 0.07, 0.036);
          }
        } else {
          // Phase 3: 4 Elemental Shockwaves expand outward & dome dissolves
          const t = (progress - 0.72) / 0.28;
          pillarMat.opacity = Math.max(0, 0.35 * (1 - t));
          innerBeamMat.opacity = Math.max(0, 0.4 * (1 - t));
          coreMat.opacity = Math.max(0, 0.3 * (1 - t));
          domeMat.opacity = Math.max(0, 0.65 * (1 - t));
          outerRingMat.opacity = Math.max(0, 0.9 * (1 - t));
          innerRingMat.opacity = Math.max(0, 0.8 * (1 - t));

          for (const sw of shockwaves) {
            const localT = Math.max(0, Math.min(1, (t - sw.delay) / (1 - sw.delay)));
            if (localT > 0) {
              sw.mesh.scale.setScalar(0.5 + localT * (domeRad * 1.9));
              sw.mat.opacity = Math.sin(localT * Math.PI) * 0.92;
            }
          }
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 16C. GLITCH OVERCLOCK (Ultimate do Shinobi da Ruptura: Overclock 0 FPS)
  // ==========================================
  private runGlitchOverclock(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 1800;
    const cyan = sequence.primaryColor ?? 0x06b6d4;
    const magenta = sequence.secondaryColor ?? 0xec4899;
    const zoneRad = Math.max(2.2, aoeRadius + 1.4);

    const group = new THREE.Group();
    group.position.set(casterPos.x, 0, casterPos.z);
    this.deps.particlesGroup.add(group);

    // 1. Nested Wireframe Cyber-Matrix Cubes (quantized 0-FPS frame-snap rotation)
    const outerCubeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(zoneRad * 1.4, zoneRad * 1.4, zoneRad * 1.4));
    const outerCubeMat = new THREE.LineBasicMaterial({ color: cyan, transparent: true, opacity: 0.9 });
    const outerCube = new THREE.LineSegments(outerCubeGeo, outerCubeMat);
    outerCube.position.y = zoneRad * 0.72;
    group.add(outerCube);

    const innerCubeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.35, 2.2, 1.35));
    const innerCubeMat = new THREE.LineBasicMaterial({ color: magenta, transparent: true, opacity: 0.95 });
    const innerCube = new THREE.LineSegments(innerCubeGeo, innerCubeMat);
    innerCube.position.y = 1.1;
    group.add(innerCube);

    // 2. Square Digital Lock-on Reticles on ground (4-sided cyber brackets, NOT circles)
    const bracketOuterGeo = new THREE.RingGeometry(zoneRad * 0.85, zoneRad * 0.98, 4);
    bracketOuterGeo.rotateX(-Math.PI / 2);
    const bracketOuterMat = new THREE.MeshBasicMaterial({
      color: cyan,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const bracketOuter = new THREE.Mesh(bracketOuterGeo, bracketOuterMat);
    bracketOuter.position.y = 0.05;
    group.add(bracketOuter);

    const bracketInnerGeo = new THREE.RingGeometry(zoneRad * 0.45, zoneRad * 0.54, 4);
    bracketInnerGeo.rotateX(-Math.PI / 2);
    const bracketInnerMat = new THREE.MeshBasicMaterial({
      color: magenta,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const bracketInner = new THREE.Mesh(bracketInnerGeo, bracketInnerMat);
    bracketInner.position.y = 0.07;
    bracketInner.rotation.z = Math.PI / 4;
    group.add(bracketInner);

    // 3. RGB Chromatic Split Prism Pillars (Cyan, Magenta, White)
    const splitColors = [cyan, magenta, 0xffffff];
    const splitPillars: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; dirX: number; dirZ: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const pGeo = new THREE.BoxGeometry(0.42, 4.6, 0.42);
      const pMat = new THREE.MeshBasicMaterial({
        color: splitColors[i],
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const pMesh = new THREE.Mesh(pGeo, pMat);
      pMesh.position.y = 2.3;
      group.add(pMesh);
      const angle = (i * Math.PI * 2) / 3;
      splitPillars.push({ mesh: pMesh, mat: pMat, dirX: Math.cos(angle), dirZ: Math.sin(angle) });
    }

    // 4. Horizontal Glitch Scanline Frame Bars
    const scanBars: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseY: number; phase: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const barGeo = new THREE.BoxGeometry(zoneRad * 1.6, 0.055, 0.08);
      const barMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? cyan : magenta,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const bar = new THREE.Mesh(barGeo, barMat);
      const baseY = 0.25 + i * 0.36;
      bar.position.y = baseY;
      group.add(bar);
      scanBars.push({ mesh: bar, mat: barMat, baseY, phase: i * 1.3 });
    }

    // 5. 24 Glitch Voxel Cubes (shatter pixels)
    const voxels: {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      angle: number;
      radius: number;
      height: number;
      speed: number;
    }[] = [];
    const voxelColors = [cyan, magenta, 0xffffff, 0x38bdf8];
    for (let i = 0; i < 24; i++) {
      const size = 0.08 + (i % 3) * 0.045;
      const vGeo = new THREE.BoxGeometry(size, size, size);
      const vMat = new THREE.MeshBasicMaterial({
        color: voxelColors[i % voxelColors.length],
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const vMesh = new THREE.Mesh(vGeo, vMat);
      const angle = (i / 24) * Math.PI * 2;
      const radius = 0.65 + (i % 4) * 0.42;
      const height = 0.25 + ((i * 0.37) % 1.8);
      group.add(vMesh);
      voxels.push({ mesh: vMesh, mat: vMat, angle, radius, height, speed: 1.8 + (i % 4) * 0.55 });
    }

    // 6. 3 Expanding Square Cyber Shockwaves
    const squareWaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; delay: number }[] = [];
    const waveColors = [cyan, magenta, 0xffffff];
    for (let i = 0; i < 3; i++) {
      const swGeo = new THREE.RingGeometry(0.6, 0.78, 4);
      swGeo.rotateX(-Math.PI / 2);
      const swMat = new THREE.MeshBasicMaterial({
        color: waveColors[i],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sw = new THREE.Mesh(swGeo, swMat);
      sw.position.y = 0.08 + i * 0.03;
      sw.rotation.y = (i * Math.PI) / 6;
      group.add(sw);
      squareWaves.push({ mesh: sw, mat: swMat, delay: i * 0.14 });
    }

    let sparkBurst1 = false;
    let sparkBurst2 = false;

    this.deps.addTask({
      id: `vfx_glitch_overclock_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        // Stepped/quantized 0-FPS frame timing for authentic stuttered frame-break look
        const quantized = Math.floor(progress * 18) / 18;

        if (progress < 0.36) {
          // Phase 1: Matrix cage locks down & square reticles snap inward
          const t = progress / 0.36;
          const snapT = Math.floor(t * 7) / 7;
          outerCube.scale.setScalar(1.45 - snapT * 0.45);
          outerCube.rotation.set(snapT * 0.6, snapT * Math.PI * 0.75, 0);
          outerCubeMat.opacity = Math.min(0.95, t * 1.4);

          innerCube.scale.setScalar(0.35 + snapT * 0.65);
          innerCube.rotation.y = -snapT * Math.PI * 1.5;

          bracketOuter.scale.setScalar(0.3 + t * 0.7);
          bracketInner.scale.setScalar(1.3 - t * 0.3);
          bracketOuter.rotation.z = quantized * Math.PI;
          bracketInner.rotation.z = -quantized * Math.PI * 1.5;

          for (const bar of scanBars) {
            bar.mat.opacity = 0.65 * Math.sin(t * Math.PI);
            bar.mesh.position.x = Math.sin(quantized * 24 + bar.phase) * 0.35;
          }

          for (const vx of voxels) {
            const a = vx.angle + quantized * Math.PI * 2;
            const r = vx.radius * (1.2 - t * 0.35);
            vx.mesh.position.set(Math.cos(a) * r, vx.height, Math.sin(a) * r);
            vx.mesh.rotation.set(quantized * 6, quantized * 4, 0);
          }

          if (!sparkBurst1) {
            sparkBurst1 = true;
            this.deps.spawnElectricSparks(casterPos.x, 0.55, casterPos.z, cyan);
          }
        } else if (progress < 0.72) {
          // Phase 2: Chromatic RGB split & Overclock core compression
          const t = (progress - 0.36) / 0.36;
          const glitchStep = Math.floor(t * 10);
          const splitDist = Math.sin(t * Math.PI) * 0.62;

          outerCube.rotation.set(quantized * 1.4, quantized * Math.PI * 2, quantized * 0.5);
          innerCube.rotation.set(0, -quantized * Math.PI * 3, 0);
          innerCube.scale.setScalar(1 + Math.sin(t * Math.PI * 4) * 0.14);

          splitPillars.forEach((sp, idx) => {
            const jitter = glitchStep % 2 === 0 ? 1 : -0.75;
            sp.mesh.position.set(sp.dirX * splitDist * jitter, 2.3, sp.dirZ * splitDist * jitter);
            sp.mesh.scale.set(1 - t * 0.45, 1 + t * 0.35, 1 - t * 0.45);
            sp.mat.opacity = 0.72 * Math.sin(t * Math.PI) * (idx === 2 ? 0.9 : 0.75);
          });

          for (const bar of scanBars) {
            bar.mat.opacity = 0.85;
            bar.mesh.position.x = (glitchStep % 2 === 0 ? 1 : -1) * 0.42 * Math.sin(bar.phase + glitchStep);
            bar.mesh.position.y = bar.baseY + (glitchStep % 3 === 0 ? 0.12 : -0.08);
          }

          for (const vx of voxels) {
            const a = vx.angle + quantized * Math.PI * 4;
            const r = vx.radius * (0.85 - t * 0.45);
            vx.mesh.position.set(Math.cos(a) * r, vx.height * (0.8 + t * 0.4), Math.sin(a) * r);
            vx.mesh.scale.setScalar(1.25);
          }

          if (t >= 0.4 && !sparkBurst2) {
            sparkBurst2 = true;
            this.deps.spawnElectricSparks(casterPos.x, 0.75, casterPos.z, magenta);
          }

          for (let k = 0; k < 2; k++) {
            const rx = casterPos.x + (Math.random() - 0.5) * zoneRad * 1.4;
            const rz = casterPos.z + (Math.random() - 0.5) * zoneRad * 1.4;
            this.deps.spawnParticleDot(rx, 0.2 + Math.random() * 1.9, rz, k === 0 ? cyan : magenta, 0.065, 0.036);
          }
        } else {
          // Phase 3: 0 FPS Shatter Burst — Square shockwaves & pixel explosion
          const t = (progress - 0.72) / 0.28;
          outerCubeMat.opacity = Math.max(0, 0.9 * (1 - t));
          innerCubeMat.opacity = Math.max(0, 0.95 * (1 - t));
          bracketOuterMat.opacity = Math.max(0, 0.9 * (1 - t));
          bracketInnerMat.opacity = Math.max(0, 0.85 * (1 - t));
          outerCube.scale.setScalar(1 + t * 0.85);
          innerCube.scale.setScalar(1 + t * 1.4);

          for (const sp of splitPillars) {
            sp.mat.opacity = Math.max(0, 0.45 * (1 - t));
          }
          for (const bar of scanBars) {
            bar.mat.opacity = Math.max(0, 0.7 * (1 - t));
          }

          for (const vx of voxels) {
            const blastR = vx.radius * 0.4 + t * vx.speed * 1.45;
            vx.mesh.position.set(
              Math.cos(vx.angle) * blastR,
              vx.height + t * 1.2,
              Math.sin(vx.angle) * blastR
            );
            vx.mat.opacity = Math.max(0, 0.95 * (1 - t));
          }

          for (const sw of squareWaves) {
            const localT = Math.max(0, Math.min(1, (t - sw.delay) / (1 - sw.delay)));
            if (localT > 0) {
              sw.mesh.scale.setScalar(0.6 + localT * (zoneRad * 2.1));
              sw.mat.opacity = Math.sin(localT * Math.PI) * 0.95;
            }
          }
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 17. DIMENSIONAL WAVE (Horizonte Vazio 3x2 / Fissura da Katana / Line Waves)
  // ==========================================
  private runDimensionalWave(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dir: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 560;
    const primary = sequence.primaryColor ?? 0x9d4edd;
    const secondary = sequence.secondaryColor ?? 0xef4444;

    const waveWidth = sequence.aoeShape === 'rect_3x2' ? 1.45 : Math.max(0.85, aoeRadius * 0.65);
    const wave = createSlashWaveMesh(waveWidth, 0.35, Math.PI * 0.95, primary, secondary);
    wave.position.copy(casterPos);
    const angleY = Math.atan2(dir.x, dir.z);
    wave.rotation.y = angleY;
    this.deps.particlesGroup.add(wave);

    const endPos = targetPos.clone().addScaledVector(dir, Math.max(0.8, aoeRadius * 0.6));

    this.deps.addTask({
      id: `vfx_dim_wave_${this.idCounter++}`,
      type: 'projectile',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        wave.position.lerpVectors(casterPos, endPos, progress);
        wave.position.y = 0.4;
        wave.scale.set(1 + progress * 0.35, 1, 1 + progress * 0.2);

        // Leave glowing shadow/bleed trail particles
        this.deps.spawnParticleDot(
          wave.position.x + (Math.random() - 0.5) * waveWidth,
          0.25 + Math.random() * 0.3,
          wave.position.z + (Math.random() - 0.5) * waveWidth,
          Math.random() > 0.4 ? primary : secondary,
          0.05,
          0.035
        );
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(wave);
        disposeHierarchy(wave);
        this.deps.spawnSlashParticles(targetPos.x, 0.45, targetPos.z, secondary);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 18. CHAIN HOOK / ROOTS / TENTACLES / SHACKLES
  // ==========================================
  private runChainHook(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 600;
    const primary = sequence.primaryColor ?? 0x10b981;
    const secondary = sequence.secondaryColor ?? 0x047857;

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    // 2 Spiraling/Curved Tendrils from caster to target + constriction rings at target
    const curve1 = new THREE.QuadraticBezierCurve3(
      casterPos,
      new THREE.Vector3(
        (casterPos.x + targetPos.x) / 2 + 0.4,
        1.1,
        (casterPos.z + targetPos.z) / 2 - 0.4
      ),
      targetPos
    );
    const curve2 = new THREE.QuadraticBezierCurve3(
      casterPos,
      new THREE.Vector3(
        (casterPos.x + targetPos.x) / 2 - 0.4,
        0.9,
        (casterPos.z + targetPos.z) / 2 + 0.4
      ),
      targetPos
    );

    const tube1Geo = new THREE.TubeGeometry(curve1, 16, 0.045, 6, false);
    const tube2Geo = new THREE.TubeGeometry(curve2, 16, 0.045, 6, false);
    const mat1 = new THREE.MeshBasicMaterial({ color: primary, transparent: true, opacity: 0.9 });
    const mat2 = new THREE.MeshBasicMaterial({ color: secondary, transparent: true, opacity: 0.85 });
    const mesh1 = new THREE.Mesh(tube1Geo, mat1);
    const mesh2 = new THREE.Mesh(tube2Geo, mat2);
    group.add(mesh1, mesh2);

    // Constriction rings around target
    const bindRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const rGeo = new THREE.TorusGeometry(0.38, 0.035, 8, 18);
      rGeo.rotateX(Math.PI / 2);
      const rMesh = new THREE.Mesh(rGeo, mat1);
      rMesh.position.set(targetPos.x, 0.2 + i * 0.22, targetPos.z);
      group.add(rMesh);
      bindRings.push(rMesh);
    }

    this.deps.addTask({
      id: `vfx_chain_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const squeeze = 1 - Math.sin(progress * Math.PI) * 0.35;
        bindRings.forEach((r, idx) => {
          r.scale.setScalar(squeeze);
          r.rotation.y += (idx % 2 === 0 ? 0.15 : -0.15);
        });
        mat1.opacity = Math.sin(progress * Math.PI) * 0.95;
        mat2.opacity = Math.sin(progress * Math.PI) * 0.85;
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 19. SONIC SYMPHONY (Bard / War Cry / Roar / Howl)
  // ==========================================
  private runSonicSymphony(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 620;
    const primary = sequence.primaryColor ?? 0xec4899;
    const secondary = sequence.secondaryColor ?? 0xfacc15;

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const waves: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const wGeo = new THREE.RingGeometry(0.25, 0.38, 24);
      wGeo.rotateX(-Math.PI / 2);
      const wMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? primary : secondary,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const wMesh = new THREE.Mesh(wGeo, wMat);
      wMesh.position.set(targetPos.x, 0.35, targetPos.z);
      group.add(wMesh);
      waves.push(wMesh);
    }

    const maxScale = Math.max(2.2, (aoeRadius + 1) * 1.8);

    this.deps.addTask({
      id: `vfx_sonic_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        waves.forEach((w, idx) => {
          const localP = Math.max(0, Math.min(1, (progress - idx * 0.15) / 0.7));
          w.scale.setScalar(1 + localP * maxScale);
          (w.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - localP));
        });

        if (Math.random() < 0.7) {
          const t = Math.random();
          this.deps.spawnParticleDot(
            THREE.MathUtils.lerp(casterPos.x, targetPos.x, t) + (Math.random() - 0.5) * 0.5,
            0.45 + Math.random() * 0.5,
            THREE.MathUtils.lerp(casterPos.z, targetPos.z, t) + (Math.random() - 0.5) * 0.5,
            Math.random() > 0.5 ? primary : secondary,
            0.05,
            0.03
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 20. SHIELD BASTION / IAIJUTSU STANCE (Ameaça do Vazio / Shields / Guard)
  // ==========================================
  private runShieldBastion(
    sequence: VFXSequence,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 620;
    const primary = sequence.primaryColor ?? 0x38bdf8;
    const secondary = sequence.secondaryColor ?? 0xfef08a;

    const rad = Math.max(0.68, aoeRadius * 0.55 + 0.65);
    const shield = createShieldDomeMesh(rad, primary, secondary);
    shield.position.set(targetPos.x, 0, targetPos.z);
    this.deps.particlesGroup.add(shield);

    this.deps.addTask({
      id: `vfx_shield_${this.idCounter++}`,
      type: 'heal',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const { wire, base } = shield.userData;
        if (wire) {
          wire.rotation.y += 0.08;
          wire.rotation.x += 0.04;
        }
        if (base) {
          base.rotation.z -= 0.1;
        }
        const scale = progress < 0.25 ? progress / 0.25 : 1 + Math.sin(progress * Math.PI) * 0.08;
        shield.scale.setScalar(scale);

        if (progress > 0.7) {
          const fade = 1 - (progress - 0.7) / 0.3;
          shield.traverse((c) => {
            if (c instanceof THREE.Mesh && c.material instanceof THREE.MeshBasicMaterial) {
              c.material.opacity = Math.max(0, c.material.opacity * fade);
            }
          });
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(shield);
        disposeHierarchy(shield);
        onCompleteCallback();
      },
    });
  }

  // ==========================================
  // 21. GENERIC MAGIC STAR-BOLT & ARCANE BURST (No plain orb!)
  // ==========================================
  private runGenericMagic(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    _aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 540;
    const primary = sequence.primaryColor ?? sequence.cast?.color ?? 0xb58aff;
    const secondary = sequence.secondaryColor ?? 0xfef08a;

    const root = new THREE.Group();
    this.deps.particlesGroup.add(root);

    const bolt = new THREE.Group();
    // Elongated Arcane Crystal Spearhead (+Z forward)
    const crystalGeo = new THREE.OctahedronGeometry(0.16, 0);
    crystalGeo.scale(0.75, 0.75, 2.2);
    const crystal = new THREE.Mesh(
      crystalGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const auraShell = new THREE.Mesh(
      crystalGeo.clone(),
      new THREE.MeshBasicMaterial({
        color: primary,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    auraShell.scale.setScalar(1.38);

    // Swept luminous comet tail cone (-Z)
    const tailGeo = new THREE.ConeGeometry(0.18, 0.95, 8, 1, true);
    tailGeo.rotateX(-Math.PI / 2);
    tailGeo.translate(0, 0, -0.5);
    const tail = new THREE.Mesh(
      tailGeo,
      new THREE.MeshBasicMaterial({
        color: primary,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.025, 6, 18),
      new THREE.MeshBasicMaterial({
        color: secondary,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    bolt.add(crystal, auraShell, tail, ring1);
    bolt.position.copy(casterPos);
    root.add(bolt);

    // Impact star-sigil flash
    const impactSigil = createFloorSigilMesh(0.82, primary, secondary);
    impactSigil.position.set(targetPos.x, 0.05, targetPos.z);
    impactSigil.visible = false;
    root.add(impactSigil);

    const prev = casterPos.clone();
    let burstDone = false;

    this.deps.addTask({
      id: `vfx_magic_orb_${this.idCounter++}`,
      type: 'projectile',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        if (progress < 0.72) {
          const t = progress / 0.72;
          prev.copy(bolt.position);
          bolt.position.lerpVectors(casterPos, targetPos, t);
          bolt.position.y += Math.sin(t * Math.PI) * 0.55;
          const vel = new THREE.Vector3().subVectors(bolt.position, prev);
          if (vel.lengthSq() > 0.0001) {
            vel.normalize();
            bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vel);
          }
          ring1.rotation.z += 0.35;
          this.deps.spawnParticleDot(
            bolt.position.x,
            bolt.position.y,
            bolt.position.z,
            Math.random() > 0.4 ? primary : secondary,
            0.05,
            0.032
          );
        } else {
          bolt.visible = false;
          impactSigil.visible = true;
          const bt = (progress - 0.72) / 0.28;
          if (!burstDone) {
            burstDone = true;
            this.deps.spawnGoldenStars(targetPos.x, 0.5, targetPos.z, 10);
            this.deps.spawnElectricSparks(targetPos.x, 0.45, targetPos.z, primary);
          }
          impactSigil.scale.setScalar(0.5 + bt * 1.15);
          impactSigil.rotation.y += 0.14;
          (impactSigil.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.92 * (1 - bt));
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(root);
        disposeHierarchy(root);
        onCompleteCallback();
      },
    });
  }

  // ==========================================================================
  // UNIQUE CLASS VISUAL SIGNATURES (15 Dedicated 3D VFX)
  // ==========================================================================

  // 22. TAROT CASCADE (Cartomante)
  private runTarotCascade(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 680;
    const primary = sequence.primaryColor ?? 0x8b5cf6;
    const secondary = sequence.secondaryColor ?? 0xfacc15;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isSupport = style === 'heal' || style === 'buff';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const sigilRad = Math.max(0.9, aoeRadius * 0.65 + 0.85);
    const sigil = createFloorSigilMesh(sigilRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.05, targetPos.z);
    sigil.scale.setScalar(0.01);
    group.add(sigil);

    const cardCount = isUltimate ? 8 : 5;
    const cards: { mesh: THREE.Group; angle: number; delay: number; sideOffset: number }[] = [];
    for (let i = 0; i < cardCount; i++) {
      const card = createTarotCardMesh(
        isUltimate ? 0.28 : 0.24,
        isUltimate ? 0.42 : 0.36,
        i % 2 === 0 ? primary : secondary,
        secondary
      );
      const angle = (i / cardCount) * Math.PI * 2;
      card.position.set(
        casterPos.x + Math.cos(angle) * 0.65,
        0.95,
        casterPos.z + Math.sin(angle) * 0.65
      );
      group.add(card);
      cards.push({
        mesh: card,
        angle,
        delay: i * (0.28 / cardCount),
        sideOffset: (i % 2 === 0 ? 1 : -1) * (0.35 + (i % 3) * 0.18),
      });
    }

    // Ultimate giant falling Tarot Monolith card
    let monolith: THREE.Group | null = null;
    if (isUltimate) {
      monolith = createTarotCardMesh(0.95, 1.48, primary, secondary);
      monolith.position.set(targetPos.x, 4.8, targetPos.z);
      monolith.visible = false;
      group.add(monolith);
    }

    let impactBurstDone = false;

    this.deps.addTask({
      id: `vfx_tarot_${this.idCounter++}`,
      type: isSupport ? 'heal' : 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const sigilScale = progress < 0.25 ? progress / 0.25 : 1 + Math.sin(progress * Math.PI) * 0.12;
        sigil.scale.setScalar(Math.max(0.01, sigilScale));
        sigil.rotation.y += 0.06;
        (sigil.material as THREE.MeshBasicMaterial).opacity = progress > 0.78 ? (1 - progress) / 0.22 : 0.92;

        if (isSupport) {
          // Cards rise and orbit radiantly around targetPos
          cards.forEach((c, idx) => {
            const a = c.angle + progress * Math.PI * 3.2;
            const r = 0.75 + Math.sin(progress * Math.PI) * 0.35;
            const y = 0.45 + progress * 1.15 + Math.sin(progress * Math.PI * 3 + idx) * 0.14;
            c.mesh.position.set(targetPos.x + Math.cos(a) * r, y, targetPos.z + Math.sin(a) * r);
            c.mesh.rotation.y = -a + Math.PI / 2;
            c.mesh.rotation.z = Math.sin(progress * Math.PI * 2 + idx) * 0.2;
            const fadeScale = progress > 0.8 ? Math.max(0.01, (1 - progress) / 0.2) : 1;
            c.mesh.scale.setScalar(fadeScale);
          });
          if (Math.random() < 0.55) {
            this.deps.spawnGoldenStars(targetPos.x, 0.55, targetPos.z, 2);
          }
        } else {
          // Phase 1: Fan/orbit above caster; Phase 2: Sequential curving cascade into targetPos
          const sideVec = new THREE.Vector3(-(targetPos.z - casterPos.z), 0, targetPos.x - casterPos.x);
          if (sideVec.lengthSq() > 0.001) sideVec.normalize();
          else sideVec.set(1, 0, 0);

          cards.forEach((c) => {
            const localP = Math.max(0, Math.min(1, (progress - c.delay) / 0.58));
            if (localP < 0.25) {
              const t = localP / 0.25;
              const a = c.angle + t * 1.4;
              c.mesh.position.set(
                casterPos.x + Math.cos(a) * 0.72,
                0.85 + t * 0.35,
                casterPos.z + Math.sin(a) * 0.72
              );
              c.mesh.rotation.y += 0.25;
            } else {
              const t = (localP - 0.25) / 0.75;
              c.mesh.position.lerpVectors(casterPos, targetPos, t);
              c.mesh.position.addScaledVector(sideVec, Math.sin(t * Math.PI) * c.sideOffset);
              c.mesh.position.y = 1.05 * (1 - t) + 0.35 * t + Math.sin(t * Math.PI) * 0.55;
              c.mesh.rotation.y += 0.45;
              c.mesh.rotation.x += 0.3;
              if (localP >= 0.96) c.mesh.visible = false;
            }
          });

          if (monolith && progress > 0.42) {
            monolith.visible = true;
            const mt = Math.min(1, (progress - 0.42) / 0.32);
            const ease = mt * mt * mt;
            monolith.position.set(targetPos.x, 4.6 - ease * 3.85, targetPos.z);
            monolith.rotation.y = (1 - ease) * Math.PI * 2;
            if (mt >= 1 && !impactBurstDone) {
              impactBurstDone = true;
              this.deps.spawnGoldenStars(targetPos.x, 0.5, targetPos.z, 18);
              this.deps.spawnElectricSparks(targetPos.x, 0.4, targetPos.z, primary);
            }
          }

          if (Math.random() < 0.6) {
            this.deps.spawnParticleDot(
              targetPos.x + (Math.random() - 0.5) * sigilRad,
              0.35 + Math.random() * 0.7,
              targetPos.z + (Math.random() - 0.5) * sigilRad,
              Math.random() > 0.45 ? secondary : primary,
              0.055,
              0.032
            );
          }
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 23. REAPER SCYTHE (Ceifador)
  private runReaperScythe(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dir: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 620;
    const primary = sequence.primaryColor ?? 0xdc2626;
    const secondary = sequence.secondaryColor ?? 0x34d399;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isBuff = style === 'buff' || style === 'heal';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const anchor = isBuff ? casterPos : targetPos;
    const scytheScale = isUltimate ? Math.max(1.45, 1.15 + aoeRadius * 0.25) : 1.08 + aoeRadius * 0.14;
    const baseYaw = Math.atan2(dir.x, dir.z);

    const scythe1 = createSpectralScytheMesh(primary, secondary, scytheScale);
    scythe1.position.set(anchor.x, 0.52, anchor.z);
    group.add(scythe1);

    let scythe2: THREE.Group | null = null;
    if (isUltimate || isBuff) {
      scythe2 = createSpectralScytheMesh(secondary, primary, scytheScale * 0.88);
      scythe2.position.set(anchor.x, 0.64, anchor.z);
      group.add(scythe2);
    }

    const sigil = createFloorSigilMesh(Math.max(0.85, aoeRadius * 0.65 + 0.75), primary, secondary);
    sigil.position.set(anchor.x, 0.04, anchor.z);
    group.add(sigil);

    let skull: THREE.Group | null = null;
    if (isUltimate) {
      skull = createSpectralSkullMesh(secondary, primary);
      skull.position.set(anchor.x, 0.4, anchor.z);
      skull.scale.setScalar(1.35);
      group.add(skull);
    }

    // Soul harvest wisps returning from target to caster
    const wispCount = isUltimate ? 10 : 6;
    const wisps: { mesh: THREE.Mesh; offsetAngle: number }[] = [];
    for (let i = 0; i < wispCount; i++) {
      const w = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? secondary : primary,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      w.position.copy(anchor);
      group.add(w);
      wisps.push({ mesh: w, offsetAngle: (i / wispCount) * Math.PI * 2 });
    }

    let slashParticlesSpawned = false;

    this.deps.addTask({
      id: `vfx_reaper_${this.idCounter++}`,
      type: isBuff ? 'heal' : 'attack',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        sigil.rotation.y -= 0.07;
        (sigil.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * 0.88;

        if (isBuff) {
          scythe1.rotation.y = progress * Math.PI * 3.5;
          if (scythe2) scythe2.rotation.y = progress * Math.PI * 3.5 + Math.PI;
          const sc = Math.sin(progress * Math.PI) * 1.05;
          scythe1.scale.setScalar(Math.max(0.05, sc));
          if (scythe2) scythe2.scale.setScalar(Math.max(0.05, sc));
        } else {
          // Dramatic reaping sweep arc
          const sweepSpan = isUltimate ? Math.PI * 2.4 : Math.PI * 1.45;
          const ease = 1 - Math.pow(1 - Math.min(1, progress / 0.72), 3);
          scythe1.rotation.y = baseYaw - sweepSpan * 0.5 + ease * sweepSpan;
          scythe1.rotation.z = Math.sin(progress * Math.PI) * 0.16;
          const fade = progress > 0.72 ? Math.max(0.01, (1 - progress) / 0.28) : 1;
          scythe1.scale.setScalar(fade);

          if (scythe2) {
            scythe2.rotation.y = baseYaw + sweepSpan * 0.5 - ease * sweepSpan;
            scythe2.scale.setScalar(fade);
          }

          if (progress > 0.35 && !slashParticlesSpawned) {
            slashParticlesSpawned = true;
            this.deps.spawnSlashParticles(anchor.x, 0.55, anchor.z, primary);
            this.deps.spawnSlashParticles(anchor.x, 0.65, anchor.z, secondary);
          }
        }

        if (skull) {
          skull.position.y = 0.45 + progress * 1.45;
          skull.rotation.y = progress * Math.PI * 2.2;
          skull.scale.setScalar(1.25 * Math.sin(progress * Math.PI));
        }

        // Soul wisps siphon back to caster (or orbit caster on self-buff)
        wisps.forEach((w, idx) => {
          if (isBuff || casterPos.distanceTo(targetPos) < 0.2) {
            const a = w.offsetAngle + progress * Math.PI * 4;
            const r = 0.5 + Math.sin(progress * Math.PI) * 0.45;
            w.mesh.position.set(
              casterPos.x + Math.cos(a) * r,
              0.3 + progress * 1.2 + Math.sin(a * 2) * 0.15,
              casterPos.z + Math.sin(a) * r
            );
          } else {
            const wt = Math.max(0, Math.min(1, (progress - 0.15) / 0.8));
            w.mesh.position.lerpVectors(targetPos, casterPos, wt);
            const a = w.offsetAngle + wt * Math.PI * 3;
            const spread = Math.sin(wt * Math.PI) * 0.55;
            w.mesh.position.x += Math.cos(a) * spread;
            w.mesh.position.y += 0.3 + Math.sin(wt * Math.PI) * 0.65 + (idx % 2) * 0.15;
            w.mesh.position.z += Math.sin(a) * spread;
          }
          w.mesh.rotation.y += 0.25;
        });

        if (Math.random() < 0.6) {
          this.deps.spawnParticleDot(
            anchor.x + (Math.random() - 0.5) * 1.2,
            0.35 + Math.random() * 0.6,
            anchor.z + (Math.random() - 0.5) * 1.2,
            Math.random() > 0.5 ? primary : secondary,
            0.055,
            0.035
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 24. CHRONO CLOCKWORK (Dançarina do Tempo)
  private runChronoClockwork(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 760;
    const primary = sequence.primaryColor ?? 0xfbbf24;
    const secondary = sequence.secondaryColor ?? 0xdc2626;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isRewind = style === 'buff' || style === 'heal';

    const center = isRewind && casterPos.distanceTo(targetPos) < 0.2 ? casterPos : targetPos;
    const dialRadius = isUltimate ? Math.max(2.1, aoeRadius * 0.9 + 1.35) : Math.max(1.15, aoeRadius * 0.65 + 0.95);

    const group = new THREE.Group();
    group.position.set(center.x, 0, center.z);
    this.deps.particlesGroup.add(group);

    const { group: dialGroup, hourHand, minuteHand, gears } = createClockworkDialMesh(
      dialRadius,
      primary,
      secondary
    );
    group.add(dialGroup);

    // Ultimate vertical orbiting gears & crimson-gold temporal dome
    const verticalGears: THREE.Group[] = [];
    let timeDome: THREE.Mesh | null = null;
    if (isUltimate) {
      for (let i = 0; i < 4; i++) {
        const vg = createBrassGearMesh(0.42 + (i % 2) * 0.16, 10, i % 2 === 0 ? primary : secondary);
        vg.rotation.x = Math.PI / 2;
        const a = (i / 4) * Math.PI * 2;
        vg.position.set(Math.cos(a) * (dialRadius * 0.78), 1.15 + (i % 2) * 0.35, Math.sin(a) * (dialRadius * 0.78));
        group.add(vg);
        verticalGears.push(vg);
      }

      const domeGeo = new THREE.SphereGeometry(dialRadius * 0.96, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const domeMat = new THREE.MeshBasicMaterial({
        color: secondary,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      timeDome = new THREE.Mesh(domeGeo, domeMat);
      group.add(timeDome);
    }

    // Expanding golden temporal pulse ring
    const pulseGeo = new THREE.RingGeometry(0.35, 0.48, 28);
    pulseGeo.rotateX(-Math.PI / 2);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    pulseRing.position.y = 0.09;
    group.add(pulseRing);

    let burstTriggered = false;

    this.deps.addTask({
      id: `vfx_chrono_${this.idCounter++}`,
      type: isRewind ? 'heal' : 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const popScale = progress < 0.2 ? progress / 0.2 : progress > 0.82 ? Math.max(0.01, (1 - progress) / 0.18) : 1;
        dialGroup.scale.setScalar(Math.max(0.01, popScale));

        const spinDir = isRewind ? 1 : -1;
        const speedMult = isUltimate ? 2.4 : 1.5;
        minuteHand.rotation.y = spinDir * progress * Math.PI * 6 * speedMult;
        hourHand.rotation.y = spinDir * progress * Math.PI * 1.8 * speedMult;

        gears.forEach((g, idx) => {
          g.rotation.y += (idx % 2 === 0 ? 0.14 : -0.18) * speedMult;
          g.position.y = 0.2 + idx * 0.08 + Math.sin(progress * Math.PI * 3 + idx) * 0.08;
        });

        verticalGears.forEach((vg, idx) => {
          const a = (idx / verticalGears.length) * Math.PI * 2 + progress * Math.PI * 1.4;
          vg.position.x = Math.cos(a) * dialRadius * 0.78;
          vg.position.z = Math.sin(a) * dialRadius * 0.78;
          vg.rotation.y = -a;
          vg.rotation.z += idx % 2 === 0 ? 0.12 : -0.14;
        });

        if (timeDome) {
          timeDome.scale.setScalar(Math.max(0.05, popScale));
          (timeDome.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * 0.26;
        }

        pulseRing.scale.setScalar(0.5 + progress * (dialRadius * 2.2));
        pulseMat.opacity = Math.sin(progress * Math.PI) * 0.85;

        if (progress > 0.5 && !burstTriggered) {
          burstTriggered = true;
          this.deps.spawnGoldenStars(center.x, 0.55, center.z, isUltimate ? 24 : 10);
          if (!isRewind) {
            this.deps.spawnSlashParticles(center.x, 0.5, center.z, secondary);
          }
        }

        if (Math.random() < 0.55) {
          const ra = Math.random() * Math.PI * 2;
          const rr = Math.random() * dialRadius * 0.85;
          this.deps.spawnParticleDot(
            center.x + Math.cos(ra) * rr,
            0.2 + Math.random() * (isUltimate ? 1.4 : 0.7),
            center.z + Math.sin(ra) * rr,
            Math.random() > 0.45 ? primary : secondary,
            0.055,
            0.032
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 25. ALCHEMICAL FLASK (Alquimista)
  private runAlchemicalFlask(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 640;
    const primary = sequence.primaryColor ?? 0x84cc16;
    const secondary = sequence.secondaryColor ?? 0xf59e0b;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isSelfBrew = casterPos.distanceTo(targetPos) < 0.25 || style === 'buff' || style === 'heal';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const puddleRad = Math.max(0.72, aoeRadius * 0.65 + 0.65);

    // Bubbling alchemical puddle disc
    const puddleGeo = new THREE.CircleGeometry(puddleRad, 26);
    puddleGeo.rotateX(-Math.PI / 2);
    const puddleMat = new THREE.MeshBasicMaterial({
      color: primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const puddle = new THREE.Mesh(puddleGeo, puddleMat);
    puddle.position.set(targetPos.x, 0.045, targetPos.z);
    group.add(puddle);

    let sigil: THREE.Mesh | null = null;
    if (isUltimate || isSelfBrew) {
      sigil = createFloorSigilMesh(puddleRad * 1.15, primary, secondary);
      sigil.position.set(targetPos.x, 0.055, targetPos.z);
      group.add(sigil);
    }

    // Rising fume bubbles
    const bubbleCount = isUltimate ? 16 : 10;
    const bubbles: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; angle: number; dist: number; speed: number }[] = [];
    for (let i = 0; i < bubbleCount; i++) {
      const bMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? primary : secondary,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.07 + (i % 3) * 0.035, 10, 8), bMat);
      group.add(bMesh);
      bubbles.push({
        mesh: bMesh,
        mat: bMat,
        angle: (i / bubbleCount) * Math.PI * 2,
        dist: 0.18 + ((i * 0.23) % (puddleRad * 0.85)),
        speed: 0.9 + (i % 3) * 0.35,
      });
    }

    // Flasks: orbiting flasks on self-brew, parabolic thrown flask on ranged throw
    const flaskCount = isSelfBrew ? (isUltimate ? 4 : 2) : 1;
    const flasks: THREE.Group[] = [];
    for (let i = 0; i < flaskCount; i++) {
      const fl = createAlchemyFlaskMesh(i % 2 === 0 ? primary : secondary, secondary);
      fl.position.copy(casterPos);
      fl.scale.setScalar(isUltimate ? 1.25 : 1.0);
      group.add(fl);
      flasks.push(fl);
    }

    let shattered = false;

    this.deps.addTask({
      id: `vfx_alch_${this.idCounter++}`,
      type: isSelfBrew ? 'heal' : 'projectile',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        if (sigil) {
          sigil.rotation.y += 0.06;
          (sigil.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * 0.85;
        }

        if (isSelfBrew) {
          // Orbiting reagent flasks swirl into caster and pop into glowing chemical fumes
          flasks.forEach((fl, idx) => {
            const baseA = (idx / flasks.length) * Math.PI * 2;
            const a = baseA + progress * Math.PI * 3.8;
            const r = Math.max(0.08, (1 - progress * 0.72) * 0.78);
            fl.position.set(
              casterPos.x + Math.cos(a) * r,
              0.55 + Math.sin(progress * Math.PI) * 0.85,
              casterPos.z + Math.sin(a) * r
            );
            fl.rotation.z = Math.sin(progress * Math.PI * 4 + idx) * 0.7;
            fl.rotation.y += 0.22;
            fl.visible = progress < 0.78;
          });

          if (progress > 0.45 && !shattered) {
            shattered = true;
            this.deps.spawnGoldenStars(casterPos.x, 0.5, casterPos.z, isUltimate ? 18 : 8);
          }

          puddle.scale.setScalar(0.35 + progress * 0.85);
          puddleMat.opacity = Math.sin(progress * Math.PI) * 0.55;

          bubbles.forEach((b) => {
            const bt = (progress * b.speed) % 1;
            b.mesh.position.set(
              casterPos.x + Math.cos(b.angle + progress * 2) * b.dist,
              0.12 + bt * (isUltimate ? 1.85 : 1.25),
              casterPos.z + Math.sin(b.angle + progress * 2) * b.dist
            );
            b.mat.opacity = Math.sin(bt * Math.PI) * 0.75 * (1 - progress * 0.4);
          });
        } else {
          // Parabolic thrown flask -> shatters at 55% into bubbling puddle & fumes
          const throwEnd = 0.55;
          const flask = flasks[0];
          if (progress < throwEnd) {
            const t = progress / throwEnd;
            flask.position.lerpVectors(casterPos, targetPos, t);
            flask.position.y = 0.65 + Math.sin(t * Math.PI) * 1.45;
            flask.rotation.x += 0.28;
            flask.rotation.z += 0.22;
            this.deps.spawnParticleDot(flask.position.x, flask.position.y, flask.position.z, primary, 0.045, 0.04);
          } else {
            flask.visible = false;
            const postT = (progress - throwEnd) / (1 - throwEnd);
            if (!shattered) {
              shattered = true;
              this.deps.spawnIceShatter(targetPos.x, 0.35, targetPos.z, isUltimate);
              this.deps.spawnElectricSparks(targetPos.x, 0.4, targetPos.z, primary);
            }
            puddle.scale.setScalar(0.3 + postT * 0.9);
            puddleMat.opacity = Math.sin(postT * Math.PI) * 0.7;
            bubbles.forEach((b) => {
              b.mesh.position.set(
                targetPos.x + Math.cos(b.angle) * b.dist * (0.6 + postT * 0.5),
                0.1 + postT * b.speed * 1.35,
                targetPos.z + Math.sin(b.angle) * b.dist * (0.6 + postT * 0.5)
              );
              b.mat.opacity = Math.sin(postT * Math.PI) * 0.85;
            });
          }
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 26. SUMMON PORTAL (Invocador)
  private runSummonPortal(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 720;
    const primary = sequence.primaryColor ?? 0x10b981;
    const secondary = sequence.secondaryColor ?? 0xfacc15;
    const style = sequence.signatureStyle ?? 'buff';
    const isUltimate = style === 'ultimate';
    const isAttack = style === 'attack' || style === 'debuff';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const gateRad = isUltimate ? Math.max(1.35, aoeRadius * 0.6 + 1.15) : Math.max(0.88, aoeRadius * 0.5 + 0.78);
    const sigil = createFloorSigilMesh(gateRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.05, targetPos.z);
    group.add(sigil);

    // Layered gilded vertical/tilted summoning rings
    const ringCount = isUltimate ? 3 : 2;
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < ringCount; i++) {
      const rGeo = new THREE.TorusGeometry(gateRad * (0.72 + i * 0.16), 0.038, 8, 28);
      const rMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? secondary : primary,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.position.set(targetPos.x, 0.55 + i * 0.25, targetPos.z);
      ring.rotation.x = Math.PI / 2 + (i - 0.5) * 0.4;
      group.add(ring);
      rings.push(ring);
    }

    // Ascending translucent spirit pillar
    const pillarHeight = isUltimate ? 4.4 : 2.8;
    const pillarGeo = new THREE.CylinderGeometry(gateRad * 0.42, gateRad * 0.62, pillarHeight, 16, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(targetPos.x, pillarHeight * 0.5, targetPos.z);
    group.add(pillar);

    // Spiraling spirit wisps ascending out of the summoning gate
    const wispCount = isUltimate ? 12 : 6;
    const wisps: { mesh: THREE.Mesh; angle: number }[] = [];
    for (let i = 0; i < wispCount; i++) {
      const w = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.095, 0),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? secondary : primary,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      group.add(w);
      wisps.push({ mesh: w, angle: (i / wispCount) * Math.PI * 2 });
    }

    // Optional spirit bolt from caster to target on attack skills
    let bolt: THREE.Mesh | null = null;
    if (isAttack && casterPos.distanceTo(targetPos) > 0.3) {
      bolt = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 10),
        new THREE.MeshBasicMaterial({
          color: primary,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      bolt.position.copy(casterPos);
      group.add(bolt);
    }

    let starsFired = false;

    this.deps.addTask({
      id: `vfx_summon_portal_${this.idCounter++}`,
      type: isAttack ? 'skill' : 'heal',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const openScale = progress < 0.25 ? progress / 0.25 : progress > 0.78 ? Math.max(0.01, (1 - progress) / 0.22) : 1;
        sigil.scale.setScalar(Math.max(0.01, openScale));
        sigil.rotation.y += 0.07;

        rings.forEach((r, idx) => {
          r.scale.setScalar(Math.max(0.01, openScale));
          r.rotation.z += (idx % 2 === 0 ? 0.1 : -0.12);
          r.rotation.y += (idx % 2 === 0 ? 0.08 : -0.06);
        });

        pillar.scale.set(Math.max(0.05, openScale), Math.min(1, progress * 2.2), Math.max(0.05, openScale));
        pillar.rotation.y -= 0.09;
        pillarMat.opacity = Math.sin(progress * Math.PI) * (isUltimate ? 0.48 : 0.34);

        wisps.forEach((w, idx) => {
          const a = w.angle + progress * Math.PI * 4.5;
          const r = gateRad * (0.55 - progress * 0.25);
          w.mesh.position.set(
            targetPos.x + Math.cos(a) * r,
            0.18 + progress * (isUltimate ? 2.8 : 1.9) + (idx % 2) * 0.18,
            targetPos.z + Math.sin(a) * r
          );
          w.mesh.rotation.y += 0.25;
        });

        if (bolt) {
          const bt = Math.min(1, progress / 0.45);
          bolt.position.lerpVectors(casterPos, targetPos, bt);
          bolt.position.y = 0.65 + Math.sin(bt * Math.PI) * 0.6;
          bolt.visible = progress < 0.48;
        }

        if (progress > 0.42 && !starsFired) {
          starsFired = true;
          this.deps.spawnGoldenStars(targetPos.x, 0.55, targetPos.z, isUltimate ? 22 : 12);
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 27. TOTEM RITUAL (Xamã)
  private runTotemRitual(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 720;
    const primary = sequence.primaryColor ?? 0x14b8a6;
    const secondary = sequence.secondaryColor ?? 0xfacc15;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isSupport = style === 'heal' || style === 'buff';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const sigilRad = Math.max(0.95, aoeRadius * 0.65 + 0.85);
    const sigil = createFloorSigilMesh(sigilRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.05, targetPos.z);
    group.add(sigil);

    // Floating tribal spirit mask(s)
    const masks: { mesh: THREE.Group; baseAngle: number }[] = [];
    const maskCount = isUltimate ? 3 : 1;
    for (let i = 0; i < maskCount; i++) {
      const mask = createTribalMaskMesh(primary, secondary);
      mask.scale.setScalar(isUltimate ? 1.25 : 1.05);
      const baseAngle = (i / maskCount) * Math.PI * 2;
      if (maskCount === 1) {
        mask.position.set(targetPos.x, 1.35, targetPos.z);
        mask.lookAt(casterPos.x, 1.35, casterPos.z);
      } else {
        mask.position.set(
          targetPos.x + Math.cos(baseAngle) * 1.15,
          1.45,
          targetPos.z + Math.sin(baseAngle) * 1.15
        );
        mask.lookAt(targetPos.x, 0.6, targetPos.z);
      }
      group.add(mask);
      masks.push({ mesh: mask, baseAngle });
    }

    // Orbiting totemic spirit wisps
    const wispCount = isUltimate ? 8 : 5;
    const wisps: { mesh: THREE.Mesh; angle: number }[] = [];
    for (let i = 0; i < wispCount; i++) {
      const w = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 8),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? primary : secondary,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      group.add(w);
      wisps.push({ mesh: w, angle: (i / wispCount) * Math.PI * 2 });
    }

    // Spirit energy beams down from mask to target
    const beams: THREE.Mesh[] = [];
    if (!isSupport) {
      for (const m of masks) {
        const bGeo = new THREE.CylinderGeometry(0.06, 0.16, 1.35, 8, 1, true);
        const bMat = new THREE.MeshBasicMaterial({
          color: secondary,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const beam = new THREE.Mesh(bGeo, bMat);
        beam.position.set(m.mesh.position.x, 0.72, m.mesh.position.z);
        group.add(beam);
        beams.push(beam);
      }
    }

    let sparkFired = false;

    this.deps.addTask({
      id: `vfx_totem_${this.idCounter++}`,
      type: isSupport ? 'heal' : 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const pop = progress < 0.22 ? progress / 0.22 : progress > 0.78 ? Math.max(0.01, (1 - progress) / 0.22) : 1;
        sigil.scale.setScalar(Math.max(0.01, pop));
        sigil.rotation.y += 0.06;

        masks.forEach((m, idx) => {
          m.mesh.scale.setScalar(Math.max(0.01, pop * (isUltimate ? 1.25 : 1.05)));
          if (masks.length === 1) {
            m.mesh.position.y = 1.25 + Math.sin(progress * Math.PI * 2) * 0.22;
            m.mesh.rotation.y += 0.04;
          } else {
            const a = m.baseAngle + progress * Math.PI * 1.4;
            m.mesh.position.set(
              targetPos.x + Math.cos(a) * 1.15,
              1.35 + Math.sin(progress * Math.PI * 2 + idx) * 0.2,
              targetPos.z + Math.sin(a) * 1.15
            );
            m.mesh.lookAt(targetPos.x, 0.5, targetPos.z);
          }
        });

        wisps.forEach((w, idx) => {
          const a = w.angle + progress * Math.PI * 4.2;
          const r = sigilRad * 0.65 * (isSupport ? 1 : 1 - progress * 0.35);
          w.mesh.position.set(
            targetPos.x + Math.cos(a) * r,
            0.35 + Math.sin(progress * Math.PI * 3 + idx) * 0.35 + progress * 0.6,
            targetPos.z + Math.sin(a) * r
          );
        });

        beams.forEach((b, idx) => {
          const maskRef = masks[idx];
          if (maskRef) {
            b.position.x = maskRef.mesh.position.x;
            b.position.z = maskRef.mesh.position.z;
          }
          b.scale.set(1 + Math.sin(progress * Math.PI * 8) * 0.25, pop, 1 + Math.sin(progress * Math.PI * 8) * 0.25);
          (b.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * 0.75;
        });

        if (progress > 0.45 && !sparkFired) {
          sparkFired = true;
          if (isSupport) {
            this.deps.spawnGoldenStars(targetPos.x, 0.6, targetPos.z, 14);
          } else {
            this.deps.spawnElectricSparks(targetPos.x, 0.5, targetPos.z, secondary);
            this.deps.spawnElectricSparks(targetPos.x, 0.55, targetPos.z, primary);
          }
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 28. HEXTECH ARTIFICE (Artífice)
  private runHextechArtifice(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 680;
    const primary = sequence.primaryColor ?? 0x38bdf8;
    const secondary = sequence.secondaryColor ?? 0xf59e0b;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isSupport = style === 'heal' || style === 'buff';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const reticleRad = Math.max(0.85, aoeRadius * 0.65 + 0.72);

    // Cyan holographic lock-on reticle (outer octagonal ring + inner cross ring)
    const lockGeo = new THREE.RingGeometry(reticleRad * 0.78, reticleRad * 0.94, 8);
    lockGeo.rotateX(-Math.PI / 2);
    const lockMat = new THREE.MeshBasicMaterial({
      color: primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lockRing = new THREE.Mesh(lockGeo, lockMat);
    lockRing.position.set(targetPos.x, 0.06, targetPos.z);
    group.add(lockRing);

    // Vertical holographic scan cylinder
    const scanGeo = new THREE.CylinderGeometry(reticleRad * 0.65, reticleRad * 0.65, isUltimate ? 3.2 : 1.9, 8, 1, true);
    const scanMat = new THREE.MeshBasicMaterial({
      color: primary,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const scanCyl = new THREE.Mesh(scanGeo, scanMat);
    scanCyl.position.set(targetPos.x, (isUltimate ? 3.2 : 1.9) * 0.5, targetPos.z);
    group.add(scanCyl);

    // 3 Interlocking 3D brass gears around targetPos
    const gearSpecs = [
      { x: 0, y: 0.14, z: 0, r: reticleRad * 0.58, teeth: 12, color: secondary },
      { x: reticleRad * 0.62, y: 0.34, z: reticleRad * 0.35, r: reticleRad * 0.34, teeth: 8, color: primary },
      { x: -reticleRad * 0.56, y: 0.42, z: -reticleRad * 0.4, r: reticleRad * 0.3, teeth: 8, color: secondary },
    ];
    const gears: THREE.Group[] = [];
    for (const gs of gearSpecs) {
      const g = createBrassGearMesh(gs.r, gs.teeth, gs.color);
      g.position.set(targetPos.x + gs.x, gs.y, targetPos.z + gs.z);
      group.add(g);
      gears.push(g);
    }

    // Flying gear projectile / hextech bolt from caster to target on ranged attacks
    let flyingGear: THREE.Group | null = null;
    if (!isSupport && casterPos.distanceTo(targetPos) > 0.35) {
      flyingGear = createBrassGearMesh(0.32, 8, secondary);
      flyingGear.position.copy(casterPos);
      group.add(flyingGear);
    }

    let sparkBurstDone = false;

    this.deps.addTask({
      id: `vfx_hextech_${this.idCounter++}`,
      type: isSupport ? 'heal' : 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const lockScale = progress < 0.25 ? 1.5 - (progress / 0.25) * 0.5 : 1 + Math.sin(progress * Math.PI * 3) * 0.05;
        lockRing.scale.setScalar(lockScale);
        lockRing.rotation.z -= 0.08;
        lockMat.opacity = progress > 0.8 ? (1 - progress) / 0.2 : 0.92;

        scanCyl.rotation.y += 0.1;
        scanMat.opacity = Math.sin(progress * Math.PI) * 0.48;

        gears.forEach((g, idx) => {
          g.rotation.y += (idx % 2 === 0 ? 0.15 : -0.2);
          const sc = progress < 0.2 ? progress / 0.2 : progress > 0.8 ? Math.max(0.01, (1 - progress) / 0.2) : 1;
          g.scale.setScalar(Math.max(0.01, sc));
        });

        if (flyingGear) {
          const ft = Math.min(1, progress / 0.52);
          flyingGear.position.lerpVectors(casterPos, targetPos, ft);
          flyingGear.position.y = 0.65 + Math.sin(ft * Math.PI) * 0.55;
          flyingGear.rotation.y += 0.55;
          flyingGear.visible = progress < 0.55;
          if (progress < 0.52) {
            this.deps.spawnParticleDot(flyingGear.position.x, flyingGear.position.y, flyingGear.position.z, primary, 0.045, 0.035);
          }
        }

        if (progress > 0.52 && !sparkBurstDone) {
          sparkBurstDone = true;
          this.deps.spawnElectricSparks(targetPos.x, 0.5, targetPos.z, primary);
          this.deps.spawnElectricSparks(targetPos.x, 0.55, targetPos.z, secondary);
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 29. CANNON BOMBARD (Canhoneiro)
  private runCannonBombard(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dir: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 680;
    const primary = sequence.primaryColor ?? 0xea580c;
    const secondary = sequence.secondaryColor ?? 0xfbbf24;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isBuff = style === 'buff' || style === 'heal';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const yaw = Math.atan2(dir.x, dir.z);

    // Muzzle smoke rings at casterPos
    const smokeRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; offset: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const rGeo = new THREE.TorusGeometry(0.18 + i * 0.08, 0.045, 8, 18);
      const rMat = new THREE.MeshBasicMaterial({
        color: i === 0 ? secondary : 0x9ca3af,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.position.copy(casterPos).addScaledVector(dir, 0.35 + i * 0.12);
      ring.rotation.y = yaw;
      group.add(ring);
      smokeRings.push({ mesh: ring, mat: rMat, offset: i * 0.08 });
    }

    // Red-hot iron cannonball(s)
    const ballCount = isUltimate ? 4 : 1;
    const balls: {
      group: THREE.Group;
      delay: number;
      endPos: THREE.Vector3;
      impacted: boolean;
    }[] = [];
    for (let i = 0; i < ballCount; i++) {
      const bGroup = new THREE.Group();
      const iron = new THREE.Mesh(
        new THREE.SphereGeometry(isUltimate ? 0.24 : 0.2, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x1f2937 })
      );
      const heat = new THREE.Mesh(
        new THREE.SphereGeometry(isUltimate ? 0.27 : 0.23, 10, 8),
        new THREE.MeshBasicMaterial({
          color: primary,
          wireframe: true,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      bGroup.add(iron, heat);
      bGroup.position.copy(casterPos);
      group.add(bGroup);

      const angle = (i / Math.max(1, ballCount - 1)) * Math.PI * 2;
      const spread = i === 0 ? 0 : Math.min(1.25, Math.max(0.55, aoeRadius * 0.55));
      const endPos = targetPos.clone().add(new THREE.Vector3(Math.cos(angle) * spread, 0, Math.sin(angle) * spread));
      balls.push({ group: bGroup, delay: i * 0.1, endPos, impacted: false });
    }

    // Flying shrapnel wedges at primary impact
    const shrapnelCount = isUltimate ? 14 : 9;
    const shrapnel: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < shrapnelCount; i++) {
      const sMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? secondary : primary,
        transparent: true,
        opacity: 0,
      });
      const sMesh = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), sMat);
      sMesh.position.set(targetPos.x, 0.3, targetPos.z);
      const a = (i / shrapnelCount) * Math.PI * 2;
      const spd = 1.1 + (i % 3) * 0.45;
      group.add(sMesh);
      shrapnel.push({
        mesh: sMesh,
        mat: sMat,
        vx: Math.cos(a) * spd,
        vy: 1.0 + (i % 4) * 0.35,
        vz: Math.sin(a) * spd,
      });
    }

    // Expanding fiery explosion flash sphere
    const blastMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const blastSphere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 12), blastMat);
    blastSphere.position.set(targetPos.x, 0.35, targetPos.z);
    group.add(blastSphere);

    this.deps.addTask({
      id: `vfx_cannon_bombard_${this.idCounter++}`,
      type: 'projectile',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        // Muzzle smoke rings expand forward and dissipate
        smokeRings.forEach((sr) => {
          const t = Math.max(0, Math.min(1, (progress - sr.offset) / 0.45));
          sr.mesh.position.copy(casterPos).addScaledVector(dir, 0.35 + t * 0.85);
          sr.mesh.scale.setScalar(1 + t * 2.2);
          sr.mat.opacity = Math.max(0, 0.85 * (1 - t));
        });

        const flightEnd = isBuff ? 0.38 : 0.56;
        balls.forEach((b) => {
          const localP = (progress - b.delay) / flightEnd;
          if (localP < 0) {
            b.group.visible = false;
          } else if (localP < 1) {
            b.group.visible = true;
            if (isUltimate && b.delay > 0) {
              // Additional shells rain in steep mortar arcs
              b.group.position.lerpVectors(casterPos, b.endPos, localP);
              b.group.position.y = 0.55 + Math.sin(localP * Math.PI) * 2.6;
            } else {
              b.group.position.lerpVectors(casterPos, b.endPos, localP);
              b.group.position.y = 0.55 + Math.sin(localP * Math.PI) * (isBuff ? 0.8 : 1.35);
            }
            b.group.rotation.x += 0.3;
            b.group.rotation.z += 0.2;
            this.deps.spawnParticleDot(b.group.position.x, b.group.position.y, b.group.position.z, secondary, 0.055, 0.035);
          } else {
            b.group.visible = false;
            if (!b.impacted) {
              b.impacted = true;
              this.deps.spawnFireExplosion(b.endPos.x, 0.4, b.endPos.z, isUltimate || aoeRadius >= 1);
            }
          }
        });

        if (progress >= flightEnd) {
          const bt = (progress - flightEnd) / (1 - flightEnd);
          const blastScale = 0.8 + bt * (isUltimate ? 4.4 : 2.6 + aoeRadius * 0.8);
          blastSphere.scale.setScalar(blastScale);
          blastMat.opacity = Math.max(0, 0.82 * (1 - bt));

          shrapnel.forEach((s) => {
            s.mesh.position.set(
              targetPos.x + s.vx * bt * 1.45,
              Math.max(0.08, 0.35 + s.vy * bt - 1.6 * bt * bt),
              targetPos.z + s.vz * bt * 1.45
            );
            s.mesh.rotation.x += 0.35;
            s.mesh.rotation.z += 0.25;
            s.mat.opacity = Math.max(0, 0.95 * (1 - bt));
          });
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 30. CAVALRY CHARGE (Cavaleiro & Lanceiro)
  private runCavalryCharge(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dir: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 620;
    const primary = sequence.primaryColor ?? 0xfacc15;
    const secondary = sequence.secondaryColor ?? 0x38bdf8;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isSupport = style === 'buff' || style === 'heal';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const yaw = Math.atan2(dir.x, dir.z);
    const sideVec = new THREE.Vector3(-dir.z, 0, dir.x);

    const lances: { mesh: THREE.Group; lateral: number; delay: number }[] = [];
    const lanceCount = isUltimate ? 3 : 1;
    for (let i = 0; i < lanceCount; i++) {
      const lateral = i === 0 ? 0 : (i === 1 ? -0.7 : 0.7);
      const lMesh = createJoustingLanceMesh(
        i === 0 ? primary : secondary,
        i === 0 ? secondary : primary,
        isUltimate ? 2.3 : 1.85
      );
      if (isSupport) {
        // Vertical banner-lance thrust skyward
        lMesh.rotation.x = -Math.PI / 2;
        lMesh.position.set(targetPos.x, 0.4, targetPos.z);
      } else {
        lMesh.rotation.y = yaw;
        lMesh.position.copy(casterPos).addScaledVector(sideVec, lateral);
      }
      group.add(lMesh);
      lances.push({ mesh: lMesh, lateral, delay: i === 0 ? 0 : 0.1 });
    }

    // 3 Mach shockwave rings along the charge path
    const machRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; tPos: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const mGeo = new THREE.TorusGeometry(0.42 + i * 0.12, 0.04, 8, 22);
      const mMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? secondary : primary,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mRing = new THREE.Mesh(mGeo, mMat);
      const tPos = 0.25 + i * 0.3;
      if (isSupport) {
        mRing.rotation.x = Math.PI / 2;
        mRing.position.set(targetPos.x, 0.2 + i * 0.45, targetPos.z);
      } else {
        mRing.rotation.y = yaw;
        mRing.position.lerpVectors(casterPos, targetPos, tPos);
        mRing.position.y = 0.55;
      }
      group.add(mRing);
      machRings.push({ mesh: mRing, mat: mMat, tPos });
    }

    let impactFired = false;

    this.deps.addTask({
      id: `vfx_cavalry_${this.idCounter++}`,
      type: isSupport ? 'heal' : 'attack',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        if (isSupport) {
          lances[0].mesh.position.y = 0.35 + progress * 1.4;
          lances[0].mesh.rotation.z += 0.16;
          machRings.forEach((mr, idx) => {
            const lt = Math.max(0, Math.min(1, (progress - idx * 0.12) / 0.72));
            mr.mesh.scale.setScalar(0.6 + lt * 2.2);
            mr.mat.opacity = Math.sin(lt * Math.PI) * 0.85;
          });
          if (progress > 0.35 && !impactFired) {
            impactFired = true;
            this.deps.spawnGoldenStars(targetPos.x, 0.65, targetPos.z, 14);
          }
        } else {
          const endPoint = targetPos.clone().addScaledVector(dir, isUltimate ? 1.15 : 0.65);
          lances.forEach((l) => {
            const lt = Math.max(0, Math.min(1, (progress - l.delay) / 0.75));
            const startP = casterPos.clone().addScaledVector(sideVec, l.lateral);
            const endP = endPoint.clone().addScaledVector(sideVec, l.lateral);
            l.mesh.position.lerpVectors(startP, endP, lt);
            l.mesh.position.y = 0.55;
            l.mesh.rotation.z += 0.35;
            const fadeScale = progress > 0.78 ? Math.max(0.01, (1 - progress) / 0.22) : 1;
            l.mesh.scale.setScalar(fadeScale);
          });

          machRings.forEach((mr) => {
            const lt = Math.max(0, Math.min(1, (progress - mr.tPos * 0.5) / 0.5));
            mr.mesh.scale.setScalar(0.5 + lt * (2.2 + aoeRadius * 0.4));
            mr.mat.opacity = Math.sin(lt * Math.PI) * 0.88;
          });

          if (progress > 0.48 && !impactFired) {
            impactFired = true;
            this.deps.spawnDustParticles(targetPos.x, 0.25, targetPos.z, isUltimate ? 20 : 12);
            this.deps.spawnElectricSparks(targetPos.x, 0.55, targetPos.z, primary);
          }

          if (Math.random() < 0.7) {
            const p = new THREE.Vector3().lerpVectors(casterPos, targetPos, progress);
            this.deps.spawnParticleDot(
              p.x + (Math.random() - 0.5) * 0.5,
              0.25 + Math.random() * 0.5,
              p.z + (Math.random() - 0.5) * 0.5,
              Math.random() > 0.4 ? primary : secondary,
              0.055,
              0.032
            );
          }
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 31. BARD MELODY (Bardo)
  private runBardMelody(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 680;
    const primary = sequence.primaryColor ?? 0xec4899;
    const secondary = sequence.secondaryColor ?? 0xfacc15;
    const style = sequence.signatureStyle ?? 'buff';
    const isUltimate = style === 'ultimate';
    const isAttack = style === 'attack' || style === 'debuff';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const areaRad = Math.max(0.85, aoeRadius * 0.65 + 0.75);

    // 3 Ascending 3D spiral musical staff rings
    const staffRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseY: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const rGeo = new THREE.TorusGeometry(areaRad * (0.55 + i * 0.22), 0.025, 6, 28);
      rGeo.rotateX(Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? secondary : primary,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.set(targetPos.x, 0.2 + i * 0.25, targetPos.z);
      rMesh.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
      group.add(rMesh);
      staffRings.push({ mesh: rMesh, mat: rMat, baseY: 0.2 + i * 0.25 });
    }

    // Sculpted 3D musical notes orbiting & rising (or firing from caster on offensive chord)
    const noteCount = isUltimate ? 10 : 6;
    const notes: { mesh: THREE.Group; angle: number; radius: number; delay: number }[] = [];
    for (let i = 0; i < noteCount; i++) {
      const note = createMusicalNoteMesh(i % 2 === 0 ? primary : secondary, i % 3 === 0);
      note.scale.setScalar(isUltimate ? 1.25 : 1.0);
      group.add(note);
      notes.push({
        mesh: note,
        angle: (i / noteCount) * Math.PI * 2,
        radius: 0.45 + (i % 3) * (areaRad * 0.28),
        delay: i * 0.04,
      });
    }

    let chimeFired = false;

    this.deps.addTask({
      id: `vfx_bard_${this.idCounter++}`,
      type: isAttack ? 'skill' : 'heal',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        staffRings.forEach((sr, idx) => {
          sr.mesh.position.y = sr.baseY + progress * (isUltimate ? 1.6 : 1.05);
          sr.mesh.rotation.y += idx % 2 === 0 ? 0.08 : -0.09;
          sr.mesh.scale.setScalar(0.7 + progress * 0.75);
          sr.mat.opacity = Math.sin(progress * Math.PI) * 0.88;
        });

        notes.forEach((n, idx) => {
          const lt = Math.max(0, Math.min(1, (progress - n.delay) / 0.82));
          if (isAttack && casterPos.distanceTo(targetPos) > 0.35 && lt < 0.55) {
            const ft = lt / 0.55;
            n.mesh.position.lerpVectors(casterPos, targetPos, ft);
            n.mesh.position.y = 0.65 + Math.sin(ft * Math.PI * 2 + idx) * 0.35;
            n.mesh.rotation.y += 0.2;
          } else {
            const a = n.angle + progress * Math.PI * 3.2;
            const r = n.radius * (0.75 + progress * 0.55);
            n.mesh.position.set(
              targetPos.x + Math.cos(a) * r,
              0.3 + lt * (isUltimate ? 2.1 : 1.45) + Math.sin(progress * Math.PI * 4 + idx) * 0.14,
              targetPos.z + Math.sin(a) * r
            );
            n.mesh.rotation.y = -a;
          }
          const sc = lt > 0.78 ? Math.max(0.01, (1 - lt) / 0.22) : 1;
          n.mesh.scale.setScalar(sc * (isUltimate ? 1.25 : 1.0));
        });

        if (progress > 0.45 && !chimeFired) {
          chimeFired = true;
          this.deps.spawnGoldenStars(targetPos.x, 0.65, targetPos.z, isUltimate ? 20 : 12);
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 32. DRUID BLOOM (Druida)
  private runDruidBloom(
    sequence: VFXSequence,
    _casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 700;
    const primary = sequence.primaryColor ?? 0x22c55e;
    const secondary = sequence.secondaryColor ?? 0xfef08a;
    const style = sequence.signatureStyle ?? 'heal';
    const isUltimate = style === 'ultimate';
    const isAttack = style === 'attack' || style === 'debuff';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const areaRad = Math.max(0.88, aoeRadius * 0.65 + 0.78);
    const sigil = createFloorSigilMesh(areaRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.045, targetPos.z);
    group.add(sigil);

    // Central 3D Lotus Blossom (plus 4 satellite lotuses on ultimate!)
    const lotuses: THREE.Group[] = [];
    const mainLotus = createLotusBloomMesh(primary, secondary, isUltimate ? 1.5 : 1.12);
    mainLotus.position.set(targetPos.x, 0.08, targetPos.z);
    mainLotus.scale.setScalar(0.01);
    group.add(mainLotus);
    lotuses.push(mainLotus);

    if (isUltimate) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const sat = createLotusBloomMesh(i % 2 === 0 ? primary : secondary, secondary, 0.78);
        sat.position.set(
          targetPos.x + Math.cos(a) * areaRad * 0.78,
          0.08,
          targetPos.z + Math.sin(a) * areaRad * 0.78
        );
        sat.scale.setScalar(0.01);
        group.add(sat);
        lotuses.push(sat);
      }
    }

    // Erupting curved thorny vines / bramble spikes around targetPos
    const vineCount = isAttack ? 6 : 4;
    const vines: THREE.Mesh[] = [];
    for (let i = 0; i < vineCount; i++) {
      const a = (i / vineCount) * Math.PI * 2;
      const r = areaRad * 0.62;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(targetPos.x + Math.cos(a) * r, 0.0, targetPos.z + Math.sin(a) * r),
        new THREE.Vector3(
          targetPos.x + Math.cos(a + 0.5) * (r * 0.55),
          isAttack ? 0.95 : 0.75,
          targetPos.z + Math.sin(a + 0.5) * (r * 0.55)
        ),
        new THREE.Vector3(
          targetPos.x + Math.cos(a + 0.9) * (isAttack ? 0.2 : r * 0.85),
          isAttack ? 1.35 : 1.05,
          targetPos.z + Math.sin(a + 0.9) * (isAttack ? 0.2 : r * 0.85)
        )
      );
      const vGeo = new THREE.TubeGeometry(curve, 12, isAttack ? 0.055 : 0.04, 6, false);
      const vMat = new THREE.MeshBasicMaterial({
        color: isAttack && i % 2 === 0 ? 0x15803d : primary,
        transparent: true,
        opacity: 0.9,
      });
      const vine = new THREE.Mesh(vGeo, vMat);
      vine.scale.y = 0.01;
      group.add(vine);
      vines.push(vine);
    }

    let pollenBurst = false;

    this.deps.addTask({
      id: `vfx_druid_${this.idCounter++}`,
      type: isAttack ? 'skill' : 'heal',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const bloom = progress < 0.35 ? progress / 0.35 : progress > 0.8 ? Math.max(0.01, (1 - progress) / 0.2) : 1;
        sigil.scale.setScalar(Math.max(0.01, bloom));
        sigil.rotation.y += 0.04;

        lotuses.forEach((lt, idx) => {
          const s = Math.max(0.01, bloom * (1 + Math.sin(progress * Math.PI) * 0.14));
          lt.scale.setScalar(s);
          lt.rotation.y += idx === 0 ? 0.05 : -0.07;
        });

        vines.forEach((v) => {
          v.scale.y = Math.max(0.01, bloom);
          (v.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * 0.92;
        });

        if (progress > 0.42 && !pollenBurst) {
          pollenBurst = true;
          if (isAttack) {
            this.deps.spawnDustParticles(targetPos.x, 0.35, targetPos.z, 14);
          } else {
            this.deps.spawnGoldenStars(targetPos.x, 0.6, targetPos.z, isUltimate ? 22 : 12);
          }
        }

        if (Math.random() < 0.6) {
          const ra = Math.random() * Math.PI * 2;
          const rr = Math.random() * areaRad * 0.85;
          this.deps.spawnParticleDot(
            targetPos.x + Math.cos(ra) * rr,
            0.2 + Math.random() * 1.1,
            targetPos.z + Math.sin(ra) * rr,
            Math.random() > 0.45 ? secondary : primary,
            0.055,
            0.032
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 33. NECROTIC GRASP (Necromante)
  private runNecroticGrasp(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 720;
    const primary = sequence.primaryColor ?? 0x9333ea;
    const secondary = sequence.secondaryColor ?? 0x10b981;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const riftRad = Math.max(0.9, aoeRadius * 0.65 + 0.82);

    // Dark necrotic rift floor disc + arcane sigil
    const voidGeo = new THREE.CircleGeometry(riftRad * 0.85, 24);
    voidGeo.rotateX(-Math.PI / 2);
    const voidMat = new THREE.MeshBasicMaterial({
      color: 0x090414,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const voidDisc = new THREE.Mesh(voidGeo, voidMat);
    voidDisc.position.set(targetPos.x, 0.035, targetPos.z);
    group.add(voidDisc);

    const sigil = createFloorSigilMesh(riftRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.05, targetPos.z);
    group.add(sigil);

    // Rising spectral claws around the rift
    const clawCount = isUltimate ? 8 : 5;
    const claws: { mesh: THREE.Mesh; angle: number }[] = [];
    for (let i = 0; i < clawCount; i++) {
      const a = (i / clawCount) * Math.PI * 2;
      const clawGeo = new THREE.ConeGeometry(0.11, isUltimate ? 1.55 : 1.15, 4);
      clawGeo.translate(0, (isUltimate ? 1.55 : 1.15) * 0.5, 0);
      const clawMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? primary : secondary,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const claw = new THREE.Mesh(clawGeo, clawMat);
      claw.position.set(
        targetPos.x + Math.cos(a) * riftRad * 0.62,
        0.02,
        targetPos.z + Math.sin(a) * riftRad * 0.62
      );
      claw.lookAt(targetPos.x, 0.9, targetPos.z);
      claw.rotateX(Math.PI / 2 - 0.35);
      group.add(claw);
      claws.push({ mesh: claw, angle: a });
    }

    // 1 or 4 Spectral Skulls rising from the rift
    const skullCount = isUltimate ? 4 : 1;
    const skulls: { mesh: THREE.Group; baseAngle: number }[] = [];
    for (let i = 0; i < skullCount; i++) {
      const sk = createSpectralSkullMesh(primary, secondary);
      sk.scale.setScalar(isUltimate ? 1.15 : 1.35);
      sk.position.set(targetPos.x, 0.2, targetPos.z);
      group.add(sk);
      skulls.push({ mesh: sk, baseAngle: (i / skullCount) * Math.PI * 2 });
    }

    let burstDone = false;

    this.deps.addTask({
      id: `vfx_necrotic_${this.idCounter++}`,
      type: 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const open = progress < 0.25 ? progress / 0.25 : progress > 0.78 ? Math.max(0.01, (1 - progress) / 0.22) : 1;
        voidDisc.scale.setScalar(Math.max(0.01, open));
        sigil.scale.setScalar(Math.max(0.01, open));
        sigil.rotation.y -= 0.07;

        claws.forEach((c) => {
          const squeeze = Math.sin(progress * Math.PI);
          c.mesh.scale.set(1, Math.max(0.01, squeeze * 1.15), 1);
        });

        skulls.forEach((s) => {
          if (skulls.length === 1) {
            s.mesh.position.set(targetPos.x, 0.25 + progress * 1.35, targetPos.z);
            s.mesh.rotation.y = progress * Math.PI * 2.4;
          } else {
            const a = s.baseAngle + progress * Math.PI * 3.5;
            const r = riftRad * 0.65 * (1 - progress * 0.45);
            s.mesh.position.set(
              targetPos.x + Math.cos(a) * r,
              0.35 + progress * 1.45,
              targetPos.z + Math.sin(a) * r
            );
            s.mesh.lookAt(targetPos.x, s.mesh.position.y, targetPos.z);
          }
          s.mesh.scale.setScalar(Math.max(0.01, Math.sin(progress * Math.PI) * (isUltimate ? 1.2 : 1.35)));
        });

        // Soul siphon particles streaming back to caster
        if (casterPos.distanceTo(targetPos) > 0.3 && Math.random() < 0.72) {
          const t = Math.random();
          this.deps.spawnParticleDot(
            THREE.MathUtils.lerp(targetPos.x, casterPos.x, t) + (Math.random() - 0.5) * 0.35,
            0.35 + Math.sin(t * Math.PI) * 0.75,
            THREE.MathUtils.lerp(targetPos.z, casterPos.z, t) + (Math.random() - 0.5) * 0.35,
            Math.random() > 0.45 ? secondary : primary,
            0.055,
            0.032
          );
        }

        if (progress > 0.48 && !burstDone) {
          burstDone = true;
          this.deps.spawnElectricSparks(targetPos.x, 0.5, targetPos.z, primary);
          this.deps.spawnElectricSparks(targetPos.x, 0.6, targetPos.z, secondary);
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 34. CELESTIAL WINGS (Paladino & Curandeiro)
  private runCelestialWings(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dir: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 720;
    const primary = sequence.primaryColor ?? 0xfacc15;
    const secondary = sequence.secondaryColor ?? 0xffffff;
    const style = sequence.signatureStyle ?? 'heal';
    const isUltimate = style === 'ultimate';
    const isAttack = style === 'attack' || style === 'debuff';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const sigilRad = Math.max(0.9, aoeRadius * 0.65 + 0.82);
    const sigil = createFloorSigilMesh(sigilRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.05, targetPos.z);
    group.add(sigil);

    // Radiant 3D Angelic Wings behind caster (or hovering over target on heals)
    const wingAnchor = isAttack ? casterPos : targetPos;
    const { group: wingsGroup, leftWing, rightWing } = createAngelicWingsMesh(
      primary,
      secondary,
      isUltimate ? 1.45 : 1.08
    );
    wingsGroup.position.set(wingAnchor.x, 0.92, wingAnchor.z);
    wingsGroup.rotation.y = Math.atan2(dir.x, dir.z);
    group.add(wingsGroup);

    // Descending Celestial Greatsword for attack/ultimate paladin & cleric strikes
    let sword: THREE.Group | null = null;
    if (isAttack || isUltimate) {
      sword = createCelestialSwordMesh(secondary, primary, isUltimate ? 3.2 : 2.35);
      sword.position.set(targetPos.x, 5.2, targetPos.z);
      group.add(sword);
    }

    // Radiant halo ring over target
    const haloGeo = new THREE.TorusGeometry(sigilRad * 0.62, 0.04, 8, 28);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(targetPos.x, 1.85, targetPos.z);
    group.add(halo);

    // Floating light feathers
    const featherCount = isUltimate ? 14 : 8;
    const feathers: { mesh: THREE.Mesh; angle: number; radius: number; yStart: number }[] = [];
    for (let i = 0; i < featherCount; i++) {
      const fMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.24, 4),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? secondary : primary,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      group.add(fMesh);
      feathers.push({
        mesh: fMesh,
        angle: (i / featherCount) * Math.PI * 2,
        radius: 0.35 + (i % 3) * (sigilRad * 0.3),
        yStart: isAttack ? 2.2 : 0.25,
      });
    }

    let impactDone = false;

    this.deps.addTask({
      id: `vfx_celestial_${this.idCounter++}`,
      type: isAttack ? 'skill' : 'heal',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const pop = progress < 0.22 ? progress / 0.22 : progress > 0.8 ? Math.max(0.01, (1 - progress) / 0.2) : 1;
        sigil.scale.setScalar(Math.max(0.01, pop));
        sigil.rotation.y += 0.05;

        // Graceful angelic wing flap
        const flap = Math.sin(progress * Math.PI * 3.5) * 0.42;
        leftWing.rotation.y = -0.25 - flap;
        rightWing.rotation.y = 0.25 + flap;
        wingsGroup.scale.setScalar(Math.max(0.01, pop));
        wingsGroup.position.y = 0.88 + Math.sin(progress * Math.PI) * 0.35;

        // Halo descends smoothly
        halo.position.y = 1.9 - progress * 1.4;
        halo.scale.setScalar(0.85 + progress * 0.45);
        haloMat.opacity = Math.sin(progress * Math.PI) * 0.95;

        // Celestial sword plunge
        if (sword) {
          const st = Math.min(1, progress / 0.56);
          const ease = st * st * st;
          sword.position.y = 5.2 - ease * 5.05;
          sword.rotation.y = (1 - ease) * Math.PI;
          const fade = progress > 0.78 ? Math.max(0.01, (1 - progress) / 0.22) : 1;
          sword.scale.setScalar(fade);
          if (st >= 1 && !impactDone) {
            impactDone = true;
            this.deps.spawnGoldenStars(targetPos.x, 0.55, targetPos.z, isUltimate ? 28 : 16);
            this.deps.spawnElectricSparks(targetPos.x, 0.45, targetPos.z, primary);
          }
        } else if (progress > 0.42 && !impactDone) {
          impactDone = true;
          this.deps.spawnGoldenStars(targetPos.x, 0.65, targetPos.z, isUltimate ? 24 : 14);
        }

        feathers.forEach((f, idx) => {
          const a = f.angle + progress * Math.PI * 2.2;
          const y = isAttack
            ? Math.max(0.15, f.yStart - progress * 1.9)
            : f.yStart + progress * 1.9;
          f.mesh.position.set(
            targetPos.x + Math.cos(a) * f.radius,
            y,
            targetPos.z + Math.sin(a) * f.radius
          );
          f.mesh.rotation.z = Math.sin(progress * Math.PI * 4 + idx) * 0.7;
          f.mesh.rotation.y += 0.12;
        });
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 35. GALE VORTEX (Mago de Vento)
  private runGaleVortex(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 700;
    const primary = sequence.primaryColor ?? 0x14b8a6;
    const secondary = sequence.secondaryColor ?? 0xccfbf1;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isSupport = style === 'buff' || style === 'heal';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const funnelRad = isUltimate ? Math.max(1.25, aoeRadius * 0.55 + 0.95) : Math.max(0.72, aoeRadius * 0.45 + 0.62);
    const funnelHeight = isUltimate ? 4.4 : 2.9;

    const funnel = createTornadoFunnelMesh(funnelRad, funnelHeight, primary, secondary);
    const travelAttack = !isSupport && !isUltimate && casterPos.distanceTo(targetPos) > 0.6;
    funnel.position.copy(travelAttack ? casterPos : targetPos);
    funnel.position.y = 0;
    group.add(funnel);

    // Orbiting razor wind blades around the tornado funnel
    const bladeCount = isUltimate ? 5 : 3;
    const windBlades: { mesh: THREE.Group; angle: number; height: number }[] = [];
    for (let i = 0; i < bladeCount; i++) {
      const wb = createSlashWaveMesh(
        funnelRad * 0.9,
        0.16,
        Math.PI * 0.65,
        i % 2 === 0 ? secondary : primary,
        primary
      );
      group.add(wb);
      windBlades.push({
        mesh: wb,
        angle: (i / bladeCount) * Math.PI * 2,
        height: 0.45 + i * (funnelHeight / (bladeCount + 1)),
      });
    }

    let dustFired = false;

    this.deps.addTask({
      id: `vfx_gale_${this.idCounter++}`,
      type: isSupport ? 'heal' : 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const pop = progress < 0.2 ? progress / 0.2 : progress > 0.8 ? Math.max(0.01, (1 - progress) / 0.2) : 1;
        if (travelAttack) {
          funnel.position.lerpVectors(casterPos, targetPos, Math.min(1, progress * 1.15));
          funnel.position.y = 0;
        }
        funnel.scale.set(Math.max(0.01, pop), Math.max(0.01, pop), Math.max(0.01, pop));
        funnel.rotation.y += isUltimate ? 0.34 : 0.26;

        const rings = funnel.userData.rings as THREE.Mesh[] | undefined;
        if (rings) {
          rings.forEach((r, idx) => {
            r.position.x = Math.sin(progress * Math.PI * 8 + idx * 0.7) * 0.14;
            r.position.z = Math.cos(progress * Math.PI * 8 + idx * 0.7) * 0.14;
          });
        }

        windBlades.forEach((wb, idx) => {
          const a = wb.angle + progress * Math.PI * 6.5;
          wb.mesh.position.set(funnel.position.x, wb.height * pop, funnel.position.z);
          wb.mesh.rotation.y = a;
          wb.mesh.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.22;
          wb.mesh.scale.setScalar(Math.max(0.01, pop));
        });

        if (progress > 0.48 && !dustFired) {
          dustFired = true;
          this.deps.spawnDustParticles(targetPos.x, 0.3, targetPos.z, isUltimate ? 20 : 12);
          if (isSupport) {
            this.deps.spawnGoldenStars(targetPos.x, 0.7, targetPos.z, 10);
          }
        }

        if (Math.random() < 0.7) {
          const ra = Math.random() * Math.PI * 2;
          const rr = funnelRad * (0.4 + Math.random() * 0.7);
          this.deps.spawnParticleDot(
            funnel.position.x + Math.cos(ra) * rr,
            0.2 + Math.random() * (funnelHeight * 0.8),
            funnel.position.z + Math.sin(ra) * rr,
            Math.random() > 0.45 ? secondary : primary,
            0.05,
            0.032
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }

  // 36. RUNE OBELISK (Mago Rúnico & Cavaleiro Arcano)
  private runRuneObelisk(
    sequence: VFXSequence,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    aoeRadius: number,
    onCompleteCallback: () => void
  ): void {
    const duration = sequence.durationMs || 700;
    const primary = sequence.primaryColor ?? 0x06b6d4;
    const secondary = sequence.secondaryColor ?? 0x8b5cf6;
    const style = sequence.signatureStyle ?? 'attack';
    const isUltimate = style === 'ultimate';
    const isSupport = style === 'buff' || style === 'heal';

    const group = new THREE.Group();
    this.deps.particlesGroup.add(group);

    const sigilRad = Math.max(0.92, aoeRadius * 0.65 + 0.85);
    const sigil = createFloorSigilMesh(sigilRad, primary, secondary);
    sigil.position.set(targetPos.x, 0.05, targetPos.z);
    group.add(sigil);

    // Floating 3D crystalline runic obelisks
    const obeliskCount = isUltimate ? 5 : 3;
    const obelisks: { mesh: THREE.Group; baseAngle: number }[] = [];
    for (let i = 0; i < obeliskCount; i++) {
      const ob = createRuneObeliskMesh(
        i % 2 === 0 ? primary : secondary,
        i % 2 === 0 ? secondary : 0xfef08a,
        isUltimate ? 1.3 : 1.0
      );
      const a = (i / obeliskCount) * Math.PI * 2;
      ob.position.set(
        targetPos.x + Math.cos(a) * sigilRad * 0.82,
        0.8,
        targetPos.z + Math.sin(a) * sigilRad * 0.82
      );
      group.add(ob);
      obelisks.push({ mesh: ob, baseAngle: a });
    }

    // Converging arcane rune prism beam at center for attack/ultimate
    let centerBeam: THREE.Mesh | null = null;
    if (!isSupport) {
      const beamH = isUltimate ? 5.6 : 3.2;
      const bGeo = new THREE.CylinderGeometry(isUltimate ? 0.24 : 0.14, isUltimate ? 0.55 : 0.28, beamH, 6, 1, true);
      const bMat = new THREE.MeshBasicMaterial({
        color: primary,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      centerBeam = new THREE.Mesh(bGeo, bMat);
      centerBeam.position.set(targetPos.x, beamH * 0.5, targetPos.z);
      group.add(centerBeam);
    }

    // Connecting tether lines between obelisks and center
    const lineMat = new THREE.LineBasicMaterial({
      color: secondary,
      transparent: true,
      opacity: 0.85,
    });
    const tetherLines: THREE.Line[] = [];
    for (let i = 0; i < obeliskCount; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        obelisks[i].mesh.position.clone(),
        new THREE.Vector3(targetPos.x, 0.55, targetPos.z),
      ]);
      const line = new THREE.Line(geo, lineMat);
      group.add(line);
      tetherLines.push(line);
    }

    let detonationDone = false;

    this.deps.addTask({
      id: `vfx_rune_obelisk_${this.idCounter++}`,
      type: isSupport ? 'heal' : 'skill',
      startTime: Date.now(),
      duration,
      isComplete: false,
      onUpdate: (progress) => {
        const pop = progress < 0.22 ? progress / 0.22 : progress > 0.82 ? Math.max(0.01, (1 - progress) / 0.18) : 1;
        sigil.scale.setScalar(Math.max(0.01, pop));
        sigil.rotation.y += 0.065;

        const orbitRadius = isSupport
          ? sigilRad * 0.78
          : sigilRad * (0.95 - Math.min(1, progress * 1.15) * 0.45);

        obelisks.forEach((ob, idx) => {
          const a = ob.baseAngle + progress * Math.PI * (isUltimate ? 3.2 : 2.2);
          const y = 0.55 + Math.sin(progress * Math.PI) * (isUltimate ? 1.1 : 0.65) + Math.sin(progress * Math.PI * 4 + idx) * 0.1;
          ob.mesh.position.set(
            targetPos.x + Math.cos(a) * orbitRadius,
            y,
            targetPos.z + Math.sin(a) * orbitRadius
          );
          ob.mesh.rotation.y += 0.14;
          ob.mesh.scale.setScalar(Math.max(0.01, pop));

          // Update tether line vertices
          const posAttr = tetherLines[idx].geometry.getAttribute('position') as THREE.BufferAttribute;
          posAttr.setXYZ(0, ob.mesh.position.x, ob.mesh.position.y, ob.mesh.position.z);
          posAttr.setXYZ(1, targetPos.x, 0.55, targetPos.z);
          posAttr.needsUpdate = true;
        });

        lineMat.opacity = Math.sin(progress * Math.PI) * 0.9;

        if (centerBeam) {
          const bt = Math.max(0, (progress - 0.32) / 0.68);
          centerBeam.rotation.y -= 0.15;
          centerBeam.scale.set(0.6 + bt * 0.85, 1, 0.6 + bt * 0.85);
          (centerBeam.material as THREE.MeshBasicMaterial).opacity = Math.sin(bt * Math.PI) * 0.75;
        }

        if (progress > 0.52 && !detonationDone) {
          detonationDone = true;
          this.deps.spawnElectricSparks(targetPos.x, 0.55, targetPos.z, primary);
          this.deps.spawnGoldenStars(targetPos.x, 0.65, targetPos.z, isUltimate ? 20 : 10);
        }

        if (casterPos.distanceTo(targetPos) > 0.3 && progress < 0.4 && Math.random() < 0.6) {
          const t = progress / 0.4;
          this.deps.spawnParticleDot(
            THREE.MathUtils.lerp(casterPos.x, targetPos.x, t),
            0.6,
            THREE.MathUtils.lerp(casterPos.z, targetPos.z, t),
            primary,
            0.05,
            0.035
          );
        }
      },
      onComplete: () => {
        this.deps.particlesGroup.remove(group);
        disposeHierarchy(group);
        onCompleteCallback();
      },
    });
  }
}
