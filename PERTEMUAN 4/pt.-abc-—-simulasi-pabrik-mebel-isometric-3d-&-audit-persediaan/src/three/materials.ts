import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface MaterialPalette {
  floor: THREE.MeshStandardMaterial;
  yard: THREE.MeshStandardMaterial;
  wallConcrete: THREE.MeshStandardMaterial;
  wallTrim: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  steelBrushed: THREE.MeshStandardMaterial;
  rackOrange: THREE.MeshStandardMaterial;
  rackBlue: THREE.MeshStandardMaterial;
  cabinetDoor: THREE.MeshStandardMaterial;
  woodJati: THREE.MeshStandardMaterial;
  woodMahoni: THREE.MeshStandardMaterial;
  woodPinus: THREE.MeshStandardMaterial;
  woodVarnished: THREE.MeshPhysicalMaterial;
  fabricTeal: THREE.MeshPhysicalMaterial;
  fabricTerracotta: THREE.MeshPhysicalMaterial;
  fabricCream: THREE.MeshPhysicalMaterial;
  foamYellow: THREE.MeshStandardMaterial;
  springSteel: THREE.MeshStandardMaterial;
  varnishDrum: THREE.MeshStandardMaterial;
  glassWindow: THREE.MeshPhysicalMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  wrapPlastic: THREE.MeshStandardMaterial;
  truckWhite: THREE.MeshStandardMaterial;
  truckCabReceiving: THREE.MeshStandardMaterial;
  truckCabShipping: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialPalette(tex: ProceduralTextures, isSoftwareGl: boolean): MaterialPalette {
  const mats: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  return {
    floor: track(
      new THREE.MeshStandardMaterial({
        map: tex.factoryFloor,
        roughness: 0.62,
        metalness: 0.05,
      })
    ),
    yard: track(
      new THREE.MeshStandardMaterial({
        map: tex.concreteYard,
        roughness: 0.92,
        metalness: 0.02,
      })
    ),
    wallConcrete: track(
      new THREE.MeshStandardMaterial({
        color: 0xe6e2d8,
        roughness: 0.85,
        metalness: 0.04,
      })
    ),
    wallTrim: track(
      new THREE.MeshStandardMaterial({
        color: 0x374151,
        roughness: 0.55,
        metalness: 0.4,
      })
    ),
    steelDark: track(
      new THREE.MeshStandardMaterial({
        color: 0x262c36,
        roughness: 0.38,
        metalness: 0.82,
      })
    ),
    steelBrushed: track(
      new THREE.MeshStandardMaterial({
        color: 0xb7c0cc,
        roughness: 0.25,
        metalness: 0.9,
      })
    ),
    rackOrange: track(
      new THREE.MeshStandardMaterial({
        color: 0xc86d3b,
        roughness: 0.45,
        metalness: 0.35,
      })
    ),
    rackBlue: track(
      new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        roughness: 0.48,
        metalness: 0.35,
      })
    ),
    cabinetDoor: track(
      new THREE.MeshStandardMaterial({
        color: 0x4b5563,
        roughness: 0.42,
        metalness: 0.55,
      })
    ),
    woodJati: track(
      new THREE.MeshStandardMaterial({
        map: tex.woodJati,
        roughness: 0.72,
        metalness: 0.02,
      })
    ),
    woodMahoni: track(
      new THREE.MeshStandardMaterial({
        map: tex.woodMahoni,
        roughness: 0.68,
        metalness: 0.02,
      })
    ),
    woodPinus: track(
      new THREE.MeshStandardMaterial({
        map: tex.woodPinus,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    woodVarnished: track(
      new THREE.MeshPhysicalMaterial({
        map: tex.woodJati,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.15,
      })
    ),
    fabricTeal: track(
      new THREE.MeshPhysicalMaterial({
        map: tex.fabricTeal,
        roughness: 0.88,
        metalness: 0.0,
        sheen: 0.65,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color(0x5eead4),
      })
    ),
    fabricTerracotta: track(
      new THREE.MeshPhysicalMaterial({
        map: tex.fabricTerracotta,
        roughness: 0.88,
        metalness: 0.0,
        sheen: 0.55,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color(0xfdba74),
      })
    ),
    fabricCream: track(
      new THREE.MeshPhysicalMaterial({
        map: tex.fabricCream,
        roughness: 0.9,
        metalness: 0.0,
        sheen: 0.5,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color(0xfef3c7),
      })
    ),
    foamYellow: track(
      new THREE.MeshStandardMaterial({
        color: 0xf4d06f,
        roughness: 0.95,
        metalness: 0.0,
      })
    ),
    springSteel: track(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.22,
        metalness: 0.92,
      })
    ),
    varnishDrum: track(
      new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.35,
        metalness: 0.72,
      })
    ),
    glassWindow: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        roughness: 0.08,
        metalness: 0.05,
        transmission: isSoftwareGl ? 0 : 0.75,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 1,
        ior: 1.5,
        depthWrite: false,
      })
    ),
    safetyYellow: track(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        roughness: 0.45,
        metalness: 0.15,
      })
    ),
    wrapPlastic: track(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        roughness: 0.22,
        metalness: 0.05,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    ),
    truckWhite: track(
      new THREE.MeshStandardMaterial({
        color: 0xf3f4f6,
        roughness: 0.42,
        metalness: 0.18,
      })
    ),
    truckCabReceiving: track(
      new THREE.MeshStandardMaterial({
        color: 0xc86d3b,
        roughness: 0.36,
        metalness: 0.35,
      })
    ),
    truckCabShipping: track(
      new THREE.MeshStandardMaterial({
        color: 0x15803d,
        roughness: 0.36,
        metalness: 0.35,
      })
    ),
    tireRubber: track(
      new THREE.MeshStandardMaterial({
        color: 0x1f242c,
        roughness: 0.88,
        metalness: 0.05,
      })
    ),
    contactShadow: track(
      new THREE.MeshBasicMaterial({
        map: tex.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      })
    ),
    dispose: () => {
      mats.forEach((m) => m.dispose());
    },
  };
}
