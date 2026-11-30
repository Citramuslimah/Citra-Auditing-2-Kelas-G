import * as THREE from 'three';
import { MaterialPalette } from './materials';

export class GeometryTracker {
  private geos: THREE.BufferGeometry[] = [];
  public track<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }
  public dispose() {
    this.geos.forEach((g) => g.dispose());
    this.geos = [];
  }
}

export function addContactShadow(
  parent: THREE.Group,
  width: number,
  depth: number,
  mat: THREE.MeshBasicMaterial,
  geos: GeometryTracker
) {
  const shadow = new THREE.Mesh(geos.track(new THREE.PlaneGeometry(width, depth)), mat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  parent.add(shadow);
}

/**
 * 10-part composite 3-seater sofa (legs, plinth, base deck, 2 armrests, 3 seat cushions, 3 back cushions, optional protective wrap)
 */
export function createSofaModel(
  fabricMat: THREE.Material,
  woodMat: THREE.Material,
  mats: MaterialPalette,
  geos: GeometryTracker,
  wrapped = false,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();

  const legGeo = geos.track(new THREE.CylinderGeometry(0.05, 0.032, 0.22, 10));
  const legPositions: [number, number][] = [
    [-0.95, -0.36],
    [0.95, -0.36],
    [-0.95, 0.36],
    [0.95, 0.36],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.11, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Wooden plinth base
  const plinth = new THREE.Mesh(geos.track(new THREE.BoxGeometry(2.1, 0.1, 0.88)), woodMat);
  plinth.position.set(0, 0.27, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Upholstered lower deck
  const deck = new THREE.Mesh(geos.track(new THREE.BoxGeometry(2.04, 0.16, 0.84)), fabricMat);
  deck.position.set(0, 0.4, 0.02);
  deck.castShadow = true;
  group.add(deck);

  // Armrests (left & right)
  const armGeo = geos.track(new THREE.BoxGeometry(0.24, 0.44, 0.88));
  [-0.94, 0.94].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, fabricMat);
    arm.position.set(ax, 0.54, 0);
    arm.castShadow = true;
    arm.receiveShadow = true;
    group.add(arm);
  });

  // 3 Seat cushions
  const seatGeo = geos.track(new THREE.BoxGeometry(0.54, 0.14, 0.68));
  [-0.56, 0, 0.56].forEach((cx) => {
    const cushion = new THREE.Mesh(seatGeo, fabricMat);
    cushion.position.set(cx, 0.54, 0.08);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    group.add(cushion);
  });

  // Back frame + 3 backrest pillows
  const backFrame = new THREE.Mesh(geos.track(new THREE.BoxGeometry(2.1, 0.62, 0.18)), fabricMat);
  backFrame.position.set(0, 0.68, -0.35);
  backFrame.castShadow = true;
  group.add(backFrame);

  const backPillowGeo = geos.track(new THREE.BoxGeometry(0.54, 0.42, 0.16));
  [-0.56, 0, 0.56].forEach((px) => {
    const pillow = new THREE.Mesh(backPillowGeo, fabricMat);
    pillow.position.set(px, 0.74, -0.2);
    pillow.rotation.x = -0.14;
    pillow.castShadow = true;
    group.add(pillow);
  });

  if (wrapped) {
    const wrap = new THREE.Mesh(geos.track(new THREE.BoxGeometry(2.2, 1.05, 1.0)), mats.wrapPlastic);
    wrap.position.set(0, 0.55, 0);
    wrap.renderOrder = 4;
    group.add(wrap);
  }

  addContactShadow(group, 2.5, 1.3, mats.contactShadow, geos);
  group.scale.setScalar(scale);
  return group;
}

/**
 * 9-part exposed wooden sofa frame (for Dept II Assembly, WIP Warehouse, and Dept III)
 */
export function createSofaFrameModel(
  mats: MaterialPalette,
  geos: GeometryTracker,
  varnished = false,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();
  const wood = varnished ? mats.woodVarnished : mats.woodJati;

  // 4 Legs
  const legGeo = geos.track(new THREE.BoxGeometry(0.08, 0.35, 0.08));
  [
    [-0.9, -0.35],
    [0.9, -0.35],
    [-0.9, 0.35],
    [0.9, 0.35],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, wood);
    leg.position.set(lx, 0.175, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Perimeter rails
  const frontRail = new THREE.Mesh(geos.track(new THREE.BoxGeometry(1.88, 0.1, 0.07)), wood);
  frontRail.position.set(0, 0.36, 0.35);
  frontRail.castShadow = true;
  group.add(frontRail);

  const backRail = new THREE.Mesh(geos.track(new THREE.BoxGeometry(1.88, 0.1, 0.07)), wood);
  backRail.position.set(0, 0.36, -0.35);
  backRail.castShadow = true;
  group.add(backRail);

  // Seat cross slats
  const slatGeo = geos.track(new THREE.BoxGeometry(0.07, 0.04, 0.68));
  [-0.6, -0.2, 0.2, 0.6].forEach((sx) => {
    const slat = new THREE.Mesh(slatGeo, wood);
    slat.position.set(sx, 0.38, 0);
    group.add(slat);
  });

  // Backrest posts & top rail
  const postGeo = geos.track(new THREE.BoxGeometry(0.07, 0.56, 0.07));
  [-0.9, 0, 0.9].forEach((px) => {
    const post = new THREE.Mesh(postGeo, wood);
    post.position.set(px, 0.66, -0.35);
    post.castShadow = true;
    group.add(post);
  });
  const topRail = new THREE.Mesh(geos.track(new THREE.BoxGeometry(1.9, 0.08, 0.07)), wood);
  topRail.position.set(0, 0.92, -0.35);
  topRail.castShadow = true;
  group.add(topRail);

  // Armrest top bars
  const armBarGeo = geos.track(new THREE.BoxGeometry(0.08, 0.08, 0.74));
  [-0.9, 0.9].forEach((ax) => {
    const bar = new THREE.Mesh(armBarGeo, wood);
    bar.position.set(ax, 0.62, 0);
    bar.castShadow = true;
    group.add(bar);
  });

  addContactShadow(group, 2.2, 1.1, mats.contactShadow, geos);
  group.scale.setScalar(scale);
  return group;
}

/**
 * 10-part Industrial Lumber Rack with stacked Jati/Mahoni/Pinus boards
 */
export function createLumberRackModel(
  mats: MaterialPalette,
  geos: GeometryTracker,
  woodMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // 4 Steel upright posts
  const postGeo = geos.track(new THREE.BoxGeometry(0.12, 3.1, 0.12));
  [
    [-1.7, -0.65],
    [1.7, -0.65],
    [-1.7, 0.65],
    [1.7, 0.65],
  ].forEach(([x, z]) => {
    const post = new THREE.Mesh(postGeo, mats.rackBlue);
    post.position.set(x, 1.55, z);
    post.castShadow = true;
    group.add(post);
  });

  // 3 Shelf levels with orange crossbeams + timber board bundles
  const beamGeo = geos.track(new THREE.BoxGeometry(3.52, 0.09, 0.09));
  const plankGeo = geos.track(new THREE.BoxGeometry(3.15, 0.16, 0.32));
  [0.4, 1.45, 2.5].forEach((y, levelIdx) => {
    [-0.65, 0.65].forEach((z) => {
      const beam = new THREE.Mesh(beamGeo, mats.rackOrange);
      beam.position.set(0, y, z);
      group.add(beam);
    });

    // Stack planks on each level
    for (let row = 0; row < 2; row++) {
      [-0.32, 0.04, 0.38].forEach((pz, idx) => {
        if (levelIdx === 2 && row === 1 && idx === 2) return;
        const plank = new THREE.Mesh(plankGeo, woodMat);
        plank.position.set((idx - 1) * 0.04, y + 0.13 + row * 0.18, pz);
        plank.castShadow = true;
        plank.receiveShadow = true;
        group.add(plank);
      });
    }
  });

  addContactShadow(group, 4.0, 1.8, mats.contactShadow, geos);
  return group;
}

/**
 * 5-part Moisture Control Dehumidifier Unit for Raw Wood Storage
 */
export function createDehumidifierUnit(mats: MaterialPalette, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.9, 1.5, 0.7)), mats.steelBrushed);
  body.position.set(0, 0.75, 0);
  body.castShadow = true;
  group.add(body);

  const vent = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.64, 0.55, 0.05)), mats.steelDark);
  vent.position.set(0, 0.55, 0.36);
  group.add(vent);

  const displayPanel = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.45, 0.22, 0.05)),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.2 })
  );
  displayPanel.position.set(0, 1.18, 0.36);
  group.add(displayPanel);

  const pipe = new THREE.Mesh(geos.track(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 12)), mats.rackOrange);
  pipe.position.set(0.22, 1.9, 0);
  group.add(pipe);

  addContactShadow(group, 1.2, 1.0, mats.contactShadow, geos);
  return group;
}

/**
 * 9-part Enclosed Dust-Protected Rack for Fabrics, Foam, Springs & Varnish
 */
export function createEnclosedSupplyRack(mats: MaterialPalette, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();

  // Outer dust-shielded cabinet frame (back + top + sides)
  const back = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.8, 2.8, 0.1)), mats.cabinetDoor);
  back.position.set(0, 1.4, -0.7);
  back.castShadow = true;
  group.add(back);

  const topRoof = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.9, 0.1, 1.5)), mats.cabinetDoor);
  topRoof.position.set(0, 2.82, 0);
  topRoof.castShadow = true;
  group.add(topRoof);

  const sideGeo = geos.track(new THREE.BoxGeometry(0.1, 2.8, 1.45));
  [-1.9, 1.9].forEach((sx) => {
    const side = new THREE.Mesh(sideGeo, mats.cabinetDoor);
    side.position.set(sx, 1.4, 0);
    side.castShadow = true;
    group.add(side);
  });

  // Shelves
  const shelfGeo = geos.track(new THREE.BoxGeometry(3.7, 0.07, 1.35));
  [0.2, 1.15, 2.05].forEach((sy) => {
    const shelf = new THREE.Mesh(shelfGeo, mats.steelDark);
    shelf.position.set(0, sy, 0);
    group.add(shelf);
  });

  // Bottom shelf: Varnish drums & Coil Spring crates
  const drumGeo = geos.track(new THREE.CylinderGeometry(0.24, 0.24, 0.65, 16));
  [-1.35, -0.78].forEach((dx) => {
    const drum = new THREE.Mesh(drumGeo, mats.varnishDrum);
    drum.position.set(dx, 0.56, 0.05);
    drum.castShadow = true;
    group.add(drum);
  });

  const springCrate = new THREE.Mesh(geos.track(new THREE.BoxGeometry(1.1, 0.52, 0.9)), mats.woodPinus);
  springCrate.position.set(0.65, 0.5, 0.05);
  springCrate.castShadow = true;
  group.add(springCrate);

  // Middle shelf: Yellow Foam blocks
  const foamGeo = geos.track(new THREE.BoxGeometry(0.95, 0.45, 0.9));
  [-1.1, 0, 1.1].forEach((fx) => {
    const foam = new THREE.Mesh(foamGeo, mats.foamYellow);
    foam.position.set(fx, 1.41, 0.05);
    foam.castShadow = true;
    group.add(foam);
  });

  // Top shelf: Rolled Fabrics (Teal, Terracotta, Cream)
  const rollGeo = geos.track(new THREE.CylinderGeometry(0.18, 0.18, 1.05, 16));
  const fabricMats = [mats.fabricTeal, mats.fabricTerracotta, mats.fabricCream, mats.fabricTeal, mats.fabricTerracotta];
  fabricMats.forEach((fm, idx) => {
    const roll = new THREE.Mesh(rollGeo, fm);
    roll.rotation.x = Math.PI / 2;
    roll.position.set(-1.3 + idx * 0.62, 2.28, 0.05);
    roll.castShadow = true;
    group.add(roll);
  });

  // Protective glass front doors (half-open/visible interior)
  const glassPane = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.65, 2.55, 0.04)), mats.glassWindow);
  glassPane.position.set(0, 1.5, 0.68);
  glassPane.renderOrder = 3;
  group.add(glassPane);

  addContactShadow(group, 4.2, 1.9, mats.contactShadow, geos);
  return group;
}

/**
 * 8-part Woodworking Table Saw & Dust Extraction (Dept I)
 */
export function createTableSawMachine(mats: MaterialPalette, geos: GeometryTracker): { group: THREE.Group; blade: THREE.Mesh } {
  const group = new THREE.Group();

  const cabinet = new THREE.Mesh(geos.track(new THREE.BoxGeometry(1.5, 0.85, 1.3)), mats.steelDark);
  cabinet.position.set(0, 0.425, 0);
  cabinet.castShadow = true;
  group.add(cabinet);

  const tableTop = new THREE.Mesh(geos.track(new THREE.BoxGeometry(2.3, 0.08, 1.6)), mats.steelBrushed);
  tableTop.position.set(0, 0.89, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  group.add(tableTop);

  const fence = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.12, 0.16, 1.55)), mats.rackOrange);
  fence.position.set(0.55, 1.01, 0);
  fence.castShadow = true;
  group.add(fence);

  const blade = new THREE.Mesh(geos.track(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 24)), mats.steelBrushed);
  blade.rotation.z = Math.PI / 2;
  blade.position.set(-0.05, 1.03, 0);
  group.add(blade);

  const guard = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.1, 0.14, 0.5)), mats.safetyYellow);
  guard.position.set(-0.05, 1.18, 0);
  group.add(guard);

  // Dust extraction duct
  const duct = new THREE.Mesh(geos.track(new THREE.CylinderGeometry(0.11, 0.11, 1.8, 12)), mats.steelBrushed);
  duct.position.set(-0.95, 1.35, -0.45);
  duct.castShadow = true;
  group.add(duct);

  // Timber plank on table
  const plank = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.32, 0.08, 1.3)), mats.woodJati);
  plank.position.set(0.25, 0.97, 0.05);
  plank.castShadow = true;
  group.add(plank);

  addContactShadow(group, 2.6, 1.9, mats.contactShadow, geos);
  return { group, blade };
}

/**
 * 7-part Ventilated Varnishing Spray Booth (Dept II)
 */
export function createVarnishBooth(mats: MaterialPalette, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();

  const floorPad = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.2, 0.08, 2.5)), mats.steelDark);
  floorPad.position.set(0, 0.04, 0);
  floorPad.receiveShadow = true;
  group.add(floorPad);

  const backWall = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.2, 2.6, 0.12)), mats.wallConcrete);
  backWall.position.set(0, 1.34, -1.2);
  backWall.castShadow = true;
  group.add(backWall);

  const sideGeo = geos.track(new THREE.BoxGeometry(0.12, 2.6, 2.5));
  [-1.54, 1.54].forEach((sx) => {
    const side = new THREE.Mesh(sideGeo, mats.wallConcrete);
    side.position.set(sx, 1.34, 0);
    side.castShadow = true;
    group.add(side);
  });

  const hood = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.2, 0.25, 2.5)), mats.steelDark);
  hood.position.set(0, 2.7, 0);
  hood.castShadow = true;
  group.add(hood);

  const exhaustPipe = new THREE.Mesh(geos.track(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16)), mats.steelBrushed);
  exhaustPipe.position.set(0, 3.2, -0.5);
  exhaustPipe.castShadow = true;
  group.add(exhaustPipe);

  // Varnished sofa frame inside booth
  const frameInside = createSofaFrameModel(mats, geos, true, 0.92);
  frameInside.position.set(0, 0.08, 0.1);
  group.add(frameInside);

  addContactShadow(group, 3.5, 2.8, mats.contactShadow, geos);
  return group;
}

/**
 * 7-part Industrial Upholstery Sewing & Fabric Cutting Station (Dept III)
 */
export function createSewingStation(mats: MaterialPalette, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();

  const legGeo = geos.track(new THREE.BoxGeometry(0.08, 0.78, 0.08));
  [
    [-1.0, -0.45],
    [1.0, -0.45],
    [-1.0, 0.45],
    [1.0, 0.45],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.steelDark);
    leg.position.set(lx, 0.39, lz);
    group.add(leg);
  });

  const table = new THREE.Mesh(geos.track(new THREE.BoxGeometry(2.3, 0.07, 1.1)), mats.woodPinus);
  table.position.set(0, 0.81, 0);
  table.castShadow = true;
  table.receiveShadow = true;
  group.add(table);

  // Sewing machine body
  const basePlate = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.65, 0.06, 0.3)), mats.steelBrushed);
  basePlate.position.set(-0.4, 0.87, -0.1);
  group.add(basePlate);

  const arm = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.55, 0.32, 0.16)), mats.truckWhite);
  arm.position.set(-0.35, 1.06, -0.1);
  arm.castShadow = true;
  group.add(arm);

  const head = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.16, 0.22, 0.16)), mats.truckWhite);
  head.position.set(-0.6, 0.99, -0.1);
  group.add(head);

  // Draped fabric roll on right side of table
  const fabricBolt = new THREE.Mesh(geos.track(new THREE.CylinderGeometry(0.16, 0.16, 0.85, 16)), mats.fabricTeal);
  fabricBolt.rotation.x = Math.PI / 2;
  fabricBolt.position.set(0.55, 1.0, 0);
  fabricBolt.castShadow = true;
  group.add(fabricBolt);

  addContactShadow(group, 2.5, 1.4, mats.contactShadow, geos);
  return group;
}

/**
 * 8-part Rolling WIP Cart holding a semi-finished sofa frame
 */
export function createWipCart(mats: MaterialPalette, geos: GeometryTracker, varnished = true, scale = 0.85): THREE.Group {
  const group = new THREE.Group();

  const wheelGeo = geos.track(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12));
  [
    [-0.95, -0.45],
    [0.95, -0.45],
    [-0.95, 0.45],
    [0.95, 0.45],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, mats.tireRubber);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.09, wz);
    group.add(w);
  });

  const bed = new THREE.Mesh(geos.track(new THREE.BoxGeometry(2.2, 0.08, 1.1)), mats.rackBlue);
  bed.position.set(0, 0.22, 0);
  bed.castShadow = true;
  group.add(bed);

  const handle = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.06, 0.9, 1.05)), mats.steelBrushed);
  handle.position.set(-1.07, 0.68, 0);
  group.add(handle);

  const wipTag = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.04, 0.26, 0.36)),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
  );
  wipTag.position.set(-1.11, 0.92, 0);
  group.add(wipTag);

  const frame = createSofaFrameModel(mats, geos, varnished, 0.88);
  frame.position.set(0.08, 0.26, 0);
  group.add(frame);

  addContactShadow(group, 2.5, 1.4, mats.contactShadow, geos);
  group.scale.setScalar(scale);
  return group;
}

/**
 * 10-part Delivery Box Truck (Supplier Receiving or Customer Shipping)
 */
export function createDeliveryTruck(mats: MaterialPalette, geos: GeometryTracker, isShipping: boolean): THREE.Group {
  const group = new THREE.Group();
  const cabMat = isShipping ? mats.truckCabShipping : mats.truckCabReceiving;

  // Cargo box
  const cargo = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.8, 2.1, 2.1)), mats.truckWhite);
  cargo.position.set(-0.7, 1.45, 0);
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  group.add(cargo);

  // Accent stripe along cargo box
  const stripe = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.82, 0.24, 2.12)), cabMat);
  stripe.position.set(-0.7, 1.45, 0);
  group.add(stripe);

  // Cab
  const cab = new THREE.Mesh(geos.track(new THREE.BoxGeometry(1.4, 1.65, 1.98)), cabMat);
  cab.position.set(1.95, 1.22, 0);
  cab.castShadow = true;
  group.add(cab);

  // Windshield
  const windshield = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.08, 0.65, 1.72)), mats.glassWindow);
  windshield.position.set(2.64, 1.5, 0);
  group.add(windshield);

  // Chassis & Bumper
  const chassis = new THREE.Mesh(geos.track(new THREE.BoxGeometry(5.1, 0.22, 1.6)), mats.steelDark);
  chassis.position.set(0.05, 0.42, 0);
  group.add(chassis);

  // 4 Wheels
  const wheelGeo = geos.track(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 18));
  [
    [-1.7, -1.0],
    [-1.7, 1.0],
    [1.8, -1.0],
    [1.8, 1.0],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, mats.tireRubber);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.36, wz);
    wheel.castShadow = true;
    group.add(wheel);
  });

  addContactShadow(group, 5.8, 2.7, mats.contactShadow, geos);
  return group;
}

/**
 * 8-part Electric Warehouse Forklift / Material Mover
 */
export function createForkliftTrolley(mats: MaterialPalette, geos: GeometryTracker, cargoType: 'wood' | 'fabric' | 'sofa'): THREE.Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(geos.track(new THREE.BoxGeometry(1.15, 0.58, 0.85)), mats.safetyYellow);
  body.position.set(-0.2, 0.42, 0);
  body.castShadow = true;
  group.add(body);

  const mast = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.12, 1.35, 0.72)), mats.steelDark);
  mast.position.set(0.42, 0.8, 0);
  mast.castShadow = true;
  group.add(mast);

  const roof = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.95, 0.07, 0.8)), mats.steelDark);
  roof.position.set(-0.15, 1.48, 0);
  group.add(roof);

  const forkGeo = geos.track(new THREE.BoxGeometry(0.95, 0.05, 0.12));
  [-0.22, 0.22].forEach((fz) => {
    const fork = new THREE.Mesh(forkGeo, mats.steelBrushed);
    fork.position.set(0.92, 0.22, fz);
    group.add(fork);
  });

  // Wheels
  const wGeo = geos.track(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14));
  [
    [-0.55, -0.44],
    [-0.55, 0.44],
    [0.25, -0.44],
    [0.25, 0.44],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wGeo, mats.tireRubber);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.18, wz);
    group.add(w);
  });

  // Cargo on pallet
  const pallet = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.95, 0.08, 0.85)), mats.woodPinus);
  pallet.position.set(0.95, 0.29, 0);
  group.add(pallet);

  if (cargoType === 'wood') {
    const planks = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.9, 0.34, 0.72)), mats.woodJati);
    planks.position.set(0.95, 0.5, 0);
    planks.castShadow = true;
    group.add(planks);
  } else if (cargoType === 'fabric') {
    const roll = new THREE.Mesh(geos.track(new THREE.CylinderGeometry(0.18, 0.18, 0.8, 14)), mats.fabricTeal);
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0.95, 0.5, 0);
    roll.castShadow = true;
    group.add(roll);
  } else {
    const box = new THREE.Mesh(geos.track(new THREE.BoxGeometry(0.88, 0.52, 0.74)), mats.fabricTerracotta);
    box.position.set(0.95, 0.58, 0);
    box.castShadow = true;
    group.add(box);
  }

  addContactShadow(group, 2.2, 1.3, mats.contactShadow, geos);
  return group;
}

/**
 * Architectural Zone Sign Plaque mounted on short steel stanchion
 */
export function createZonePlaque(
  signTex: THREE.CanvasTexture,
  mats: MaterialPalette,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();

  const post = new THREE.Mesh(geos.track(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 10)), mats.steelDark);
  post.position.set(0, 0.35, 0);
  group.add(post);

  const boardBack = new THREE.Mesh(geos.track(new THREE.BoxGeometry(3.8, 0.98, 0.08)), mats.steelDark);
  boardBack.position.set(0, 0.76, 0);
  boardBack.rotation.x = -Math.PI / 5;
  boardBack.castShadow = true;
  group.add(boardBack);

  const faceMat = new THREE.MeshBasicMaterial({ map: signTex });
  const face = new THREE.Mesh(geos.track(new THREE.PlaneGeometry(3.7, 0.92)), faceMat);
  face.position.set(0, 0.76, 0.045);
  face.rotation.x = -Math.PI / 5;
  group.add(face);

  return group;
}
