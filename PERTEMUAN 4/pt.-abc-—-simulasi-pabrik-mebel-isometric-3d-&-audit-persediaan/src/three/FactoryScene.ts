import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ZONES } from '../data/factoryData';
import { FlowStageId, InteractionMode, ZoneId } from '../types/factory';
import { createMaterialPalette } from './materials';
import {
  addContactShadow,
  createDehumidifierUnit,
  createDeliveryTruck,
  createEnclosedSupplyRack,
  createForkliftTrolley,
  createLumberRackModel,
  createSewingStation,
  createSofaFrameModel,
  createSofaModel,
  createTableSawMachine,
  createVarnishBooth,
  createWipCart,
  createZonePlaque,
  GeometryTracker,
} from './models';
import { createProceduralTextures } from './textures';

export interface SceneCallbacks {
  onSelectZone: (zoneId: Exclude<ZoneId, 'overview'>) => void;
  onHoverZone: (zoneId: Exclude<ZoneId, 'overview'> | null) => void;
}

interface AnimatedMover {
  mesh: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  flowId: Exclude<FlowStageId, 'all'>;
  progress: number;
  speed: number;
}

const OVERVIEW_CAM_POS = new THREE.Vector3(24, 24, 26);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.4, 0);
const OVERVIEW_ZOOM = 1.05;

// Pre-allocated scratch math helpers (Zero GC inside tick loop)
const _tmpPos = new THREE.Vector3();
const _tmpTangent = new THREE.Vector3();
const _tmpLook = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

export class FactorySceneEngine {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private destroyed = false;
  private clock = new THREE.Clock();

  private geos = new GeometryTracker();
  private textures: ReturnType<typeof createProceduralTextures>;
  private mats: ReturnType<typeof createMaterialPalette>;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private zoneHitboxes: THREE.Mesh[] = [];
  private zoneHighlightRings: Map<string, THREE.Mesh> = new Map();
  private flowTubes: Map<Exclude<FlowStageId, 'all'>, THREE.Mesh> = new Map();
  private movers: AnimatedMover[] = [];
  private sawBlades: THREE.Mesh[] = [];
  private auditBeacon: THREE.Group;

  // Dynamic simulation state controlled from React without recreating scene
  private activeZone: ZoneId = 'overview';
  private hoveredZone: Exclude<ZoneId, 'overview'> | null = null;
  private activeFlow: FlowStageId = 'all';
  private simSpeed = 1;
  private isTitleScreen = true;
  private interactionMode: InteractionMode = 'explore';
  private auditTargetZone: Exclude<ZoneId, 'overview'> | null = null;

  // Smooth camera transition targets
  private camGlideActive = false;
  private targetCamPos = OVERVIEW_CAM_POS.clone();
  private targetLookAt = OVERVIEW_TARGET.clone();
  private targetZoom = OVERVIEW_ZOOM;
  private frustumSize = 27;
  private lastHoverRaycast = 0;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const bgHex = 0xe8e4da;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.0085);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1);
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      200
    );
    this.camera.position.copy(OVERVIEW_CAM_POS);
    this.camera.zoom = OVERVIEW_ZOOM;
    this.camera.updateProjectionMatrix();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(OVERVIEW_TARGET);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2.25;
    this.controls.minPolarAngle = Math.PI / 7;
    this.controls.minZoom = 0.65;
    this.controls.maxZoom = 2.6;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener('start', () => {
      this.camGlideActive = false;
    });

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createMaterialPalette(this.textures, this.isSoftwareGl);

    this.setupLighting();
    this.buildEnvironmentAndFactoryFloor();
    this.buildZones();
    this.buildTransactionFlows();
    this.auditBeacon = this.createAuditBeacon();
    this.scene.add(this.auditBeacon);

    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x8a7e72, 0.72);
    hemi.position.set(0, 35, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    keyLight.position.set(22, 34, 18);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 95;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.55);
    rimLight.position.set(-22, 18, -20);
    this.scene.add(rimLight);
  }

  private buildEnvironmentAndFactoryFloor() {
    // Extensive outdoor concrete yard so factory sits naturally in environment
    const yard = new THREE.Mesh(this.geos.track(new THREE.PlaneGeometry(180, 180)), this.mats.yard);
    yard.rotation.x = -Math.PI / 2;
    yard.position.y = -0.06;
    yard.receiveShadow = true;
    this.scene.add(yard);

    // Access roads at Receiving (left-back) & Shipping (right-front)
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.88, metalness: 0.05 });
    const recRoad = new THREE.Mesh(this.geos.track(new THREE.PlaneGeometry(14, 52)), roadMat);
    recRoad.rotation.x = -Math.PI / 2;
    recRoad.position.set(-29, -0.04, 0);
    recRoad.receiveShadow = true;
    this.scene.add(recRoad);

    const shipRoad = new THREE.Mesh(this.geos.track(new THREE.PlaneGeometry(14, 52)), roadMat);
    shipRoad.rotation.x = -Math.PI / 2;
    shipRoad.position.set(29, -0.04, 0);
    shipRoad.receiveShadow = true;
    this.scene.add(shipRoad);

    // Main raised factory slab
    const slabBase = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(44.6, 0.24, 32.6)), this.mats.wallTrim);
    slabBase.position.set(0, -0.1, 0);
    slabBase.receiveShadow = true;
    this.scene.add(slabBase);

    const floorTop = new THREE.Mesh(this.geos.track(new THREE.PlaneGeometry(44, 32)), this.mats.floor);
    floorTop.rotation.x = -Math.PI / 2;
    floorTop.position.y = 0.025;
    floorTop.receiveShadow = true;
    this.scene.add(floorTop);

    // Cutaway industrial perimeter walls (back & partial sides so isometric view stays 100% open)
    const backWall = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(44.4, 3.8, 0.35)), this.mats.wallConcrete);
    backWall.position.set(0, 1.9, -16.1);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Low divider wall separating Raw Warehouse from Production Dept I (physical internal control)
    const rawDivider = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(0.28, 2.3, 10.2)), this.mats.wallConcrete);
    rawDivider.position.set(-7.8, 1.15, -10.8);
    rawDivider.castShadow = true;
    rawDivider.receiveShadow = true;
    this.scene.add(rawDivider);

    // Low divider wall separating Finished Goods Warehouse from Dept III (segregation of duties)
    const finDivider = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(0.28, 2.3, 9.6)), this.mats.wallConcrete);
    finDivider.position.set(5.75, 1.15, 11.2);
    finDivider.castShadow = true;
    finDivider.receiveShadow = true;
    this.scene.add(finDivider);

    // Separate Receiving Dock Arch (Left side: Gudang Bahan Baku)
    const recDockFrame = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(0.5, 3.4, 5.2)), this.mats.rackOrange);
    recDockFrame.position.set(-22.1, 1.7, -9);
    recDockFrame.castShadow = true;
    this.scene.add(recDockFrame);

    // Separate Shipping Dock Arch (Right side: Gudang Barang Jadi)
    const shipDockFrame = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(0.5, 3.4, 5.2)), this.mats.truckCabShipping);
    shipDockFrame.position.set(22.1, 1.7, 9);
    shipDockFrame.castShadow = true;
    this.scene.add(shipDockFrame);

    // Instanced perimeter landscaping trees around factory yard (> 20 instances using InstancedMesh)
    const treePositions: [number, number][] = [];
    for (let x = -38; x <= 38; x += 6.5) {
      treePositions.push([x, -23]);
      treePositions.push([x, 23]);
    }
    for (let z = -18; z <= 18; z += 7) {
      treePositions.push([-39, z]);
      treePositions.push([39, z]);
    }

    const trunkGeo = this.geos.track(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 8));
    const crownGeo = this.geos.track(new THREE.DodecahedronGeometry(1.15, 1));
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x4d7c4f, roughness: 0.85 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    trunks.castShadow = !this.isSoftwareGl;
    crowns.castShadow = !this.isSoftwareGl;

    const tintColor = new THREE.Color();
    treePositions.forEach(([tx, tz], i) => {
      const s = 0.85 + ((i * 37) % 30) / 100;
      _dummyObj.position.set(tx, 0.8 * s, tz);
      _dummyObj.scale.set(s, s, s);
      _dummyObj.rotation.y = i * 0.7;
      _dummyObj.updateMatrix();
      trunks.setMatrixAt(i, _dummyObj.matrix);

      _dummyObj.position.set(tx, 2.2 * s, tz);
      _dummyObj.scale.set(s, s * 1.15, s);
      _dummyObj.updateMatrix();
      crowns.setMatrixAt(i, _dummyObj.matrix);

      tintColor.setHSL(0.32 + ((i % 5) - 2) * 0.015, 0.34, 0.38 + (i % 3) * 0.04);
      crowns.setColorAt(i, tintColor);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks);
    this.scene.add(crowns);
  }

  private buildZones() {
    // 1. GUDANG BAHAN BAKU (-20.5..-8.5, -14.5..-2.5)
    const rawGroup = new THREE.Group();
    const rackJati = createLumberRackModel(this.mats, this.geos, this.mats.woodJati);
    rackJati.position.set(-16.5, 0.02, -12.2);
    rawGroup.add(rackJati);

    const rackMahoni = createLumberRackModel(this.mats, this.geos, this.mats.woodMahoni);
    rackMahoni.position.set(-11.4, 0.02, -12.2);
    rawGroup.add(rackMahoni);

    const dehumidifier = createDehumidifierUnit(this.mats, this.geos);
    dehumidifier.position.set(-19.2, 0.02, -12.2);
    rawGroup.add(dehumidifier);

    const enclosedRack = createEnclosedSupplyRack(this.mats, this.geos);
    enclosedRack.position.set(-13.8, 0.02, -6.2);
    rawGroup.add(enclosedRack);

    // Supplier Truck parked at Receiving Dock
    const supplierTruck = createDeliveryTruck(this.mats, this.geos, false);
    supplierTruck.position.set(-25.8, -0.02, -9.0);
    rawGroup.add(supplierTruck);

    // Receiving QC inspection table + incoming wood stack
    const qcDesk = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(1.5, 0.9, 0.9)), this.mats.steelDark);
    qcDesk.position.set(-19.5, 0.45, -6.4);
    qcDesk.castShadow = true;
    rawGroup.add(qcDesk);

    const rawSign = createZonePlaque(this.textures.zoneSigns.raw_warehouse, this.mats, this.geos);
    rawSign.position.set(-14.5, 0.02, -3.2);
    rawGroup.add(rawSign);
    this.scene.add(rawGroup);

    // 2. DEPARTEMEN I: PEMOTONGAN KAYU (-7.0..4.5, -14.5..-2.5)
    const dept1Group = new THREE.Group();
    const saw1 = createTableSawMachine(this.mats, this.geos);
    saw1.group.position.set(-3.4, 0.02, -10.4);
    dept1Group.add(saw1.group);
    this.sawBlades.push(saw1.blade);

    const saw2 = createTableSawMachine(this.mats, this.geos);
    saw2.group.position.set(1.2, 0.02, -10.4);
    saw2.group.rotation.y = Math.PI;
    dept1Group.add(saw2.group);
    this.sawBlades.push(saw2.blade);

    // Cut wood components pallet ready for Dept II
    const cutStack = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(2.1, 0.65, 1.3)), this.mats.woodPinus);
    cutStack.position.set(-1.1, 0.34, -5.8);
    cutStack.castShadow = true;
    dept1Group.add(cutStack);

    const dept1Sign = createZonePlaque(this.textures.zoneSigns.dept_1, this.mats, this.geos);
    dept1Sign.position.set(-1.2, 0.02, -3.2);
    dept1Group.add(dept1Sign);
    this.scene.add(dept1Group);

    // 3. DEPARTEMEN II: PERAKITAN & PENGHALUSAN (6.0..19.5, -14.5..-2.5)
    const dept2Group = new THREE.Group();
    // Assembly Jig Bench + raw wooden sofa frame
    const jigTable = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(3.2, 0.55, 1.8)), this.mats.steelDark);
    jigTable.position.set(9.4, 0.28, -10.2);
    jigTable.castShadow = true;
    dept2Group.add(jigTable);

    const rawFrameOnJig = createSofaFrameModel(this.mats, this.geos, false, 0.92);
    rawFrameOnJig.position.set(9.4, 0.56, -10.2);
    dept2Group.add(rawFrameOnJig);

    // Varnish Spray Booth
    const sprayBooth = createVarnishBooth(this.mats, this.geos);
    sprayBooth.position.set(15.6, 0.02, -10.4);
    dept2Group.add(sprayBooth);

    const dept2Sign = createZonePlaque(this.textures.zoneSigns.dept_2, this.mats, this.geos);
    dept2Sign.position.set(12.6, 0.02, -3.2);
    dept2Group.add(dept2Sign);
    this.scene.add(dept2Group);

    // 4. GUDANG WIP (BUFFER ZONE IN CENTER: -4.5..8.5, -1.8..2.8)
    const wipGroup = new THREE.Group();
    [-2.4, 0.8, 4.0].forEach((wx, idx) => {
      const cart = createWipCart(this.mats, this.geos, idx !== 0, 0.86);
      cart.position.set(wx, 0.02, 0.4);
      wipGroup.add(cart);
    });

    const wipSign = createZonePlaque(this.textures.zoneSigns.wip_warehouse, this.mats, this.geos);
    wipSign.position.set(7.2, 0.02, 0.5);
    wipSign.rotation.y = -Math.PI / 6;
    wipGroup.add(wipSign);
    this.scene.add(wipGroup);

    // 5. DEPARTEMEN III: PELAPISAN & JOK (-10.0..5.0, 3.5..14.5)
    const dept3Group = new THREE.Group();
    const sew1 = createSewingStation(this.mats, this.geos);
    sew1.position.set(-6.5, 0.02, 6.8);
    dept3Group.add(sew1);

    const sew2 = createSewingStation(this.mats, this.geos);
    sew2.position.set(-6.5, 0.02, 11.2);
    dept3Group.add(sew2);

    // Foam & Spring mounting bench + partially upholstered sofa
    const mountBench = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(2.8, 0.45, 1.5)), this.mats.steelDark);
    mountBench.position.set(-0.6, 0.24, 7.2);
    mountBench.castShadow = true;
    dept3Group.add(mountBench);

    const foamBlock = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(1.6, 0.35, 0.85)), this.mats.foamYellow);
    foamBlock.position.set(-0.6, 0.64, 7.2);
    foamBlock.castShadow = true;
    dept3Group.add(foamBlock);

    const newlyUpholstered = createSofaModel(this.mats.fabricTeal, this.mats.woodVarnished, this.mats, this.geos, false, 0.95);
    newlyUpholstered.position.set(1.2, 0.02, 11.4);
    dept3Group.add(newlyUpholstered);

    const dept3Sign = createZonePlaque(this.textures.zoneSigns.dept_3, this.mats, this.geos);
    dept3Sign.position.set(-2.6, 0.02, 13.8);
    dept3Group.add(dept3Sign);
    this.scene.add(dept3Group);

    // 6. GUDANG BARANG JADI (6.5..20.5, 3.5..14.5)
    const finGroup = new THREE.Group();
    const finSofas: Array<{ x: number; z: number; fab: THREE.Material; wrap: boolean }> = [
      { x: 9.2, z: 6.4, fab: this.mats.fabricTeal, wrap: true },
      { x: 12.6, z: 6.4, fab: this.mats.fabricTerracotta, wrap: true },
      { x: 16.0, z: 6.4, fab: this.mats.fabricCream, wrap: true },
      { x: 9.2, z: 10.6, fab: this.mats.fabricTerracotta, wrap: false },
      { x: 12.6, z: 10.6, fab: this.mats.fabricTeal, wrap: true },
      { x: 17.5, z: 10.6, fab: this.mats.fabricCream, wrap: true },
    ];
    finSofas.forEach((s) => {
      const sofa = createSofaModel(s.fab, this.mats.woodVarnished, this.mats, this.geos, s.wrap, 0.94);
      sofa.position.set(s.x, 0.02, s.z);
      finGroup.add(sofa);
    });

    // Final QC Podium
    const qcPodium = new THREE.Mesh(this.geos.track(new THREE.BoxGeometry(1.2, 1.05, 0.9)), this.mats.rackBlue);
    qcPodium.position.set(7.3, 0.52, 8.6);
    qcPodium.castShadow = true;
    finGroup.add(qcPodium);
    addContactShadow(finGroup, 1.5, 1.2, this.mats.contactShadow, this.geos);

    // Shipping Truck parked at separated Loading Dock
    const shippingTruck = createDeliveryTruck(this.mats, this.geos, true);
    shippingTruck.position.set(25.8, -0.02, 9.0);
    finGroup.add(shippingTruck);

    const finSign = createZonePlaque(this.textures.zoneSigns.finished_warehouse, this.mats, this.geos);
    finSign.position.set(13.5, 0.02, 13.8);
    finGroup.add(finSign);
    this.scene.add(finGroup);

    // Hitboxes (layer 1) & Zone Highlight Rings
    const zoneBoxes: Array<{ id: Exclude<ZoneId, 'overview'>; x: number; z: number; w: number; d: number; color: string }> = [
      { id: 'raw_warehouse', x: -14.5, z: -8.5, w: 12, d: 12, color: '#C86D3B' },
      { id: 'dept_1', x: -1.25, z: -8.5, w: 11.5, d: 12, color: '#D97706' },
      { id: 'dept_2', x: 12.75, z: -8.5, w: 13.5, d: 12, color: '#B45309' },
      { id: 'wip_warehouse', x: 2.0, z: 0.5, w: 13, d: 4.6, color: '#0284C7' },
      { id: 'dept_3', x: -2.5, z: 9.0, w: 15, d: 11, color: '#0F766E' },
      { id: 'finished_warehouse', x: 13.5, z: 9.0, w: 14, d: 11, color: '#15803D' },
    ];

    zoneBoxes.forEach((zb) => {
      const hitMesh = new THREE.Mesh(
        this.geos.track(new THREE.BoxGeometry(zb.w, 3.2, zb.d)),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.set(zb.x, 1.6, zb.z);
      hitMesh.layers.set(1);
      hitMesh.userData.zoneId = zb.id;
      this.scene.add(hitMesh);
      this.zoneHitboxes.push(hitMesh);

      const ringGeo = this.geos.track(new THREE.RingGeometry(0.1, 0.25, 4));
      // Build clean rectangular highlight frame on floor
      const frame = new THREE.Mesh(
        this.geos.track(new THREE.PlaneGeometry(zb.w - 0.15, zb.d - 0.15)),
        new THREE.MeshBasicMaterial({
          color: zb.color,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        })
      );
      ringGeo.dispose();
      frame.rotation.x = -Math.PI / 2;
      frame.position.set(zb.x, 0.045, zb.z);
      this.scene.add(frame);
      this.zoneHighlightRings.set(zb.id, frame);
    });
  }

  private buildTransactionFlows() {
    const flowDefs: Array<{
      id: Exclude<FlowStageId, 'all'>;
      color: number;
      points: THREE.Vector3[];
      cargo: 'wood' | 'fabric' | 'sofa' | 'wip';
      speed: number;
    }> = [
      {
        id: 'flow_receiving',
        color: 0xc86d3b,
        points: [
          new THREE.Vector3(-23.2, 0.14, -9.0),
          new THREE.Vector3(-19.5, 0.14, -9.0),
          new THREE.Vector3(-16.0, 0.14, -9.0),
        ],
        cargo: 'wood',
        speed: 0.22,
      },
      {
        id: 'flow_issuance',
        color: 0xd97706,
        points: [
          new THREE.Vector3(-12.5, 0.14, -8.5),
          new THREE.Vector3(-8.0, 0.14, -5.0),
          new THREE.Vector3(-4.0, 0.14, -8.0),
        ],
        cargo: 'wood',
        speed: 0.18,
      },
      {
        id: 'flow_transfer',
        color: 0x0284c7,
        points: [
          new THREE.Vector3(-1.2, 0.14, -8.2),
          new THREE.Vector3(6.0, 0.14, -8.2),
          new THREE.Vector3(12.5, 0.14, -7.2),
          new THREE.Vector3(12.5, 0.14, -1.8),
          new THREE.Vector3(2.0, 0.14, 0.4),
          new THREE.Vector3(-2.5, 0.14, 0.4),
          new THREE.Vector3(-2.5, 0.14, 5.8),
        ],
        cargo: 'wip',
        speed: 0.11,
      },
      {
        id: 'flow_completion',
        color: 0x0f766e,
        points: [
          new THREE.Vector3(1.5, 0.14, 9.0),
          new THREE.Vector3(6.2, 0.14, 9.0),
          new THREE.Vector3(10.5, 0.14, 8.8),
        ],
        cargo: 'sofa',
        speed: 0.2,
      },
      {
        id: 'flow_shipping',
        color: 0x15803d,
        points: [
          new THREE.Vector3(15.5, 0.14, 9.0),
          new THREE.Vector3(20.5, 0.14, 9.0),
          new THREE.Vector3(23.5, 0.14, 9.0),
        ],
        cargo: 'sofa',
        speed: 0.22,
      },
    ];

    flowDefs.forEach((def) => {
      const curve = new THREE.CatmullRomCurve3(def.points, false, 'catmullrom', 0.2);
      const tubeGeo = this.geos.track(new THREE.TubeGeometry(curve, 48, 0.11, 8, false));
      const tubeMat = new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.color,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        transparent: true,
        opacity: 0.78,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      this.scene.add(tubeMesh);
      this.flowTubes.set(def.id, tubeMesh);

      const moverMesh =
        def.cargo === 'wip'
          ? createWipCart(this.mats, this.geos, true, 0.58)
          : createForkliftTrolley(this.mats, this.geos, def.cargo);
      moverMesh.scale.multiplyScalar(0.82);
      this.scene.add(moverMesh);

      this.movers.push({
        mesh: moverMesh,
        curve,
        flowId: def.id,
        progress: Math.random(),
        speed: def.speed,
      });
    });

    // Secondary issuance mover: Fabrics from Raw Warehouse -> Dept III
    const fabricCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-13.8, 0.14, -5.2),
        new THREE.Vector3(-13.8, 0.14, 3.2),
        new THREE.Vector3(-8.5, 0.14, 7.0),
      ],
      false,
      'catmullrom',
      0.2
    );
    const fabTube = new THREE.Mesh(
      this.geos.track(new THREE.TubeGeometry(fabricCurve, 32, 0.09, 8, false)),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0xd97706,
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.72,
      })
    );
    this.scene.add(fabTube);
    const fabMover = createForkliftTrolley(this.mats, this.geos, 'fabric');
    fabMover.scale.multiplyScalar(0.82);
    this.scene.add(fabMover);
    this.movers.push({
      mesh: fabMover,
      curve: fabricCurve,
      flowId: 'flow_issuance',
      progress: 0.4,
      speed: 0.16,
    });
  }

  private createAuditBeacon(): THREE.Group {
    const group = new THREE.Group();
    const diamond = new THREE.Mesh(
      this.geos.track(new THREE.OctahedronGeometry(0.62, 0)),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    group.add(diamond);

    const ring = new THREE.Mesh(
      this.geos.track(new THREE.TorusGeometry(0.95, 0.06, 8, 28)),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    group.visible = false;
    return group;
  }

  public setSimulationState(params: {
    activeZone: ZoneId;
    activeFlow: FlowStageId;
    simSpeed: number;
    isTitleScreen: boolean;
    interactionMode: InteractionMode;
    auditTargetZone: Exclude<ZoneId, 'overview'> | null;
  }) {
    const zoneChanged = this.activeZone !== params.activeZone;
    this.activeZone = params.activeZone;
    this.activeFlow = params.activeFlow;
    this.simSpeed = params.simSpeed;
    this.isTitleScreen = params.isTitleScreen;
    this.interactionMode = params.interactionMode;
    this.auditTargetZone = params.auditTargetZone;

    if (zoneChanged && !params.isTitleScreen) {
      if (params.activeZone === 'overview') {
        this.targetCamPos.copy(OVERVIEW_CAM_POS);
        this.targetLookAt.copy(OVERVIEW_TARGET);
        this.targetZoom = OVERVIEW_ZOOM;
      } else {
        const z = ZONES.find((item) => item.id === params.activeZone);
        if (z) {
          this.targetCamPos.set(...z.cameraPos);
          this.targetLookAt.set(...z.cameraTarget);
          this.targetZoom = z.zoom;
        }
      }
      this.camGlideActive = true;
    }

    // Update flow tube visual emphasis
    this.flowTubes.forEach((tube, fId) => {
      const mat = tube.material as THREE.MeshStandardMaterial;
      if (this.activeFlow === 'all') {
        mat.opacity = 0.68;
        mat.emissiveIntensity = 0.32;
      } else if (this.activeFlow === fId) {
        mat.opacity = 0.96;
        mat.emissiveIntensity = 0.9;
      } else {
        mat.opacity = 0.15;
        mat.emissiveIntensity = 0.05;
      }
    });

    // Update audit beacon position
    if (params.interactionMode === 'audit' && params.auditTargetZone && !params.isTitleScreen) {
      const z = ZONES.find((item) => item.id === params.auditTargetZone);
      if (z) {
        this.auditBeacon.position.set(z.cameraTarget[0], 4.8, z.cameraTarget[2]);
        this.auditBeacon.visible = true;
      }
    } else {
      this.auditBeacon.visible = false;
    }
  }

  public focusZone(zoneId: ZoneId) {
    this.activeZone = zoneId;
    if (zoneId === 'overview') {
      this.targetCamPos.copy(OVERVIEW_CAM_POS);
      this.targetLookAt.copy(OVERVIEW_TARGET);
      this.targetZoom = OVERVIEW_ZOOM;
    } else {
      const z = ZONES.find((item) => item.id === zoneId);
      if (z) {
        this.targetCamPos.set(...z.cameraPos);
        this.targetLookAt.set(...z.cameraTarget);
        this.targetZoom = z.zoom;
      }
    }
    this.camGlideActive = true;
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerup', this.onPointerUp);
  }

  private onResize = () => {
    if (this.destroyed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    const aspect = w / h;
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isTitleScreen) return;
    const now = performance.now();
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.zoneHitboxes, false);
    const nextHover = hits.length > 0 ? (hits[0].object.userData.zoneId as Exclude<ZoneId, 'overview'>) : null;

    if (nextHover !== this.hoveredZone) {
      this.hoveredZone = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.callbacks.onHoverZone(nextHover);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.isTitleScreen) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Dragged camera, not a zone click

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.zoneHitboxes, false);
    if (hits.length > 0) {
      const zId = hits[0].object.userData.zoneId as Exclude<ZoneId, 'overview'>;
      this.callbacks.onSelectZone(zId);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) return;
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

  private startLoop() {
    const tick = () => {
      if (this.destroyed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      // Title screen gentle isometric turntable pan
      if (this.isTitleScreen) {
        const angle = elapsed * 0.14;
        const r = 32;
        this.camera.position.set(Math.cos(angle) * r, 23, Math.sin(angle) * r);
        this.controls.target.set(-3, 0.5, 0);
        this.camera.zoom = 1.02;
        this.camera.updateProjectionMatrix();
      } else if (this.camGlideActive) {
        const alpha = 1 - Math.exp(-6.5 * dt);
        this.camera.position.lerp(this.targetCamPos, alpha);
        this.controls.target.lerp(this.targetLookAt, alpha);
        this.camera.zoom = THREE.MathUtils.lerp(this.camera.zoom, this.targetZoom, alpha);
        this.camera.updateProjectionMatrix();

        if (
          this.camera.position.distanceToSquared(this.targetCamPos) < 0.01 &&
          Math.abs(this.camera.zoom - this.targetZoom) < 0.01
        ) {
          this.camGlideActive = false;
        }
      }

      this.controls.update();

      // Rotate saw blades
      for (let i = 0; i < this.sawBlades.length; i++) {
        this.sawBlades[i].rotation.x += dt * 14 * this.simSpeed;
      }

      // Animate physical flow movers along splines
      for (let i = 0; i < this.movers.length; i++) {
        const m = this.movers[i];
        const isFlowActive = this.activeFlow === 'all' || this.activeFlow === m.flowId;
        m.mesh.visible = isFlowActive;
        if (!isFlowActive) continue;

        m.progress = (m.progress + dt * m.speed * this.simSpeed) % 1;
        m.curve.getPointAt(m.progress, _tmpPos);
        m.curve.getTangentAt(m.progress, _tmpTangent);
        m.mesh.position.copy(_tmpPos);
        m.mesh.position.y = 0.03;
        _tmpLook.copy(_tmpPos).add(_tmpTangent);
        _tmpLook.y = 0.03;
        m.mesh.lookAt(_tmpLook);
      }

      // Highlight floor overlays for active or hovered zone
      this.zoneHighlightRings.forEach((ring, zId) => {
        const mat = ring.material as THREE.MeshBasicMaterial;
        const targetOpacity =
          this.activeZone === zId ? 0.22 : this.hoveredZone === zId ? 0.14 : 0.0;
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, 1 - Math.exp(-10 * dt));
      });

      // Float & rotate audit beacon
      if (this.auditBeacon.visible) {
        this.auditBeacon.rotation.y += dt * 2.2;
        this.auditBeacon.position.y = 4.7 + Math.sin(elapsed * 3.2) * 0.28;
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();
    this.geos.dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (el.parentElement === this.container) {
      this.container.removeChild(el);
    }
  }
}
