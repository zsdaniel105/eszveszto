import * as T from "three";

// Keep soft floor contact at every setting. Only high quality renders a shadow pass.
export function lighting(
  scene: T.Scene,
  lobby: T.Group,
  stage: T.Group,
  key: T.DirectionalLight,
) {
  const edge = new T.DirectionalLight(0x9ce9e3, 0.76);
  edge.position.set(-4, 3, -6);
  scene.add(edge);
  key.position.set(5, 11, 6);
  Object.assign(key.shadow.camera, {
    left: -11,
    right: 11,
    bottom: -11,
    top: 11,
    near: 0.5,
    far: 29,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.00035;
  key.shadow.radius = 2;
  const patch = document.createElement("canvas");
  patch.width = patch.height = 96;
  const c = patch.getContext("2d")!,
    g = c.createRadialGradient(48, 48, 3, 48, 48, 48);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.45, "#ffffff87");
  g.addColorStop(1, "#fff0");
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  const soft = new T.CanvasTexture(patch);
  const feet = new T.InstancedMesh(
    new T.PlaneGeometry(1.38, 1.05).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x140c27,
      opacity: 0.65,
      transparent: true,
      depthWrite: false,
    }),
    8,
  );
  feet.frustumCulled = false;
  lobby.add(feet);
  const matrix = new T.Matrix4();
  const haze = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: soft,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    17,
  );
  const anchor = new T.Object3D();
  let n = 0;
  function light(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw: number,
    hex: number,
  ) {
    anchor.position.set(x, y, z);
    anchor.rotation.y = yaw;
    anchor.scale.set(w, h, 1);
    anchor.updateMatrix();
    haze.setMatrixAt(n, anchor.matrix);
    haze.setColorAt(n++, new T.Color(hex));
  }
  for (const side of [-1, 1]) {
    for (let z = -5; z <= 5; z += 2)
      light(side * 7.92, 3, z, 1.45, 5.5, (-side * Math.PI) / 2, 0x61e2d8);
    light(side * 5.6, 4.42, -6.82, 3.7, 3.3, 0, 0xffaf5e);
    light(side * 2.07, 1.8, -6.22, 0.66, 4.2, 0, 0xffaf55);
  }
  light(0, 4.84, -6.31, 7.3, 2.64, 0, 0xffab48);
  lobby.add(haze);
  const lamps: T.PointLight[] = [];
  stage.traverse((o) => {
    if (o instanceof T.PointLight) lamps.push(o);
  });
  return {
    quality(level: number) {
      key.castShadow = level > 1;
      edge.visible = haze.visible = level >= 1;
      for (const lamp of lamps) lamp.visible = level >= 1;
    },
    contacts(groups: T.Group[]) {
      if (!lobby.visible) return;
      let count = 0;
      for (const a of groups)
        if (a.visible)
          feet.setMatrixAt(
            count++,
            matrix.makeTranslation(a.position.x, 0.009, a.position.z),
          );
      feet.count = count;
      feet.instanceMatrix.needsUpdate = true;
    },
  };
}
