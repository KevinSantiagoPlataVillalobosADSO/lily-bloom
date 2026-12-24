import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';

const COUNT = 7;

/** Pétalo de lirio: un plano recortado en punta y ahuecado. */
function petalGeometry() {
  const geometry = new PlaneGeometry(1, 1, 8, 14);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) * 2;
    const s = position.getY(i) + 0.5;
    const half = 0.23 * Math.sin(Math.PI * s ** 0.8) ** 0.8 + 0.004;
    position.setXYZ(i, u * half, s - 0.5, 0.12 * (s - 0.4) ** 2 + u * u * half * 0.45);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Pétalos que caen de vez en cuando y se quedan un rato sobre la mesa. */
export function makePetals() {
  const group = new Group();
  const geometry = petalGeometry();
  const tones = ['#f7dfe2', '#efc4cc', '#fbeef0'].map(
    (color) => new MeshStandardMaterial({ color, roughness: 0.65, side: DoubleSide }),
  );
  const petals = Array.from({ length: COUNT }, (_, i) => {
    const mesh = new Mesh(geometry, tones[i % tones.length]);
    mesh.castShadow = true;
    mesh.visible = false;
    group.add(mesh);
    return { mesh, wait: 0.6 + i * 2.7, age: -1 };
  });

  const launch = (petal, room) => {
    petal.age = 0;
    petal.fall = 5.5 + Math.random() * 3;
    petal.rest = 9 + Math.random() * 8;
    petal.size = 0.13 + Math.random() * 0.06;
    petal.spin = [Math.random() * 6, 1.4 + Math.random() * 1.6, Math.random() * 6];
    // Siempre fuera del libro, para no tapar lo escrito.
    const across = Math.random() * 2 - 1;
    petal.to =
      room.x > 1.35 && Math.random() > 0.35
        ? [Math.sign(across) * (1.25 + Math.random() * Math.min(0.8, room.x - 1.3)), (Math.random() * 2 - 1) * 0.8]
        : [room.center + across * Math.min(room.x, 1), (Math.random() > 0.5 ? 1 : -1) * (0.88 + Math.random() * 0.2)];
  };

  return {
    group,
    /** `room`: medio ancho visible de la mesa y dónde está su centro. */
    update(dt, room) {
      for (const petal of petals) {
        const { mesh } = petal;
        if (petal.age < 0) {
          petal.wait -= dt;
          if (petal.wait < 0) launch(petal, room);
          continue;
        }
        petal.age += dt;
        const k = Math.min(1, petal.age / petal.fall);
        const air = 1 - k;
        const sway = Math.sin(petal.age * petal.spin[1]) * 0.22 * air;
        mesh.visible = true;
        mesh.position.set(petal.to[0] + sway + air * 0.35, petal.to[1] + air * 0.5, -0.02 + 2.3 * air ** 1.15);
        mesh.rotation.set(
          Math.sin(petal.age * petal.spin[1] + petal.spin[0]) * 1.1 * Math.min(1, air * 4),
          Math.cos(petal.age * petal.spin[1] * 0.8) * 0.9 * Math.min(1, air * 4),
          petal.spin[2] + petal.age * 0.5 * (k < 1 ? 1 : 0) + (k < 1 ? 0 : petal.fall * 0.5),
        );
        const left = petal.fall + petal.rest - petal.age;
        mesh.scale.setScalar(petal.size * Math.min(1, petal.age * 1.5, Math.max(0, left)));
        if (left <= 0) {
          mesh.visible = false;
          petal.age = -1;
          petal.wait = 1 + Math.random() * 6;
        }
      }
    },
  };
}
