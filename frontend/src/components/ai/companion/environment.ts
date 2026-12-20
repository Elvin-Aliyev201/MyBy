import * as THREE from 'three';

/**
 * Soft product-studio environment (gradient dome + a few softboxes), baked to
 * a PMREM. Gives the frosted glass broad, satin highlights and the visor a
 * smooth reflection instead of hard window stripes.
 */
export function createStudioEnvironment(pmrem: THREE.PMREMGenerator): THREE.Texture {
  const scene = new THREE.Scene();
  const disposables: Array<{ dispose(): void }> = [];

  const domeGeo = new THREE.SphereGeometry(30, 64, 32);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#ffffff').multiplyScalar(1.05) },
      uMid: { value: new THREE.Color('#e3e9f2') },
      uBottom: { value: new THREE.Color('#6f7a8f') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uBottom;
      varying vec3 vDir;
      void main() {
        float y = normalize(vDir).y;
        vec3 c = y > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.75, y))
                         : mix(uMid, uBottom, smoothstep(0.0, 0.6, -y));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(domeGeo, domeMat));
  disposables.push(domeGeo, domeMat);

  const softbox = (w: number, h: number, pos: THREE.Vector3Tuple, intensity: number, color = '#ffffff'): void => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    disposables.push(geo, mat);
  };

  softbox(14, 9, [-6, 11, 9], 2.6); // big key, upper left front
  softbox(10, 6, [3, 14, -2], 1.4); // top
  softbox(5, 14, [14, 2, -4], 1.1, '#e6f0ff'); // right rim strip
  softbox(4, 12, [-14, 1, -2], 0.9); // left kicker
  softbox(12, 5, [2, -1, 15], 0.55); // soft frontal fill

  const texture = pmrem.fromScene(scene, 0.02).texture;
  for (const d of disposables) d.dispose();
  return texture;
}
