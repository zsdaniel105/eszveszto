import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import type { PublicRoom } from "../../shared/game";
import { model } from "./chaos";
import { buildCrown } from "./sculpt";

// The director uses only the server phase clock, including after reconnect.
export function wideShot(r: PublicRoom, now: number) {
  const g = r.game;
  if (!g) return false;
  if (r.phase === "sabotage-reveal")
    return g.sharedAttacks.some((a) => a.outcome === "applied");
  const age = now - g.startedAt;
  return r.phase === "results" && age >= 440 && age < 3040;
}

export function frameCast(
  camera: T.PerspectiveCamera,
  r: PublicRoom,
  now: number,
  aspect: number,
  motion: boolean,
) {
  const age = now - r.game!.startedAt;
  const width = Math.max(4.8, r.players.length * 1.04 + 0.42);
  const tangent = Math.max(0.435, width / (6.8 * aspect));
  const zoom =
    motion && r.phase === "results"
      ? 1 + 0.12 * (1 - T.MathUtils.smoothstep(age, 440, 1130))
      : 1;
  if (
    camera.aspect !== aspect ||
    camera.zoom !== zoom ||
    camera.fov !== T.MathUtils.radToDeg(2 * Math.atan(tangent))
  ) {
    camera.aspect = aspect;
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(tangent));
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  camera.position.set(0, 2.5, 6.95);
  camera.rotation.set(-0.14, 0, 0);
}

export function broadcast(stage: T.Group, key: T.DirectionalLight) {
  const beamShape = new T.CylinderGeometry(0.15, 1.24, 5.6, 20, 1, true);
  const glow = new T.MeshBasicMaterial({
    color: 0xffdb8a,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const cues = Array.from({ length: 8 }, () => {
    const beam = new T.Mesh(beamShape, glow);
    const bomb = model("ink");
    bomb.scale.setScalar(0.4);
    stage.add(beam, bomb);
    return { bomb, beam };
  });
  const prize = buildCrown(stage);
  const riser = new T.Mesh(
    new RoundedBoxGeometry(2, 0.36, 2, 2, 0.075),
    new T.MeshLambertMaterial({ color: 0x285061 }),
  );
  const trim = new T.Mesh(
    new RoundedBoxGeometry(2.005, 0.04, 2.005, 1, 0.018),
    new T.MeshBasicMaterial({ color: 0xffbf72 }),
  );
  trim.position.y = 0.05;
  riser.add(trim);
  stage.add(riser);
  riser.position.set(0, 0.182, -1.13);
  const warm = new T.Color(0xffe5ce),
    gold = new T.Color(0xffbd5e),
    orange = new T.Color(0xff762c);
  return (r: PublicRoom, now: number, wide: boolean, actors: T.Group[]) => {
    const g = r.game;
    const age = g ? Math.max(0, now - g.startedAt) : 0;
    const remaining = (g?.deadline ?? now) - now;
    const question = r.phase === "question";
    const pulse =
      question && remaining <= 3000
        ? 0.5 + 0.5 * Math.cos(remaining * 0.009)
        : 0;
    const rise = question ? 1 - T.MathUtils.smoothstep(age, 0, 540) : 0;
    key.color.copy(g?.isFinale ? gold : warm).lerp(orange, pulse * 0.74);
    key.intensity = 1.93 + rise * 0.74 + pulse * 0.5;
    riser.visible = wide;
    riser.scale.set(Math.max(3, r.players.length * 1.05), 1, 1.7);
    prize.visible = false;
    for (const { beam, bomb } of cues) beam.visible = bomb.visible = false;
    if (!g) return;
    const actor = (id: string) =>
      actors[r.players.findIndex((p) => p.id === id)];
    if (wide && r.phase === "results") {
      const old = g.ranking.find(
        (p) =>
          p.previousRank === 1 &&
          p.score >
            (g.result?.players.find((a) => a.playerId === p.id)?.total ?? 0),
      );
      const leader = g.ranking.find((p) => p.rank === 1);
      const from = old && actor(old.id),
        to = leader && actor(leader.id);
      if (old && from?.visible && to?.visible && old.rank !== 1 && age < 1910) {
        const u = T.MathUtils.smoothstep(age, 920, 1910);
        prize.visible = true;
        prize.position.lerpVectors(from.position, to.position, u);
        prize.position.y += 2.61 + 1.12 * Math.sin(Math.PI * u);
        prize.rotation.set(
          0,
          u * Math.PI * 2,
          -0.2 + 0.4 * Math.sin(Math.PI * u),
        );
      }
    }
    if (r.phase === "sabotage-reveal") {
      const u = T.MathUtils.smoothstep(
        age,
        130,
        Math.max(600, age + remaining - 530),
      );
      glow.opacity =
        0.16 *
        Math.sin(
          Math.PI * T.MathUtils.clamp(age / (age + remaining || 1), 0, 1),
        );
      g.sharedAttacks.forEach((a, i) => {
        const cue = cues[i],
          to = actor(a.targetId),
          from = actor(a.attackerId);
        if (!cue || a.outcome !== "applied" || !to?.visible) return;
        cue.beam.visible = true;
        cue.beam.position.copy(to.position);
        cue.beam.position.y += 2.8;
        if (a.abilityId !== "ink" || !from?.visible || u >= 1) return;
        cue.bomb.visible = true;
        cue.bomb.position.lerpVectors(from.position, to.position, u);
        cue.bomb.position.y +=
          1.45 + u * 0.52 + (1.58 + 0.12 * (i % 3)) * Math.sin(Math.PI * u);
        cue.bomb.position.z += 0.64;
        cue.bomb.rotation.z = u * 6.28;
      });
    } else if (rise > 0) {
      glow.opacity = 0.105 * rise;
      actors.forEach((actor, i) => {
        if (!actor.visible) return;
        const beam = cues[i].beam;
        beam.visible = true;
        beam.position.copy(actor.position);
        beam.position.y = 2.8;
      });
    }
  };
}
