import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

/**
 * Tự động nạp file .glb từ /public/models/<name>.glb.
 * Nếu chưa có file .glb, game sẽ tự dùng mô hình fallbackFn() để vẫn chạy mượt!
 */
export function loadOptionalGLB(url, parent, { position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }, fallbackFn) {
  const holder = new THREE.Group();
  holder.position.set(...position);
  holder.rotation.set(...rotation);
  parent.add(holder);

  const fallback = fallbackFn ? fallbackFn() : null;
  if (fallback) holder.add(fallback);

  loader.load(
    url,
    (gltf) => {
      if (fallback) holder.remove(fallback);
      const model = gltf.scene;
      model.scale.setScalar(scale);
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      holder.add(model);
    },
    undefined,
    () => {
      // Chưa có file .glb trong public/models/ — giữ nguyên mô hình dựng sẵn
    }
  );
  return holder;
}

export function createFallbackRodRest() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.038, 3.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.75 })
  );
  pole.position.set(0, 0.42, -1.5);
  pole.rotation.x = Math.PI / 2 - 0.24;
  g.add(pole);

  const forkMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  [-1, 1].forEach((s) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 8), forkMat);
    p.position.set(s * 0.09, 0.94, -3.0);
    p.rotation.z = s * -0.58;
    g.add(p);
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), steel);
  base.position.set(0, 0.82, -3.0);
  g.add(base);
  return g;
}

export function createFallbackBaitTray() {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.05, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 })
  );
  g.add(plate);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35, metalness: 0.35 });
  [0xd4a359, 0x8b6e41, 0x38bdf8].forEach((col, i) => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.11, 16), rimMat);
    bowl.position.set(-0.33 + i * 0.33, 0.07, 0);
    g.add(bowl);
    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.118, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: i === 2 ? 0.1 : 0.9 })
    );
    fill.position.set(-0.33 + i * 0.33, 0.115, 0);
    g.add(fill);
  });
  return g;
}

export function createFallbackKeepnet() {
  const g = new THREE.Group();
  const netGeo = new THREE.CylinderGeometry(0.46, 0.42, 3.2, 16, 6, true);
  const cyl = new THREE.Mesh(
    netGeo,
    new THREE.MeshStandardMaterial({ color: 0x1e6b6b, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
  );
  cyl.rotation.x = Math.PI / 2 + 0.18;
  cyl.position.set(0, 0, -1.45);
  g.add(cyl);
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.46 - t * 0.04, 0.024, 8, 22),
      new THREE.MeshStandardMaterial({ color: i === 0 ? 0xf5c451 : 0x0ea5e9, metalness: 0.7 })
    );
    ring.position.set(0, 0.25 - t * 0.56, 0.05 - t * 3.0);
    ring.rotation.x = 0.18;
    g.add(ring);
  }
  return g;
}
