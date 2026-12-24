import { CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Vector2 } from 'three';

/** Pluma fuente. La punta está en el origen y el cuerpo sale hacia +Y. */
export function makePen() {
  const lacquer = new MeshStandardMaterial({ color: '#3b1420', roughness: 0.22, metalness: 0.1 });
  const gold = new MeshStandardMaterial({ color: '#d9b36c', roughness: 0.28, metalness: 1 });
  const profile = (points) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 28);
  const pen = new Group();
  const add = (geometry, material, y = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.y = y;
    mesh.castShadow = true;
    pen.add(mesh);
    return mesh;
  };
  add(profile([[0.0008, 0], [0.006, 0.02], [0.0135, 0.05], [0.0125, 0.078]]), gold).scale.z = 0.45;
  add(profile([[0.011, 0.066], [0.0165, 0.075], [0.0195, 0.15], [0.021, 0.165]]), lacquer);
  add(new CylinderGeometry(0.0245, 0.0235, 0.014, 28), gold, 0.172);
  add(profile([[0.0245, 0.178], [0.0275, 0.3], [0.0265, 0.5], [0.021, 0.66], [0.0135, 0.7], [0, 0.704]]), lacquer);
  add(new CylinderGeometry(0.0272, 0.0272, 0.009, 28), gold, 0.47);
  return pen;
}
