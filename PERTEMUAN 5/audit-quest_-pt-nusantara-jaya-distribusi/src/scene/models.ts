import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import type { TextureBundle } from './textures';

export interface AnimatedHandles {
  truckGroup: THREE.Group;
  truckWheels: THREE.Mesh[];
  truckCab: THREE.Group;
  truckCargo: THREE.Group;
  forkliftGroup: THREE.Group;
  forkliftWheels: THREE.Mesh[];
  forkliftCarriage: THREE.Group;
  conveyorBoxes: THREE.Group[];
  conveyorBeltTex: THREE.CanvasTexture;
  workers: {
    group: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    phaseOffset: number;
  }[];
  flags: THREE.Mesh[];
}

export interface InteractableEntry {
  id: string; // e.g., 'occurrence', 'anomaly_A', etc.
  kind: 'assertion' | 'anomaly';
  group: THREE.Group;
  hitbox: THREE.Mesh;
  ring: THREE.Mesh;
  labelObj: CSS2DObject;
  labelEl: HTMLDivElement;
  baseScale: number;
  bounceVelocity: number;
  bounceScale: number;
  emissiveTargets: THREE.MeshStandardMaterial[];
}

export interface WorldBuildResult {
  animated: AnimatedHandles;
  interactables: InteractableEntry[];
  dispose: () => void;
}

// Helper: create CSS2D label
function makeCSS2DLabel(
  text: string,
  extraClass = '',
): { obj: CSS2DObject; el: HTMLDivElement } {
  const div = document.createElement('div');
  div.className = `audit-label-3d ${extraClass}`.trim();
  div.textContent = text;
  const obj = new CSS2DObject(div);
  return { obj, el: div };
}

// Helper: soft radial contact shadow plane
function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.Texture,
  width: number,
  depth: number,
  opacity = 0.45,
) {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.position.y = 0.025;
  parent.add(shadow);
  return shadow;
}

// Helper: composite low-poly worker / staff NPC (head, cap/hair, torso, leftArm, rightArm, legs)
function createCompositeCharacter(
  shirtColor: number,
  pantsColor: number,
  skinColor: number,
  hatColor: number | null,
  shadowTex: THREE.Texture,
) {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.72,
    metalness: 0.02,
    flatShading: true,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.78,
    metalness: 0.05,
    flatShading: true,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.85,
    metalness: 0.05,
    flatShading: true,
  });

  // Legs (2)
  const legGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.55, 8);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.14, 0.275, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.14, 0.275, 0);
  rightLeg.castShadow = true;

  // Torso (capsule)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.38, 4, 8),
    shirtMat,
  );
  torso.position.set(0, 0.85, 0);
  torso.castShadow = true;

  // Head (sphere)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), skinMat);
  head.position.set(0, 1.38, 0);
  head.castShadow = true;

  // Hat or Hair accent
  const headAccentMat = new THREE.MeshStandardMaterial({
    color: hatColor ?? 0x1e293b,
    roughness: 0.5,
    metalness: 0.1,
    flatShading: true,
  });
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.23, 0.12, 10),
    headAccentMat,
  );
  cap.position.set(0, 1.54, 0);
  if (hatColor !== null) {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.04, 0.18),
      headAccentMat,
    );
    visor.position.set(0, 1.49, 0.18);
    group.add(visor);
  }

  // Arms pivoted at shoulder
  const armGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.48, 8);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 1.06, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, shirtMat);
  leftArmMesh.position.set(0, -0.2, 0);
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 1.06, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, shirtMat);
  rightArmMesh.position.set(0, -0.2, 0);
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);

  group.add(leftLeg, rightLeg, torso, head, cap, leftArm, rightArm);
  addContactShadow(group, shadowTex, 0.95, 0.95, 0.35);

  return { group, leftArm, rightArm };
}

// Helper: composite desk with monitor, keyboard, and legs
function createOfficeDesk(
  deskMat: THREE.Material,
  legMat: THREE.Material,
  screenMat: THREE.Material,
) {
  const desk = new THREE.Group();

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.25), deskMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;

  const legGeo = new THREE.BoxGeometry(0.1, 0.76, 0.1);
  const offsets: [number, number][] = [
    [-1.02, -0.5],
    [1.02, -0.5],
    [-1.02, 0.5],
    [1.02, 0.5],
  ];
  offsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    desk.add(leg);
  });

  // Monitor stand + bezel + screen
  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.22, 0.14),
    legMat,
  );
  stand.position.set(-0.4, 0.95, -0.32);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.48, 0.06),
    legMat,
  );
  bezel.position.set(-0.4, 1.22, -0.32);
  bezel.castShadow = true;

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.4),
    screenMat,
  );
  screen.position.set(-0.4, 1.22, -0.288);

  const keyboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.03, 0.16),
    legMat,
  );
  keyboard.position.set(-0.4, 0.855, 0.05);

  desk.add(top, stand, bezel, screen, keyboard);
  return desk;
}

// Helper: create an interactive audit prop with glowing ring, hitbox & CSS2D tooltip
function createInteractableWrapper(
  id: string,
  kind: 'assertion' | 'anomaly',
  labelText: string,
  worldPos: [number, number, number],
  hitboxSize: [number, number, number],
  ringRadius: number,
  buildVisual: (emissives: THREE.MeshStandardMaterial[]) => THREE.Group,
): InteractableEntry {
  const root = new THREE.Group();
  root.position.set(worldPos[0], worldPos[1], worldPos[2]);

  const emissiveTargets: THREE.MeshStandardMaterial[] = [];
  const visualGroup = buildVisual(emissiveTargets);
  root.add(visualGroup);

  const ringColor = kind === 'assertion' ? 0xff6b35 : 0xef476f;
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: kind === 'assertion' ? 0.85 : 0.0, // Anomaly rings activate in Phase 2
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius * 0.78, ringRadius, 28),
    ringMat,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  // Invisible raycast hitbox on Layer 1
  const hitboxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(hitboxSize[0], hitboxSize[1], hitboxSize[2]),
    hitboxMat,
  );
  hitbox.position.y = hitboxSize[1] * 0.45;
  hitbox.layers.set(1);
  hitbox.userData.interactableId = id;
  root.add(hitbox);

  const { obj: labelObj, el: labelEl } = makeCSS2DLabel(
    labelText,
    kind === 'anomaly' ? 'anomaly-tag' : '',
  );
  labelObj.position.set(0, hitboxSize[1] + 0.55, 0);
  labelObj.visible = false;
  root.add(labelObj);

  return {
    id,
    kind,
    group: root,
    hitbox,
    ring,
    labelObj,
    labelEl,
    baseScale: 1,
    bounceVelocity: 0,
    bounceScale: 1,
    emissiveTargets,
  };
}

export function buildAuditWorld(
  scene: THREE.Scene,
  textures: TextureBundle,
): WorldBuildResult {
  const interactables: InteractableEntry[] = [];
  const flags: THREE.Mesh[] = [];

  // Shared PBR Materials
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.groundGrid,
    roughness: 0.92,
    metalness: 0.0,
  });
  const officeSlabMat = new THREE.MeshStandardMaterial({
    color: 0xeef6f9,
    roughness: 0.72,
    metalness: 0.04,
    flatShading: true,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x004e89,
    roughness: 0.42,
    metalness: 0.18,
    flatShading: true,
  });
  const wallWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.76,
    metalness: 0.02,
    flatShading: true,
  });
  const deskMat = new THREE.MeshStandardMaterial({
    color: 0xa8dadc,
    roughness: 0.48,
    metalness: 0.08,
    flatShading: true,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.3,
    metalness: 0.78,
    flatShading: true,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.5,
    roughness: 0.18,
    metalness: 0.15,
  });
  const warehouseBlueMat = new THREE.MeshStandardMaterial({
    color: 0x457b9d,
    roughness: 0.5,
    metalness: 0.25,
    flatShading: true,
  });
  const cardboardMat = new THREE.MeshStandardMaterial({
    color: 0x8b5e3c,
    roughness: 0.88,
    metalness: 0.0,
    flatShading: true,
  });
  const medBoxMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.65,
    metalness: 0.04,
    flatShading: true,
  });

  // ------------------------------------------------------------------
  // 0. EXTENDED CAMPUS GROUND (prevents floating box in empty void)
  // ------------------------------------------------------------------
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({
      color: 0xdcecc9,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  const campusFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    floorMat,
  );
  campusFloor.rotation.x = -Math.PI / 2;
  campusFloor.position.y = 0;
  campusFloor.receiveShadow = true;
  scene.add(campusFloor);

  // ------------------------------------------------------------------
  // 1. GEDUNG KANTOR PUSAT (Kiri Atas: x: -11, z: -10)
  // ------------------------------------------------------------------
  const officeGroup = new THREE.Group();
  const officeSlab = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.24, 11),
    officeSlabMat,
  );
  officeSlab.position.set(-11, 0.12, -10);
  officeSlab.receiveShadow = true;
  officeGroup.add(officeSlab);

  // Open-isometric cutaway walls (Back & Left walls + Navy roof fascia)
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 3.6, 0.35),
    wallWhiteMat,
  );
  backWall.position.set(-11, 1.92, -15.32);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 3.6, 11),
    wallWhiteMat,
  );
  leftWall.position.set(-17.82, 1.92, -10);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  // Navy roof trim (#004E89)
  const roofTrimBack = new THREE.Mesh(
    new THREE.BoxGeometry(14.4, 0.45, 0.65),
    navyMat,
  );
  roofTrimBack.position.set(-11, 3.85, -15.32);
  roofTrimBack.castShadow = true;

  const roofTrimLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.45, 11.4),
    navyMat,
  );
  roofTrimLeft.position.set(-17.82, 3.85, -10);
  roofTrimLeft.castShadow = true;

  // Main Corporate Signboard on roof
  const mainSignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.15, 0.16),
    new THREE.MeshStandardMaterial({
      map: textures.signTextures.officeMain,
      roughness: 0.4,
      metalness: 0.1,
    }),
  );
  mainSignBoard.position.set(-11, 4.65, -15.2);
  mainSignBoard.castShadow = true;

  // Glass partition inside office
  const glassWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.2, 5.4),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      metalness: 0.2,
    }),
  );
  glassWall.position.set(-9.6, 1.34, -12.4);

  // Zone label
  const { obj: officeZoneLabel } = makeCSS2DLabel(
    'Kantor Pusat NJD',
    'zone-sign',
  );
  officeZoneLabel.position.set(-11, 5.65, -15.2);
  officeGroup.add(
    backWall,
    leftWall,
    roofTrimBack,
    roofTrimLeft,
    mainSignBoard,
    glassWall,
    officeZoneLabel,
  );

  // 3 Desks: Sales Order, Credit Approval, Accounting
  const salesDesk = createOfficeDesk(deskMat, steelMat, screenMat);
  salesDesk.position.set(-15.0, 0.24, -12.0);
  officeGroup.add(salesDesk);

  const creditDesk = createOfficeDesk(deskMat, steelMat, screenMat);
  creditDesk.position.set(-7.6, 0.24, -11.4);
  // "CREDIT LIMIT" sign on Credit desk
  const creditBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.65, 0.1),
    new THREE.MeshStandardMaterial({
      map: textures.signTextures.creditLimit,
      roughness: 0.4,
      metalness: 0.1,
    }),
  );
  creditBoard.position.set(-7.6, 1.9, -12.05);
  creditBoard.castShadow = true;
  officeGroup.add(creditDesk, creditBoard);

  const accountingDesk = createOfficeDesk(deskMat, steelMat, screenMat);
  accountingDesk.position.set(-12.2, 0.24, -7.8);
  const accountingDesk2 = createOfficeDesk(deskMat, steelMat, screenMat);
  accountingDesk2.position.set(-9.2, 0.24, -7.8);
  officeGroup.add(accountingDesk, accountingDesk2);

  // 3 Office Staff NPCs (distinct dept uniforms)
  const staffSales = createCompositeCharacter(
    0xff6b35,
    0x1e293b,
    0xf1c27d,
    null,
    textures.contactShadow,
  );
  staffSales.group.position.set(-15.0, 0.24, -10.8);
  staffSales.group.rotation.y = Math.PI;

  const staffCredit = createCompositeCharacter(
    0xffd166,
    0x334155,
    0xe0ac69,
    null,
    textures.contactShadow,
  );
  staffCredit.group.position.set(-7.2, 0.24, -10.2);
  staffCredit.group.rotation.y = Math.PI;

  const staffAccounting = createCompositeCharacter(
    0x004e89,
    0x1e293b,
    0xf1c27d,
    null,
    textures.contactShadow,
  );
  staffAccounting.group.position.set(-12.2, 0.24, -6.6);
  staffAccounting.group.rotation.y = Math.PI;

  officeGroup.add(staffSales.group, staffCredit.group, staffAccounting.group);
  scene.add(officeGroup);

  // ------------------------------------------------------------------
  // 2. DEPARTEMEN GUDANG / LOGISTIK (Kanan Atas: x: 9.5, z: -10)
  // ------------------------------------------------------------------
  const warehouseGroup = new THREE.Group();
  const whSlab = new THREE.Mesh(
    new THREE.BoxGeometry(15, 0.24, 11.5),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.84,
      metalness: 0.08,
      flatShading: true,
    }),
  );
  whSlab.position.set(9.5, 0.12, -10);
  whSlab.receiveShadow = true;
  warehouseGroup.add(whSlab);

  // Warehouse back & right walls + blue steel columns
  const whBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(15, 4.0, 0.35),
    warehouseBlueMat,
  );
  whBackWall.position.set(9.5, 2.12, -15.55);
  whBackWall.castShadow = true;
  whBackWall.receiveShadow = true;

  const whRightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 4.0, 11.5),
    warehouseBlueMat,
  );
  whRightWall.position.set(16.82, 2.12, -10);
  whRightWall.castShadow = true;
  whRightWall.receiveShadow = true;

  // Loading dock shutter door on front-right edge
  const dockDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.2, 0.32),
    steelMat,
  );
  dockDoorFrame.position.set(10.0, 1.72, -4.35);
  const dockDoorOpen = new THREE.Mesh(
    new THREE.BoxGeometry(3.7, 0.65, 0.38),
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.45,
      metalness: 0.3,
      flatShading: true,
    }),
  );
  dockDoorOpen.position.set(10.0, 2.9, -4.35);

  const { obj: whZoneLabel } = makeCSS2DLabel(
    'Gudang & Logistik',
    'zone-sign',
  );
  whZoneLabel.position.set(9.5, 4.8, -15.4);
  warehouseGroup.add(whBackWall, whRightWall, dockDoorFrame, dockDoorOpen, whZoneLabel);

  // 3 Multi-tier Racks ("Ventilator ICU", "Alat Medis", "Reagen Lab")
  const rackConfigs = [
    { x: 5.5, z: -12.6, tex: textures.signTextures.rackVentilator, boxColor: 0x06d6a0 },
    { x: 10.0, z: -12.6, tex: textures.signTextures.rackAlkes, boxColor: 0x457b9d },
    { x: 14.2, z: -12.6, tex: textures.signTextures.rackReagen, boxColor: 0xff6b35 },
  ];

  rackConfigs.forEach((rc) => {
    const rack = new THREE.Group();
    rack.position.set(rc.x, 0.24, rc.z);

    const postGeo = new THREE.BoxGeometry(0.12, 3.1, 0.12);
    [
      [-1.3, -0.6],
      [1.3, -0.6],
      [-1.3, 0.6],
      [1.3, 0.6],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, steelMat);
      post.position.set(px, 1.55, pz);
      post.castShadow = true;
      rack.add(post);
    });

    [0.85, 2.0].forEach((sy) => {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.08, 1.35),
        warehouseBlueMat,
      );
      shelf.position.y = sy;
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      rack.add(shelf);

      // Boxes on shelf
      for (let bx = -0.8; bx <= 0.8; bx += 0.8) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.66, 0.56, 0.82),
          new THREE.MeshStandardMaterial({
            color: bx === 0 ? rc.boxColor : 0x8b5e3c,
            roughness: 0.78,
            metalness: 0.05,
            flatShading: true,
          }),
        );
        box.position.set(bx, sy + 0.32, 0);
        box.castShadow = true;
        rack.add(box);
      }
    });

    // Signboard on top of rack
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.65, 0.1),
      new THREE.MeshStandardMaterial({ map: rc.tex, roughness: 0.45 }),
    );
    sign.position.set(0, 3.3, 0.58);
    rack.add(sign);

    warehouseGroup.add(rack);
  });

  // Logistics desk inside warehouse
  const whDesk = createOfficeDesk(deskMat, steelMat, screenMat);
  whDesk.position.set(7.2, 0.24, -7.2);
  warehouseGroup.add(whDesk);

  // Composite Animated Forklift (#FFD166)
  const forkliftGroup = new THREE.Group();
  forkliftGroup.position.set(13.2, 0.24, -8.5);
  const flYellowMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    roughness: 0.42,
    metalness: 0.22,
    flatShading: true,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });

  const flBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.68, 1.75),
    flYellowMat,
  );
  flBody.position.set(0, 0.5, 0);
  flBody.castShadow = true;

  const flCage = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.95, 1.05),
    steelMat,
  );
  flCage.position.set(0, 1.25, -0.15);

  const flMast = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.9, 0.14),
    steelMat,
  );
  flMast.position.set(0, 1.15, 0.95);
  flMast.castShadow = true;

  const forkliftCarriage = new THREE.Group();
  forkliftCarriage.position.set(0, 0.32, 1.05);
  const fork1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.06, 0.85),
    steelMat,
  );
  fork1.position.set(-0.26, 0, 0.42);
  const fork2 = fork1.clone();
  fork2.position.x = 0.26;
  const flPallet = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.48, 0.85),
    cardboardMat,
  );
  flPallet.position.set(0, 0.28, 0.45);
  flPallet.castShadow = true;
  forkliftCarriage.add(fork1, fork2, flPallet);

  const flWheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.2, 12);
  flWheelGeo.rotateZ(Math.PI / 2);
  const forkliftWheels: THREE.Mesh[] = [];
  [
    [-0.65, 0.24, 0.55],
    [0.65, 0.24, 0.55],
    [-0.65, 0.24, -0.58],
    [0.65, 0.24, -0.58],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(flWheelGeo, tireMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    forkliftWheels.push(w);
    forkliftGroup.add(w);
  });

  forkliftGroup.add(flBody, flCage, flMast, forkliftCarriage);
  addContactShadow(forkliftGroup, textures.contactShadow, 2.1, 2.6, 0.42);
  warehouseGroup.add(forkliftGroup);
  scene.add(warehouseGroup);

  // ------------------------------------------------------------------
  // 3. AREA PENGIRIMAN / LOADING DOCK & TRUK #E63946 (Tengah Kanan)
  // ------------------------------------------------------------------
  const dockGroup = new THREE.Group();
  const dockPlatform = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 0.35, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.85,
      metalness: 0.08,
      flatShading: true,
    }),
  );
  dockPlatform.position.set(10.0, 0.175, -2.5);
  dockPlatform.receiveShadow = true;
  dockGroup.add(dockPlatform);

  // Pallet stacks at loading dock (#8B5E3C)
  [
    [7.8, -2.2],
    [8.9, -2.2],
    [12.2, -2.2],
  ].forEach(([px, pz]) => {
    const palletBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.14, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.9 }),
    );
    palletBase.position.set(px, 0.42, pz);
    const cargo = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.72, 0.84),
      cardboardMat,
    );
    cargo.position.set(px, 0.85, pz);
    cargo.castShadow = true;
    dockGroup.add(palletBase, cargo);
  });

  const { obj: dockZoneLabel } = makeCSS2DLabel('Loading Dock', 'zone-sign');
  dockZoneLabel.position.set(10.0, 2.3, -2.5);
  dockGroup.add(dockZoneLabel);
  scene.add(dockGroup);

  // Composite Delivery Truck (#E63946) — also Anomaly A interactable!
  const truckWheels: THREE.Mesh[] = [];
  const truckCab = new THREE.Group();
  const truckCargo = new THREE.Group();

  const anomalyAEntry = createInteractableWrapper(
    'anomaly_A',
    'anomaly',
    'Truk INV-2023-8890 (PT Medika Farma)',
    [10.0, 0, 1.5],
    [2.8, 3.0, 5.4],
    2.6,
    (emissives) => {
      const truck = new THREE.Group();

      const redPaintMat = new THREE.MeshStandardMaterial({
        color: 0xe63946,
        roughness: 0.36,
        metalness: 0.25,
        flatShading: true,
      });
      emissives.push(redPaintMat);

      const whiteCargoMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.48,
        metalness: 0.12,
        flatShading: true,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.12,
        metalness: 0.6,
      });

      // Chassis frame
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.28, 4.7),
        steelMat,
      );
      chassis.position.set(0, 0.48, 0);
      chassis.castShadow = true;

      // Cab (front +Z direction)
      const cabBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, 1.45, 1.45),
        redPaintMat,
      );
      cabBody.position.set(0, 1.25, 1.52);
      cabBody.castShadow = true;

      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 0.62, 0.08),
        glassMat,
      );
      windshield.position.set(0, 1.45, 2.24);

      const bumper = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 0.26, 0.24),
        steelMat,
      );
      bumper.position.set(0, 0.56, 2.28);

      const headlightMat = new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xffd166,
        emissiveIntensity: 0.6,
      });
      const hlLeft = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.18, 0.08),
        headlightMat,
      );
      hlLeft.position.set(-0.68, 0.8, 2.25);
      const hlRight = hlLeft.clone();
      hlRight.position.x = 0.68;

      truckCab.add(cabBody, windshield, bumper, hlLeft, hlRight);

      // Cargo box
      const boxMain = new THREE.Mesh(
        new THREE.BoxGeometry(2.12, 1.95, 3.05),
        whiteCargoMat,
      );
      boxMain.position.set(0, 1.56, -0.78);
      boxMain.castShadow = true;

      const boxRoofStripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.16, 0.22, 3.09),
        redPaintMat,
      );
      boxRoofStripe.position.set(0, 2.48, -0.78);

      const logoSide = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 1.1),
        new THREE.MeshStandardMaterial({
          map: textures.signTextures.truckLogo,
          roughness: 0.4,
        }),
      );
      logoSide.position.set(-1.07, 1.56, -0.78);
      logoSide.rotation.y = -Math.PI / 2;

      const logoSideR = logoSide.clone();
      logoSideR.position.x = 1.07;
      logoSideR.rotation.y = Math.PI / 2;

      truckCargo.add(boxMain, boxRoofStripe, logoSide, logoSideR);

      // 6 wheels
      const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.28, 10);
      hubGeo.rotateZ(Math.PI / 2);
      const hubMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.3,
        metalness: 0.7,
      });

      [
        [-1.02, 1.45],
        [1.02, 1.45],
        [-1.02, -0.45],
        [1.02, -0.45],
        [-1.02, -1.55],
        [1.02, -1.55],
      ].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.38, wz);
        w.castShadow = true;
        const hub = new THREE.Mesh(hubGeo, hubMat);
        w.add(hub);
        truckWheels.push(w);
        truck.add(w);
      });

      truck.add(chassis, truckCab, truckCargo);
      addContactShadow(truck, textures.contactShadow, 2.9, 5.5, 0.48);
      return truck;
    },
  );
  scene.add(anomalyAEntry.group);
  interactables.push(anomalyAEntry);

  // ------------------------------------------------------------------
  // 4. AREA PRODUKSI / PACKING (Tengah Bawah: x: -6.5, z: 8)
  // ------------------------------------------------------------------
  const prodGroup = new THREE.Group();
  const prodSlab = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.2, 8.2),
    new THREE.MeshStandardMaterial({
      color: 0xe8eef2,
      roughness: 0.8,
      metalness: 0.05,
      flatShading: true,
    }),
  );
  prodSlab.position.set(-6.5, 0.1, 8.0);
  prodSlab.receiveShadow = true;
  prodGroup.add(prodSlab);

  // Conveyor Belt assembly
  const conveyorBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.72, 6.2),
    steelMat,
  );
  conveyorBase.position.set(-8.2, 0.56, 8.0);
  conveyorBase.castShadow = true;

  const conveyorBelt = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.08, 6.0),
    new THREE.MeshStandardMaterial({
      map: textures.conveyorBelt,
      roughness: 0.72,
      metalness: 0.1,
    }),
  );
  conveyorBelt.position.set(-8.2, 0.96, 8.0);
  conveyorBelt.receiveShadow = true;
  prodGroup.add(conveyorBase, conveyorBelt);

  // Moving boxes on conveyor
  const conveyorBoxes: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const cBoxGroup = new THREE.Group();
    const cBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.52, 0.68),
      i % 2 === 0 ? cardboardMat : medBoxMat,
    );
    cBox.castShadow = true;
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.04, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.5 }),
    );
    tape.position.y = 0.25;
    cBoxGroup.add(cBox, tape);
    cBoxGroup.position.set(-8.2, 1.26, 5.5 + i * 1.6);
    conveyorBoxes.push(cBoxGroup);
    prodGroup.add(cBoxGroup);
  }

  // Packing desk + ERP computer + Invoice printer
  const packDesk = createOfficeDesk(deskMat, steelMat, screenMat);
  packDesk.position.set(-4.0, 0.2, 7.6);
  packDesk.rotation.y = -Math.PI / 2;

  const printerBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.35, 0.55),
    wallWhiteMat,
  );
  printerBody.position.set(-3.8, 1.15, 8.4);
  printerBody.castShadow = true;
  const printedSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 0.38),
    medBoxMat,
  );
  printedSheet.position.set(-3.55, 1.08, 8.4);
  prodGroup.add(packDesk, printerBody, printedSheet);

  // 3 Animated Production Workers lifting/placing boxes
  const workers: AnimatedHandles['workers'] = [];
  const workerPositions: [number, number, number, number][] = [
    [-6.9, 0.2, 6.2, -Math.PI / 2],
    [-6.9, 0.2, 8.2, -Math.PI / 2],
    [-6.9, 0.2, 10.0, -Math.PI / 2],
  ];
  workerPositions.forEach(([wx, wy, wz, rotY], idx) => {
    const w = createCompositeCharacter(
      idx === 1 ? 0x06d6a0 : 0x457b9d,
      0x1e293b,
      0xe0ac69,
      0xffd166,
      textures.contactShadow,
    );
    w.group.position.set(wx, wy, wz);
    w.group.rotation.y = rotY;
    // Small box held between hands
    const heldBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.32, 0.36),
      cardboardMat,
    );
    heldBox.position.set(0.32, -0.32, 0.22);
    w.leftArm.add(heldBox);

    workers.push({
      group: w.group,
      leftArm: w.leftArm,
      rightArm: w.rightArm,
      phaseOffset: idx * 1.4,
    });
    prodGroup.add(w.group);
  });

  const { obj: prodZoneLabel } = makeCSS2DLabel(
    'Area Produksi & Packing',
    'zone-sign',
  );
  prodZoneLabel.position.set(-6.5, 2.8, 5.2);
  prodGroup.add(prodZoneLabel);
  scene.add(prodGroup);

  // ------------------------------------------------------------------
  // 5. ZONA PELANGGAN (Kanan Bawah: x: 10.5, z: 12.5)
  // ------------------------------------------------------------------
  const custGroup = new THREE.Group();
  const customers = [
    {
      name: 'RS Citra Medika',
      x: 5.5,
      z: 13.8,
      color: 0x457b9d,
      tex: textures.signTextures.rsCitra,
      flagColor: 0xef476f,
    },
    {
      name: 'PT Medika Farma Utama',
      x: 10.6,
      z: 13.8,
      color: 0x6a4c93,
      tex: textures.signTextures.ptMedika,
      flagColor: 0xffd166,
    },
    {
      name: 'Klinik Utama Sehat',
      x: 15.6,
      z: 13.8,
      color: 0x06d6a0,
      tex: textures.signTextures.klinikSehat,
      flagColor: 0xff6b35,
    },
  ];

  customers.forEach((c) => {
    const bldg = new THREE.Group();
    bldg.position.set(c.x, 0, c.z);

    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.22, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 }),
    );
    basePlinth.position.y = 0.11;
    basePlinth.receiveShadow = true;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 2.35, 3.0),
      new THREE.MeshStandardMaterial({
        color: c.color,
        roughness: 0.55,
        metalness: 0.12,
        flatShading: true,
      }),
    );
    body.position.y = 1.4;
    body.castShadow = true;
    body.receiveShadow = true;

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.28, 3.3),
      navyMat,
    );
    roof.position.y = 2.7;
    roof.castShadow = true;

    // Glass entrance + windows
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.25, 0.12),
      screenMat,
    );
    door.position.set(0, 0.84, -1.5);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.72, 0.14),
      new THREE.MeshStandardMaterial({ map: c.tex, roughness: 0.4 }),
    );
    sign.position.set(0, 2.2, -1.55);
    sign.rotation.y = Math.PI;

    // Rooftop flagpole & waving pennant
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.4, 8),
      steelMat,
    );
    pole.position.set(1.1, 3.5, 0.8);

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.45, 0.04),
      new THREE.MeshStandardMaterial({
        color: c.flagColor,
        roughness: 0.65,
        flatShading: true,
      }),
    );
    flag.position.set(1.52, 3.92, 0.8);
    flags.push(flag);

    const { obj: custLabel } = makeCSS2DLabel(c.name, 'zone-sign');
    custLabel.position.set(0, 4.5, 0);

    bldg.add(basePlinth, body, roof, door, sign, pole, flag, custLabel);
    addContactShadow(bldg, textures.contactShadow, 4.4, 4.2, 0.38);
    custGroup.add(bldg);
  });
  scene.add(custGroup);

  // ------------------------------------------------------------------
  // 6. JALAN PENGHUBUNG (#9E9E9E + marka putih) & INSTANCED POHON
  // ------------------------------------------------------------------
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x9e9e9e,
    roughness: 0.88,
    metalness: 0.02,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.85,
  });
  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Main North-South Road (from dock z=-3 to z=18)
  const mainRoadNS = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 22), roadMat);
  mainRoadNS.position.set(10.0, 0.03, 7.5);
  mainRoadNS.receiveShadow = true;
  scene.add(mainRoadNS);

  // East-West connector road (x=-14 to x=16 at z=1.5)
  const crossRoadEW = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.06, 3.2),
    roadMat,
  );
  crossRoadEW.position.set(-1.5, 0.028, 1.5);
  crossRoadEW.receiveShadow = true;
  scene.add(crossRoadEW);

  // Customer frontage road (z=9.8)
  const custRoadEW = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.06, 3.0),
    roadMat,
  );
  custRoadEW.position.set(10.5, 0.029, 9.8);
  custRoadEW.receiveShadow = true;
  scene.add(custRoadEW);

  // Sidewalk curbs along main road
  const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 22), sidewalkMat);
  curbL.position.set(7.6, 0.05, 7.5);
  const curbR = curbL.clone();
  curbR.position.x = 12.4;
  scene.add(curbL, curbR);

  // White dashed lane markings
  for (let z = -2; z <= 17; z += 2.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.1), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(10.0, 0.065, z);
    scene.add(dash);
  }
  for (let x = -13; x <= 7; x += 2.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.2), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.065, 1.5);
    scene.add(dash);
  }

  // Instanced Low-Poly Trees (24 trees around perimeter)
  const treeCoords: [number, number][] = [
    [-19, -15],
    [-19, -7],
    [-19, 1],
    [-19, 9],
    [-19, 16],
    [-12, 16],
    [-4, 16],
    [2, 16],
    [19, -15],
    [19, -7],
    [19, 1],
    [19, 9],
    [19, 16],
    [-14, -18],
    [-5, -18],
    [3, -18],
    [12, -18],
    [-1, -7],
    [-1, -12],
    [-15, 5],
    [-15, 12],
    [1, 6],
    [1, 11],
    [15, 4],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.15, 7);
  trunkGeo.translate(0, 0.575, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7c4d2b,
    roughness: 0.9,
    flatShading: true,
  });

  const cone1Geo = new THREE.ConeGeometry(0.95, 1.65, 7);
  cone1Geo.translate(0, 1.75, 0);
  const cone2Geo = new THREE.ConeGeometry(0.72, 1.35, 7);
  cone2Geo.translate(0, 2.55, 0);
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x38a169,
    roughness: 0.82,
    flatShading: true,
  });

  const treeCount = treeCoords.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const cone1Inst = new THREE.InstancedMesh(cone1Geo, foliageMat, treeCount);
  const cone2Inst = new THREE.InstancedMesh(cone2Geo, foliageMat, treeCount);
  trunkInst.castShadow = true;
  cone1Inst.castShadow = true;
  cone2Inst.castShadow = true;

  const dummy = new THREE.Object3D();
  const colorScratch = new THREE.Color();
  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.88 + ((i * 37) % 10) * 0.028; // deterministic ±15%
    dummy.position.set(tx, 0, tz);
    dummy.rotation.y = (i * 1.1) % (Math.PI * 2);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    cone1Inst.setMatrixAt(i, dummy.matrix);
    cone2Inst.setMatrixAt(i, dummy.matrix);

    colorScratch.setHex(i % 2 === 0 ? 0x2f9e66 : 0x48bb78);
    cone1Inst.setColorAt(i, colorScratch);
    cone2Inst.setColorAt(i, colorScratch);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  cone1Inst.instanceMatrix.needsUpdate = true;
  cone2Inst.instanceMatrix.needsUpdate = true;
  if (cone1Inst.instanceColor) cone1Inst.instanceColor.needsUpdate = true;
  if (cone2Inst.instanceColor) cone2Inst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  cone1Inst.computeBoundingSphere();
  cone2Inst.computeBoundingSphere();
  scene.add(trunkInst, cone1Inst, cone2Inst);

  // ------------------------------------------------------------------
  // 7. INTERACTABLES: 7 ASERSI ARENS + 2 REMAINING ANOMALIES (B & C)
  // ------------------------------------------------------------------

  // Helper to build an upright standing document board / ledger / stack
  const makeDocStand = (
    tex: THREE.Texture,
    accentHex: number,
    emissives: THREE.MeshStandardMaterial[],
    w = 0.88,
    h = 1.05,
  ) => {
    const g = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.45,
      metalness: 0.15,
      flatShading: true,
    });
    emissives.push(baseMat);

    const stand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.12, 0.42), baseMat);
    stand.position.y = 0.06;

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.08),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.45,
        metalness: 0.02,
      }),
    );
    board.position.y = h * 0.5 + 0.1;
    board.rotation.x = -0.18;
    board.castShadow = true;

    const badge = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8),
      baseMat,
    );
    badge.position.set(w * 0.42, h + 0.05, 0);

    g.add(stand, board, badge);
    return g;
  };

  // ASERSI 1: OCCURRENCE -> Faktur INV-2023-8890 di meja Accounting
  const as1 = createInteractableWrapper(
    'occurrence',
    'assertion',
    '1. Occurrence: Faktur INV-2023-8890',
    [-12.6, 0.85, -7.2],
    [1.3, 1.4, 1.2],
    0.85,
    (em) => makeDocStand(textures.signTextures.invoice8890, 0xff6b35, em, 0.85, 1.0),
  );

  // ASERSI 2: COMPLETENESS -> Surat Jalan BOL-2023-0412 di Gudang
  const as2 = createInteractableWrapper(
    'completeness',
    'assertion',
    '2. Completeness: Surat Jalan BOL-2023-0412',
    [6.8, 0.85, -7.2],
    [1.3, 1.4, 1.2],
    0.85,
    (em) => makeDocStand(textures.signTextures.bol0412, 0x06d6a0, em, 0.85, 1.0),
  );

  // ASERSI 3: ACCURACY -> Papan Master Price List di Dinding Kantor
  const as3 = createInteractableWrapper(
    'accuracy',
    'assertion',
    '3. Accuracy: Master Price List',
    [-11.8, 1.7, -14.8],
    [1.7, 1.7, 0.9],
    1.0,
    (em) => makeDocStand(textures.signTextures.priceList, 0x004e89, em, 1.25, 1.45),
  );

  // ASERSI 4: POSTING -> Buku Besar AR Subledger di Meja Accounting
  const as4 = createInteractableWrapper(
    'posting',
    'assertion',
    '4. Posting: Buku Besar AR Subledger',
    [-13.4, 0.85, -8.3],
    [1.3, 1.4, 1.2],
    0.85,
    (em) => {
      const g = makeDocStand(textures.signTextures.subledger, 0x457b9d, em, 0.88, 0.95);
      // Add stacked ledger books beside it
      const bookMat = new THREE.MeshStandardMaterial({
        color: 0x004e89,
        roughness: 0.65,
        flatShading: true,
      });
      em.push(bookMat);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.48), bookMat);
      b1.position.set(-0.2, 0.14, 0.25);
      g.add(b1);
      return g;
    },
  );

  // ASERSI 5: CLASSIFICATION -> Chart of Accounts (COA)
  const as5 = createInteractableWrapper(
    'classification',
    'assertion',
    '5. Classification: Chart of Accounts',
    [-9.0, 0.85, -7.2],
    [1.3, 1.4, 1.2],
    0.85,
    (em) => makeDocStand(textures.signTextures.coa, 0x457b9d, em, 0.85, 1.0),
  );

  // ASERSI 6: CUTOFF -> Kalender Dinding 31 Des 2023
  const as6 = createInteractableWrapper(
    'cutoff',
    'assertion',
    '6. Cutoff: Kalender 31 Des 2023',
    [-7.0, 1.75, -14.8],
    [1.5, 1.5, 0.9],
    0.95,
    (em) => makeDocStand(textures.signTextures.calendar, 0xef476f, em, 1.15, 1.25),
  );

  // ASERSI 7: PRESENTATION -> Dokumen CALK
  const as7 = createInteractableWrapper(
    'presentation',
    'assertion',
    '7. Presentation: Laporan & CALK',
    [-10.4, 0.85, -8.3],
    [1.3, 1.4, 1.2],
    0.85,
    (em) => makeDocStand(textures.signTextures.calk, 0x004e89, em, 0.85, 1.0),
  );

  // ANOMALI B: RS CITRA MEDIKA -> Berkas BOL Unbilled di Gudang
  const anomB = createInteractableWrapper(
    'anomaly_B',
    'anomaly',
    'Anomali B: BOL Unbilled (RS Citra Medika)',
    [11.6, 0.24, -7.2],
    [1.6, 1.7, 1.6],
    1.15,
    (em) => {
      const g = new THREE.Group();
      const crateMat = new THREE.MeshStandardMaterial({
        color: 0x06d6a0,
        roughness: 0.55,
        metalness: 0.1,
        flatShading: true,
      });
      em.push(crateMat);
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 1.2), cardboardMat);
      pallet.position.y = 0.08;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), crateMat);
      crate.position.y = 0.54;
      crate.castShadow = true;
      const doc = makeDocStand(textures.signTextures.bol0412, 0xef476f, em, 0.78, 0.92);
      doc.position.y = 0.92;
      g.add(pallet, crate, doc);
      return g;
    },
  );

  // ANOMALI C: KLINIK UTAMA SEHAT -> Form Credit Override CR-2023-12-09 di Meja Kredit
  const anomC = createInteractableWrapper(
    'anomaly_C',
    'anomaly',
    'Anomali C: Credit Override (Klinik Sehat)',
    [-8.1, 0.85, -10.8],
    [1.3, 1.5, 1.3],
    0.9,
    (em) => makeDocStand(textures.signTextures.creditOverride, 0xef476f, em, 0.88, 1.05),
  );

  [as1, as2, as3, as4, as5, as6, as7, anomB, anomC].forEach((entry) => {
    scene.add(entry.group);
    interactables.push(entry);
  });

  return {
    animated: {
      truckGroup: anomalyAEntry.group,
      truckWheels,
      truckCab,
      truckCargo,
      forkliftGroup,
      forkliftWheels,
      forkliftCarriage,
      conveyorBoxes,
      conveyorBeltTex: textures.conveyorBelt,
      workers,
      flags,
    },
    interactables,
    dispose: () => {
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
    },
  };
}
