import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { evaluateThresholds, type SimulatedReading } from './provenance';

export type HotspotId = 'probe' | 'tank_shell' | 'board' | 'dht' | 'plant';

export interface HotspotDetail {
  readonly id: HotspotId;
  readonly label: string;
  readonly pin: string;
  readonly note: string;
}

export const HOTSPOT_DETAILS: Record<HotspotId, HotspotDetail> = {
  probe: {
    id: 'probe',
    label: 'Soil Probe',
    pin: 'ADC1 GPIO 34 · Power GPIO 25',
    note: 'Pulsed for 60 ms every 2 s to reduce electrolysis; avoids Wi-Fi ADC2 contention.',
  },
  tank_shell: {
    id: 'tank_shell',
    label: 'Reservoir Tank (HW-038)',
    pin: 'ADC1 GPIO 35',
    note: 'Monitor-only water-level sensor; triggers red LED when level <= 15%.',
  },
  board: {
    id: 'board',
    label: 'ESP32 Controller + LEDs',
    pin: '2 s WebSocket heartbeat',
    note: 'Drives yellow warning LED (< 45% soil) and red tank LED (<= 15% tank).',
  },
  dht: {
    id: 'dht',
    label: 'DHT11 Ambient Sensor',
    pin: 'GPIO 27',
    note: 'Samples ambient temperature and humidity on each 2 s telemetry frame.',
  },
  plant: {
    id: 'plant',
    label: 'Plant Canopy (Visual Metaphor)',
    pin: 'Mapped to soil moisture',
    note: 'Leaf desaturation below 45% is a labelled visual metaphor for dry soil readings.',
  },
};

export interface TwinHandle {
  updateReading: (reading: SimulatedReading) => void;
  focusPart: (id: HotspotId | null) => void;
  resetView: () => void;
  getTriangleCount: () => number;
  dispose: () => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(2.8, 1.75, 3.2);
const DEFAULT_TARGET = new THREE.Vector3(0.15, 0.55, 0);

export function mountLivingPlantScene(
  container: HTMLElement,
  initialReading: SimulatedReading,
  onSelectPart: (id: HotspotId) => void,
): TwinHandle {
  const width = Math.max(container.clientWidth, 280);
  const height = Math.max(container.clientHeight, 280);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  container.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 30);
  camera.position.copy(DEFAULT_CAM_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enableZoom = false; // Wheel & pinch zoom disabled so page scrolls normally
  controls.enablePan = false;
  controls.minAzimuthAngle = (-35 * Math.PI) / 180;
  controls.maxAzimuthAngle = (35 * Math.PI) / 180;
  controls.minPolarAngle = (70 * Math.PI) / 180;
  controls.maxPolarAngle = (95 * Math.PI) / 180;
  controls.update();

  const hemi = new THREE.HemisphereLight(0xf7f5f0, 0x2a2e34, 1.15);
  const key = new THREE.DirectionalLight(0xffffff, 0.95);
  key.position.set(3, 5, 4);
  scene.add(hemi, key);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const pickables: Array<{ mesh: THREE.Object3D; id: HotspotId }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Ground contact plate (no real-time shadow maps)
  const contactDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.75, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14 })),
  );
  contactDisc.name = 'ground_contact';
  contactDisc.rotation.x = -Math.PI / 2;
  contactDisc.position.set(0.15, 0, 0);
  scene.add(contactDisc);

  // Pot + Soil + Probe + Plant (left cluster)
  const potMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9f5634, roughness: 0.85 }));
  const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.42, 0.65, 24)), potMat);
  pot.name = 'pot';
  pot.position.set(-0.55, 0.325, 0);
  scene.add(pot);

  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.95 }));
  const soil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.51, 0.51, 0.08, 24)), soilMat);
  soil.name = 'soil';
  soil.position.set(-0.55, 0.64, 0);
  scene.add(soil);

  const probeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97f54, roughness: 0.5, metalness: 0.25 }));
  const probe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.32, 0.03)), probeMat);
  probe.name = 'probe';
  probe.position.set(-0.28, 0.72, 0.14);
  scene.add(probe);
  pickables.push({ mesh: probe, id: 'probe' });

  const plantGroup = new THREE.Group();
  plantGroup.name = 'plant';
  const stemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x467437, roughness: 0.7 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5e9b4a, roughness: 0.65 }));
  const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.05, 0.58, 12)), stemMat);
  stem.position.set(-0.55, 0.93, 0);
  plantGroup.add(stem);

  const leafGeo = trackGeo(new THREE.SphereGeometry(0.18, 12, 10));
  const leafAngles = [0, 1.3, 2.6, 4.0, 5.2];
  leafAngles.forEach((angle, i) => {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(1.5, 0.24, 0.75);
    leaf.position.set(-0.55 + Math.cos(angle) * 0.22, 0.92 + i * 0.08, Math.sin(angle) * 0.22);
    leaf.rotation.y = -angle;
    leaf.rotation.z = 0.22;
    plantGroup.add(leaf);
    pickables.push({ mesh: leaf, id: 'plant' });
  });
  scene.add(plantGroup);

  // Reservoir Tank (simple alpha, no transmission)
  const tankMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce4ec,
      transparent: true,
      opacity: 0.32,
      roughness: 0.2,
    }),
  );
  const tankShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.8, 0.62)), tankMat);
  tankShell.name = 'tank_shell';
  tankShell.position.set(0.75, 0.4, -0.15);
  scene.add(tankShell);
  pickables.push({ mesh: tankShell, id: 'tank_shell' });

  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f5bea, transparent: true, opacity: 0.68, roughness: 0.25 }),
  );
  const tankWater = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.56)), waterMat);
  tankWater.name = 'tank_water';
  tankWater.position.set(0.75, 0.4, -0.15);
  scene.add(tankWater);

  // ESP32 Board + 3 LEDs + DHT11
  const boardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.6 }));
  const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.06, 0.34)), boardMat);
  board.name = 'board';
  board.position.set(0.12, 0.08, 0.52);
  scene.add(board);
  pickables.push({ mesh: board, id: 'board' });

  const ledSoilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x555960 }));
  const ledTankMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x555960 }));
  const ledHeartMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x5e9b4a }));
  const ledGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 10));

  const ledSoil = new THREE.Mesh(ledGeo, ledSoilMat);
  ledSoil.name = 'led_soil_warn';
  ledSoil.position.set(0.0, 0.13, 0.56);
  const ledTank = new THREE.Mesh(ledGeo, ledTankMat);
  ledTank.name = 'led_tank_low';
  ledTank.position.set(0.12, 0.13, 0.56);
  const ledHeart = new THREE.Mesh(ledGeo, ledHeartMat);
  ledHeart.name = 'led_heartbeat';
  ledHeart.position.set(0.24, 0.13, 0.56);
  scene.add(ledSoil, ledTank, ledHeart);

  const dhtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x12a4a4, roughness: 0.5 }));
  const dht = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.18, 0.08)), dhtMat);
  dht.name = 'dht';
  dht.position.set(0.12, 0.2, 0.38);
  scene.add(dht);
  pickables.push({ mesh: dht, id: 'dht' });

  function updateReading(reading: SimulatedReading): void {
    const evalState = evaluateThresholds(reading);
    const levelFraction = Math.max(0.05, Math.min(1, reading.tankLevelPct / 100));
    tankWater.scale.y = levelFraction;
    tankWater.position.y = 0.04 + (0.72 * levelFraction) / 2;

    ledSoilMat.color.setHex(evalState.soilWarningLed ? 0xe0a100 : 0x3b3f45);
    ledTankMat.color.setHex(evalState.tankCriticalLed ? 0xe5484d : 0x3b3f45);
    leafMat.color.setHex(evalState.leafDesaturated ? 0x8d9575 : 0x5e9b4a);
    soilMat.color.setHex(evalState.leafDesaturated ? 0x625447 : 0x3b2c22);
  }

  updateReading(initialReading);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const onPointerUp = (ev: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables.map((p) => p.mesh), false);
    const first = hits[0];
    if (first) {
      const match = pickables.find((p) => p.mesh === first.object);
      if (match) onSelectPart(match.id);
    }
  };
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 280);
    const h = Math.max(container.clientHeight, 280);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = 0;
  const startSec = performance.now() / 1000;

  const tick = () => {
    rafId = requestAnimationFrame(tick);
    if (!reducedMotion) {
      const t = performance.now() / 1000 - startSec;
      const beat = Math.sin((t * Math.PI) / 1.0) > 0.45;
      ledHeartMat.color.setHex(beat ? 0x5e9b4a : 0x263824);
    } else {
      ledHeartMat.color.setHex(0x5e9b4a);
    }
    controls.update();
    renderer.render(scene, camera);
  };
  tick();

  return {
    updateReading,
    focusPart(id: HotspotId | null) {
      if (!id) {
        controls.target.copy(DEFAULT_TARGET);
        controls.update();
        return;
      }
      const targetMap: Record<HotspotId, THREE.Vector3> = {
        probe: new THREE.Vector3(-0.28, 0.72, 0.14),
        tank_shell: new THREE.Vector3(0.75, 0.4, -0.15),
        board: new THREE.Vector3(0.12, 0.08, 0.52),
        dht: new THREE.Vector3(0.12, 0.2, 0.38),
        plant: new THREE.Vector3(-0.55, 1.0, 0),
      };
      controls.target.copy(targetMap[id]);
      controls.update();
    },
    resetView() {
      camera.position.copy(DEFAULT_CAM_POS);
      controls.target.copy(DEFAULT_TARGET);
      controls.update();
    },
    getTriangleCount() {
      return renderer.info.render.triangles;
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
