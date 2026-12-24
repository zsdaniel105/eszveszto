import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { avatar } from "./avatar";
import type { Player, Pose } from "../../shared/game";

export function dressingMirror(lobby: T.Group) {
  const glass = new Reflector(new T.PlaneGeometry(2.78, 2.86), {
    color: 0xbcbaba,
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.002,
  });
  glass.position.set(-7.705, 1.58, 2);
  glass.rotation.y = Math.PI / 2;
  lobby.add(glass);
  // The player's body belongs to the reflected view only. The main camera keeps its FPS hands.
  glass.camera.layers.enable(1);
  const self = new T.Group();
  lobby.add(self);
  let animate: ReturnType<typeof avatar> | undefined;
  let slot = -1,
    size = 768;
  return (
    player: Player | undefined,
    index: number,
    pose: Pose,
    now: number,
    quality: number,
  ) => {
    const near = !!player && Math.hypot(pose.x + 7.7, pose.z - 2) < 5.8;
    glass.visible = self.visible = near;
    if (!near || !player) return;
    const width = quality < 1 ? 384 : quality > 1 ? 1152 : 768;
    if (width !== size) {
      size = width;
      glass.getRenderTarget().setSize(width, Math.round((width * 2) / 3));
    }
    if (!animate || slot !== index) {
      self.clear();
      slot = index;
      self.position.set(pose.x, pose.y, pose.z);
      animate = avatar(self, index);
      self.traverse((o) => o.layers.set(1));
    }
    self.position.set(pose.x, pose.y, pose.z);
    self.rotation.y = Math.PI + pose.yaw;
    animate(player, pose, null, now);
  };
}
