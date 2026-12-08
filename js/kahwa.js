// Kahwa Pendant, modelled on the brand's close-up photo: a round snake chain,
// eleven chamfered gold cube beads hanging in a U, a jump ring and long bail,
// and an upright oval smoky cabochon in a thick polished cup bezel.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const BEAD = 0.13; // cube side; the pendant is about 3.2 beads wide, as in the photo
const PITCH = 0.215; // bead plus gap, along the chain
const OVAL = 1.24; // pendant height / width

// Neck strands sweep in, then drop into a narrow, deep U that the pendant pulls tight.
const PATH = [
  [1.5, 0.3], [1.1, -0.4], [0.64, -1.02], [0.4, -1.42], [0.32, -1.74],
  [0.3, -2.0], [0.25, -2.18], [0.14, -2.29], [0, -2.32],
];

function chainCurve() {
  const right = PATH.map(([x, y]) => new THREE.Vector3(x, y, 0));
  const left = PATH.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector3(-x, y, 0));
  return new THREE.CatmullRomCurve3([...right, ...left], false, 'centripetal');
}

function beads(curve, mat) {
  const L = curve.getLength();
  const ts = [];
  for (let k = 0; k < 6; k++) ts.push(0.5 - (0.1 + k * PITCH) / L);
  for (let k = 0; k < 5; k++) ts.push(0.5 + (0.2 + k * PITCH) / L);
  const geo = new RoundedBoxGeometry(BEAD, BEAD, BEAD, 1, BEAD * 0.2);
  const inst = new THREE.InstancedMesh(geo, mat, ts.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const x = new THREE.Vector3(1, 0, 0);
  const one = new THREE.Vector3(1, 1, 1);
  ts.forEach((t, i) => {
    const tan = curve.getTangentAt(t);
    q.setFromUnitVectors(x, tan); // the chain runs through two opposite faces
    spin.setFromAxisAngle(x, [0.78, 0.2, 0.62, 0.05, 0.7, 0.35][i % 6]); // each bead sits at its own turn
    inst.setMatrixAt(i, m.compose(curve.getPointAt(t), q.multiply(spin), one));
  });
  return inst;
}

// A shallow cup: back plate, thick outer wall, rounded lip, inner wall.
function bezelGeometry(r) {
  const p = [
    [0, -0.05], [r * 0.95, -0.05], [r + 0.045, -0.03], [r + 0.06, 0.02], [r + 0.045, 0.065],
    [r + 0.015, 0.075], [r - 0.005, 0.05], [r - 0.01, 0.01],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.LatheGeometry(p, 48);
  g.rotateX(Math.PI / 2);
  return g;
}

function stoneMats(mats) {
  mats.cab ??= new THREE.MeshPhysicalMaterial({
    color: 0x1d1612, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03,
    transparent: true, opacity: 0.88, envMapIntensity: 1.8,
  });
  mats.core ??= new THREE.MeshStandardMaterial({
    color: 0x5a4030, emissive: 0x40281a, roughness: 0.5, metalness: 0,
  });
}

function pendant(mats) {
  stoneMats(mats);
  const r = 0.2;
  const g = new THREE.Group();
  const oval = new THREE.Group();
  oval.scale.y = OVAL;
  oval.add(new THREE.Mesh(bezelGeometry(r), mats.metal));
  const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 24, 16), mats.core);
  core.scale.set(1, 0.85, 0.35);
  core.position.set(0.01, -r * 0.22, 0.03); // the warm glow sits low in the stone
  const cab = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), mats.cab);
  cab.scale.z = 0.42;
  cab.position.z = 0.03;
  oval.add(core, cab);
  g.add(oval);

  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 10, 24), mats.metal);
  bail.scale.y = 1.7;
  bail.rotation.y = Math.PI / 2;
  bail.position.y = r * OVAL + 0.09;
  g.add(bail);
  return g;
}

export function makeBeadPendant(mats) {
  const g = new THREE.Group();
  const curve = chainCurve();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.017, 8), mats.metal));

  mats.bead ??= mats.metal.clone();
  mats.bead.flatShading = true;
  mats.bead.roughness = 0.24;
  mats.bead.envMapIntensity = 1.7;
  g.add(beads(curve, mats.bead));

  const jump = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 20), mats.metal);
  jump.position.y = -2.36;
  g.add(jump);

  const p = pendant(mats);
  p.position.y = -2.36 - 0.05 - (0.2 * OVAL + 0.17);
  g.add(p);
  return g;
}
