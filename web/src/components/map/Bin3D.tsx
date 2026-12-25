import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BinStatus } from '../../types';
import { FORECAST_COLOR as PREDICTED, STATUS_COLORS } from './colors';

interface Bin3DProps {
  /** Remplissage actuel, 0 a 100. */
  fill: number;
  /** Remplissage prevu dans 24 h. */
  predicted: number | null;
  status: BinStatus;
}

const WIDTH = 1.3;
const DEPTH = 1;
const HEIGHT = 1.25;
const FLOOR = 0.3;

/** Cuve evasee : plus etroite en bas, comme un conteneur a roulettes. */
function tapered(width: number, height: number, depth: number, bottom = 0.82) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.translate(0, height / 2, 0);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const scale = bottom + (1 - bottom) * (position.getY(i) / height);
    position.setX(i, position.getX(i) * scale);
    position.setZ(i, position.getZ(i) * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Largeur de la cuve a une hauteur donnee (0 a 1). */
const widthAt = (level: number) => 0.82 + 0.18 * level;

function createScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.set(2.5, 2.2, 3.4);

  scene.add(new THREE.HemisphereLight('#ffffff', '#94a3b8', 2.4));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  const plastic = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#4ade80', transparent: true, opacity: 0.2, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false,
  });

  add(tapered(WIDTH, HEIGHT, DEPTH), glass, 0, FLOOR).renderOrder = 2;
  add(new RoundedBoxGeometry(WIDTH * 0.84, 0.08, DEPTH * 0.84, 3, 0.03), plastic, 0, FLOOR - 0.03);
  // Rebord, couvercle entrouvert et poignee.
  const top = FLOOR + HEIGHT;
  for (const z of [-1, 1]) add(new RoundedBoxGeometry(WIDTH + 0.1, 0.09, 0.07, 3, 0.03), plastic, 0, top, (z * DEPTH) / 2);
  for (const x of [-1, 1]) add(new RoundedBoxGeometry(0.07, 0.09, DEPTH + 0.1, 3, 0.03), plastic, (x * WIDTH) / 2, top);
  const lid = new THREE.Group();
  const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(WIDTH + 0.12, 0.07, DEPTH + 0.1, 3, 0.03), plastic);
  lidMesh.position.set(0, 0.04, DEPTH / 2);
  const sensor = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.1, 0.18, 3, 0.03), dark);
  sensor.position.set(0, 0.12, DEPTH / 2);
  lid.add(lidMesh, sensor);
  lid.position.set(0, top + 0.04, -DEPTH / 2);
  lid.rotation.x = -0.42;
  scene.add(lid);
  // Montants et roues.
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const wheel = add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 24), dark, x * WIDTH * 0.36, 0.12, z * DEPTH * 0.34);
      wheel.rotation.z = Math.PI / 2;
    }
  }

  // Dechets : cube de hauteur 1, mis a l'echelle du niveau.
  const wasteMaterial = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  let waste: THREE.Mesh | null = null;
  const forecast = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.001, 1)),
    new THREE.LineBasicMaterial({ color: PREDICTED })
  );
  const forecastPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: PREDICTED, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
  );
  const forecastGroup = new THREE.Group().add(forecast, forecastPlane);
  scene.add(forecastGroup);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.95, 0);
  controls.enablePan = false;
  controls.enableZoom = false; // la molette continue de faire defiler la page
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = Math.PI / 2;
  controls.update();

  // On ne dessine que si quelque chose change : pas de boucle permanente.
  const render = () => renderer.render(scene, camera);
  controls.addEventListener('change', render);

  return {
    resize(width: number, height: number) {
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      render();
    },
    rotate(angle: number) {
      camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle).add(controls.target);
      controls.update();
      render();
    },
    update({ fill, predicted, status }: Bin3DProps) {
      const level = Math.min(1, Math.max(0, fill / 100));
      if (waste) {
        scene.remove(waste);
        waste.geometry.dispose();
      }
      waste = null;
      if (level > 0.005) {
        const w = widthAt(level) * 0.96;
        waste = add(tapered(WIDTH * w, HEIGHT * level, DEPTH * w, 0.82 / widthAt(level)), wasteMaterial, 0, FLOOR + 0.012);
        wasteMaterial.color.set(STATUS_COLORS[status]);
      }
      forecastGroup.visible = predicted !== null && predicted > fill + 0.5;
      if (predicted !== null) {
        const p = Math.min(1, predicted / 100);
        forecastGroup.position.y = FLOOR + HEIGHT * p;
        forecastGroup.scale.set(WIDTH * widthAt(p) * 0.99, 1, DEPTH * widthAt(p) * 0.99);
      }
      render();
    },
    dispose() {
      controls.dispose();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      });
      renderer.dispose();
    },
  };
}

/** Bac en 3D, a faire tourner a la souris, au doigt ou avec les fleches. */
export default function Bin3D(props: Bin3DProps) {
  const { fill, predicted, status } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ReturnType<typeof createScene> | null>(null);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    let scene: ReturnType<typeof createScene>;
    try {
      scene = createScene(canvas);
    } catch {
      setUnsupported(true); // WebGL indisponible : la jauge 2D reste affichee
      return;
    }
    sceneRef.current = scene;
    const observer = new ResizeObserver(([entry]) => scene.resize(entry.contentRect.width, entry.contentRect.height));
    observer.observe(canvas.parentElement!);
    return () => {
      observer.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => sceneRef.current?.update({ fill, predicted, status }), [fill, predicted, status]);

  if (unsupported) return null;
  const forecastText = predicted === null ? '' : `, ${Math.round(predicted)} % prévu dans 24 heures`;
  return (
    <figure>
      <div className="relative h-64 rounded-xl bg-surface-container-low overflow-hidden">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={`Bac en 3D rempli à ${fill} %${forecastText}. Flèches gauche et droite pour le faire tourner.`}
          className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              sceneRef.current?.rotate(e.key === 'ArrowLeft' ? -0.25 : 0.25);
            }
          }}
        />
      </div>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-on-surface-variant">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: STATUS_COLORS[status] }} />Maintenant : {fill} %
        </span>
        {predicted !== null && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: PREDICTED }} />Dans 24 h : {Math.round(predicted)} %
          </span>
        )}
      </figcaption>
    </figure>
  );
}
