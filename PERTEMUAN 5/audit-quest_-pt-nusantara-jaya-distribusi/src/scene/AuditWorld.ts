import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { createTextureBundle } from './textures';
import {
  buildAuditWorld,
  type InteractableEntry,
  type WorldBuildResult,
} from './models';

export interface AuditWorldCallbacks {
  onSelectInteractable: (id: string) => void;
  onReady?: () => void;
}

export interface AuditProgressVisualState {
  phase: 'title' | 'phase1' | 'phase2' | 'phase3' | 'complete';
  completedAssertions: Set<string>;
  resolvedAnomalies: Record<string, 'applied' | 'ignored'>;
}

// Pre-allocated scratch vectors to avoid GC inside requestAnimationFrame
const _pointer = new THREE.Vector2();
const _targetFocus = new THREE.Vector3(0, 0.5, 0);

interface ConfettiParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export class AuditWorld {
  private container: HTMLElement;
  private callbacks: AuditWorldCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();

  private isSoftwareGl: boolean;
  private frustumSize = 26;
  private world: WorldBuildResult;
  private textures: ReturnType<typeof createTextureBundle>;

  private frameId = 0;
  private disposed = false;
  private hoveredId: string | null = null;
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  // Camera transition state (smoothly damped)
  private camTransitionActive = false;
  private camTargetGoal = new THREE.Vector3(0, 0.5, 0);
  private camZoomGoal = 0.92;
  private idleMode = true;

  // Progress state for visual rings/emissives
  private progressState: AuditProgressVisualState = {
    phase: 'title',
    completedAssertions: new Set(),
    resolvedAnomalies: {},
  };

  // Confetti Points system
  private confettiPoints: THREE.Points;
  private confettiPositions: Float32Array;
  private confettiParticles: ConfettiParticle[] = [];
  private readonly confettiCount = 120;

  constructor(container: HTMLElement, callbacks: AuditWorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / height;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xe0f7fa, 55, 130);

    // Orthographic Isometric Camera (45 deg azimuth, ~35 deg elevation)
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.5,
      200,
    );
    this.camera.position.set(30, 24.5, 30);
    this.camera.zoom = 0.92;
    this.camera.updateProjectionMatrix();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // CSS2DRenderer for crisp 3D labels
    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(width, height);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0';
    this.labelRenderer.domElement.style.left = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    container.appendChild(this.labelRenderer.domElement);

    // Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Procedural Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createTextureBundle(maxAniso);
    this.scene.background = this.textures.skyGradient;

    // Lights
    this.initLights();

    // Build Composite 3D World
    this.world = buildAuditWorld(this.scene, this.textures);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minZoom = 0.65;
    this.controls.maxZoom = 2.6;
    this.controls.minPolarAngle = Math.PI / 6;
    this.controls.maxPolarAngle = Math.PI / 2.25;
    this.controls.target.set(0, 0.5, 0);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Cancel scripted transition immediately when user grabs camera
      this.camTransitionActive = false;
      this.idleMode = false;
    });

    // Raycaster configured for Layer 1 hitboxes
    this.raycaster.layers.set(1);

    // Confetti Particle System
    this.confettiPositions = new Float32Array(this.confettiCount * 3);
    const confettiColors = new Float32Array(this.confettiCount * 3);
    const palette = [
      new THREE.Color(0xff6b35),
      new THREE.Color(0x06d6a0),
      new THREE.Color(0xffd166),
      new THREE.Color(0x004e89),
      new THREE.Color(0xef476f),
    ];
    for (let i = 0; i < this.confettiCount; i++) {
      this.confettiPositions[i * 3 + 1] = -999;
      const c = palette[i % palette.length];
      confettiColors[i * 3] = c.r;
      confettiColors[i * 3 + 1] = c.g;
      confettiColors[i * 3 + 2] = c.b;
      this.confettiParticles.push({
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
      });
    }
    const confettiGeo = new THREE.BufferGeometry();
    confettiGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.confettiPositions, 3),
    );
    confettiGeo.setAttribute(
      'color',
      new THREE.BufferAttribute(confettiColors, 3),
    );
    const confettiMat = new THREE.PointsMaterial({
      size: 0.36,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      sizeAttenuation: true,
    });
    this.confettiPoints = new THREE.Points(confettiGeo, confettiMat);
    this.confettiPoints.frustumCulled = false;
    this.scene.add(this.confettiPoints);

    // Pre-compile shaders on hardware WebGL
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();
    this.syncVisualStates();

    // Start loop
    this.tick();
    callbacks.onReady?.();
  }

  private initLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xf5f5dc, 0.9);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.35);
    keyLight.position.set(14, 26, 14);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 85;
    const d = 28;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb8e1ff, 0.45);
    rimLight.position.set(-18, 14, -16);
    this.scene.add(rimLight);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;

    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
    this.idleMode = false;
  };

  private onPointerUp = (e: PointerEvent) => {
    // Distinguish genuine click from OrbitControls drag
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return;

    this.updatePointer(e);
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hitboxes = this.world.interactables.map((i) => i.hitbox);
    const hits = this.raycaster.intersectObjects(hitboxes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.interactableId as string | undefined;
      if (id) {
        this.triggerBounce(id);
        this.callbacks.onSelectInteractable(id);
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hitboxes = this.world.interactables.map((i) => i.hitbox);
    const hits = this.raycaster.intersectObjects(hitboxes, false);
    const nextHover =
      hits.length > 0
        ? (hits[0].object.userData.interactableId as string)
        : null;

    if (nextHover !== this.hoveredId) {
      this.hoveredId = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.syncVisualStates();
    }
  };

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
  }

  public focusCamera(target: [number, number, number], zoom = 1.45) {
    this.idleMode = false;
    this.camTargetGoal.set(target[0], target[1], target[2]);
    this.camZoomGoal = zoom;
    this.camTransitionActive = true;
  }

  public setIdleMode(idle: boolean) {
    this.idleMode = idle;
  }

  public updateProgressState(next: AuditProgressVisualState) {
    this.progressState = {
      phase: next.phase,
      completedAssertions: new Set(next.completedAssertions),
      resolvedAnomalies: { ...next.resolvedAnomalies },
    };
    this.syncVisualStates();
  }

  public triggerBounce(id: string) {
    const entry = this.world.interactables.find((i) => i.id === id);
    if (entry) {
      entry.bounceVelocity = 4.5;
    }
  }

  public spawnConfettiAt(worldPos: [number, number, number]) {
    for (let i = 0; i < this.confettiCount; i++) {
      const p = this.confettiParticles[i];
      p.x = worldPos[0] + (Math.random() - 0.5) * 1.2;
      p.y = worldPos[1] + 1.2 + Math.random() * 0.6;
      p.z = worldPos[2] + (Math.random() - 0.5) * 1.2;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4.2;
      p.vx = Math.cos(angle) * speed;
      p.vy = 4.5 + Math.random() * 4.5;
      p.vz = Math.sin(angle) * speed;
      p.life = 1.6 + Math.random() * 0.8;
    }
  }

  private syncVisualStates() {
    const { phase, completedAssertions, resolvedAnomalies } =
      this.progressState;

    this.world.interactables.forEach((entry: InteractableEntry) => {
      const ringMat = entry.ring.material as THREE.MeshBasicMaterial;
      const isHovered = this.hoveredId === entry.id;

      if (entry.kind === 'assertion') {
        const done = completedAssertions.has(entry.id);
        ringMat.color.setHex(done ? 0x06d6a0 : 0xff6b35);
        ringMat.opacity = done ? 0.55 : isHovered ? 1.0 : 0.82;
        entry.labelObj.visible = isHovered || (done && phase === 'phase1');
        entry.labelEl.className = `audit-label-3d ${
          done ? 'verified-tag' : ''
        }`.trim();
      } else {
        const anomKey = entry.id.replace('anomaly_', '');
        const status = resolvedAnomalies[anomKey];
        const unlocked =
          phase === 'phase2' || phase === 'phase3' || phase === 'complete';

        if (!unlocked) {
          ringMat.opacity = 0.0;
          entry.labelObj.visible = isHovered;
        } else if (status) {
          ringMat.color.setHex(status === 'applied' ? 0x06d6a0 : 0xffd166);
          ringMat.opacity = 0.65;
          entry.labelObj.visible = isHovered || status === 'applied';
          entry.labelEl.className = `audit-label-3d ${
            status === 'applied' ? 'verified-tag' : ''
          }`.trim();
        } else {
          ringMat.color.setHex(0xef476f);
          ringMat.opacity = 0.92;
          entry.labelObj.visible = true;
          entry.labelEl.className = 'audit-label-3d anomaly-tag';
        }
      }
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.getElapsedTime();

    // 1. Truck movement along North-South road (from Loading Dock z=-2 to edge z=18, looping)
    const {
      truckGroup,
      truckWheels,
      truckCab,
      truckCargo,
      forkliftGroup,
      forkliftWheels,
      forkliftCarriage,
      conveyorBoxes,
      conveyorBeltTex,
      workers,
      flags,
    } = this.world.animated;

    const truckProgress = (elapsed * 0.11) % 1;
    const truckZ = THREE.MathUtils.lerp(-1.2, 17.5, truckProgress);
    truckGroup.position.z = truckZ;
    // Fade-in/out smoothness via subtle scale at loop edges
    const edgeScale =
      truckProgress < 0.07
        ? truckProgress / 0.07
        : truckProgress > 0.92
          ? (1 - truckProgress) / 0.08
          : 1;
    truckGroup.scale.setScalar(Math.max(0.01, edgeScale));

    // Wheel spin & suspension body bob
    truckWheels.forEach((w) => {
      w.rotation.x += dt * 4.5;
    });
    const bob = Math.sin(elapsed * 11) * 0.035;
    truckCab.position.y = bob;
    truckCargo.position.y = bob * 0.7;

    // 2. Forklift back-and-forth inside Warehouse
    const flSin = Math.sin(elapsed * 0.85);
    forkliftGroup.position.z = -8.5 + flSin * 2.4;
    forkliftGroup.rotation.y = Math.cos(elapsed * 0.85) >= 0 ? 0 : Math.PI;
    forkliftWheels.forEach((w) => {
      w.rotation.x += dt * 3.0 * Math.sign(Math.cos(elapsed * 0.85));
    });
    forkliftCarriage.position.y = 0.36 + (Math.sin(elapsed * 1.7) * 0.5 + 0.5) * 0.55;

    // 3. Conveyor belt UV scroll & boxes moving
    conveyorBeltTex.offset.y -= dt * 0.75;
    conveyorBoxes.forEach((box, idx) => {
      const zLoop = ((elapsed * 1.15 + idx * 1.55) % 6.0) + 5.0;
      box.position.z = zLoop;
    });

    // 4. Production workers lifting/placing boxes via sin()
    workers.forEach((w) => {
      const s = Math.sin(elapsed * 2.8 + w.phaseOffset);
      w.leftArm.rotation.x = -0.55 + s * 0.45;
      w.rightArm.rotation.x = -0.55 + s * 0.45;
      w.group.position.y = 0.2 + Math.max(0, s) * 0.04;
    });

    // 5. Customer flags subtle wave
    flags.forEach((f, idx) => {
      f.rotation.y = Math.sin(elapsed * 3.2 + idx) * 0.16;
    });

    // 6. Interactable pulse & click bounce
    this.world.interactables.forEach((entry) => {
      if (entry.id !== 'anomaly_A') {
        // Spring bounce decay
        if (Math.abs(entry.bounceVelocity) > 0.01 || Math.abs(entry.bounceScale - 1) > 0.002) {
          const force = -120 * (entry.bounceScale - 1);
          entry.bounceVelocity += (force - 12 * entry.bounceVelocity) * dt;
          entry.bounceScale += entry.bounceVelocity * dt;
          entry.group.scale.setScalar(
            THREE.MathUtils.clamp(entry.bounceScale, 0.75, 1.4),
          );
        }
      }

      // Pulse ring & emissive glow on active targets
      const ringMat = entry.ring.material as THREE.MeshBasicMaterial;
      if (ringMat.opacity > 0.05) {
        const pulse = 1 + Math.sin(elapsed * 3.8) * 0.07;
        entry.ring.scale.set(pulse, pulse, 1);
      }

      const isHovered = this.hoveredId === entry.id;
      const emissivePower = isHovered ? 0.32 : 0.06 + Math.sin(elapsed * 2.5) * 0.04;
      entry.emissiveTargets.forEach((mat) => {
        mat.emissive.setHex(
          entry.kind === 'anomaly' ? 0xef476f : 0xff6b35,
        );
        mat.emissiveIntensity =
          entry.kind === 'anomaly' &&
          this.progressState.phase === 'phase1'
            ? 0
            : emissivePower;
      });
    });

    // 7. Confetti particle update
    let confettiActive = false;
    for (let i = 0; i < this.confettiCount; i++) {
      const p = this.confettiParticles[i];
      if (p.life > 0) {
        confettiActive = true;
        p.life -= dt;
        p.vy -= 9.8 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.05) {
          p.y = 0.05;
          p.vy *= -0.35;
        }
        this.confettiPositions[i * 3] = p.x;
        this.confettiPositions[i * 3 + 1] = p.y;
        this.confettiPositions[i * 3 + 2] = p.z;
      } else {
        this.confettiPositions[i * 3 + 1] = -999;
      }
    }
    if (confettiActive) {
      this.confettiPoints.geometry.attributes.position.needsUpdate = true;
    }

    // 8. Smooth Camera Transition or Idle Float
    if (this.camTransitionActive) {
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.camTargetGoal.x,
        5.5,
        dt,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.camTargetGoal.y,
        5.5,
        dt,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.camTargetGoal.z,
        5.5,
        dt,
      );
      this.camera.zoom = THREE.MathUtils.damp(
        this.camera.zoom,
        this.camZoomGoal,
        5.5,
        dt,
      );
      this.camera.updateProjectionMatrix();

      if (
        this.controls.target.distanceTo(this.camTargetGoal) < 0.05 &&
        Math.abs(this.camera.zoom - this.camZoomGoal) < 0.01
      ) {
        this.camTransitionActive = false;
      }
    } else if (this.idleMode) {
      // Gentle isometric float before first user interaction
      _targetFocus.set(
        Math.sin(elapsed * 0.25) * 1.8,
        0.5,
        Math.cos(elapsed * 0.2) * 1.4,
      );
      this.controls.target.lerp(_targetFocus, 0.03);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);

    this.controls.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.confettiPoints.geometry.dispose();
    (this.confettiPoints.material as THREE.Material).dispose();
    this.renderer.dispose();

    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
    if (this.labelRenderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.labelRenderer.domElement);
    }
  }
}
