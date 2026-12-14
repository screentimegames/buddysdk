import { test } from 'bun:test';
import assert from 'node:assert/strict';
import {
  QUADRUPED_BONE_LIST, QUADRUPED_MARKER, checkQuadruped, markedQuadruped, readGlbJson, type GltfJson,
} from '../src/quadruped.ts';
import { QUADRUPED_WALK_LEGS, quadrupedWalk, quadrupedWalkSpeed } from '../src/quadruped-walk.ts';
import { buildBoxPupVrm } from '../examples/boxpup/make.ts';

type Node = { name?: string; translation?: number[]; rotation?: number[] };
/** Box Pup's JSON, fresh each time, and a way to reach a humanoid bone's node. */
function pup() {
  const g = readGlbJson(buildBoxPupVrm()) as GltfJson & { nodes: Node[] };
  const vrm = g.extensions!.VRMC_vrm as { humanoid: { humanBones: Record<string, { node: number }> }; extras?: Record<string, unknown> };
  const bone = (b: string) => g.nodes[vrm.humanoid.humanBones[b]!.node]!;
  return { g, vrm, bone };
}

test('Box Pup meets the profile, carries the marker, and has all 19 bones', () => {
  const { g } = pup();
  const r = checkQuadruped(g);
  assert.deepEqual(r.errors, []);
  assert.ok(r.ok);
  assert.equal(r.facts.marker, QUADRUPED_MARKER);
  assert.ok(markedQuadruped(g));
  assert.equal(QUADRUPED_BONE_LIST.length, 19);
});

test('the shape decides, not the marker: unmarked Box Pup still passes', () => {
  const { g, vrm } = pup();
  delete vrm.extras;
  assert.equal(markedQuadruped(g), false);
  assert.ok(checkQuadruped(g).ok);
});

test('front legs in a T-pose (a biped\'s arms) fail, and a marked file says the marker is wrong first', () => {
  const { g, bone } = pup();
  for (const [s, x] of [['left', 1], ['right', -1]] as const) for (const b of ['UpperArm', 'LowerArm', 'Hand']) bone(s + b).translation = [0.1 * x, 0, 0];
  const r = checkQuadruped(g);
  assert.equal(r.ok, false);
  assert.match(r.errors[0]!, /marked buddyProfile "quadruped"/);
  assert.ok(r.errors.some((e) => /front left leg does not hang down/.test(e)), r.errors.join('\n'));
  assert.ok(r.errors.some((e) => /front left paw is off the ground/.test(e)));
});

test('an upright spine (a biped\'s back) fails', () => {
  const { g, bone } = pup();
  bone('spine').translation = [0, 0.1, 0];
  bone('chest').translation = [0, 0.1, 0];
  assert.ok(checkQuadruped(g).errors.some((e) => /the back stands up/.test(e)));
});

test('left must be +X, rest must be unrotated, and every bone must be there', () => {
  const a = pup();
  for (const b of ['UpperArm', 'UpperLeg']) { const l = a.bone(`left${b}`).translation!, r = a.bone(`right${b}`).translation!; a.bone(`left${b}`).translation = r; a.bone(`right${b}`).translation = l; }
  assert.ok(checkQuadruped(a.g).errors.some((e) => /must be on \+X/.test(e)));
  const b = pup();
  b.bone('neck').rotation = [0.2, 0, 0, Math.sqrt(1 - 0.04)];
  assert.ok(checkQuadruped(b.g).errors.some((e) => /rest rotation is not zero on: neck/.test(e)));
  const c = pup();
  delete c.vrm.humanoid.humanBones.leftHand;
  assert.match(checkQuadruped(c.g).errors.join('\n'), /missing humanoid bones: leftHand/);
  assert.match(checkQuadruped({ nodes: [] }).errors[0]!, /not a VRM 1.0 file/);
});

test('readGlbJson refuses what is not a GLB', () => {
  assert.throws(() => readGlbJson(new Uint8Array(32)), /not a GLB/);
});

test('the walk: unit rotations, one cycle repeats, standing still is no motion, paws land a quarter apart', () => {
  const rate = 1.6;
  for (let i = 0; i < 40; i++) {
    const t = i * 0.037, a = quadrupedWalk(t, { rate }), b = quadrupedWalk(t + 1 / rate, { rate });
    for (const [bone, q] of Object.entries(a.rotations)) {
      assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-9, `${bone} not a unit quaternion`);
      const p = b.rotations[bone as keyof typeof b.rotations]!;
      assert.ok(q.every((v, k) => Math.abs(v - p[k]!) < 1e-9), `${bone} does not repeat after one cycle`);
    }
  }
  for (const q of Object.values(quadrupedWalk(0.3, { amount: 0 }).rotations)) assert.ok(Math.abs(q[3] - 1) < 1e-12);
  assert.deepEqual(QUADRUPED_WALK_LEGS.map((l) => l.at), [0, 0.25, 0.5, 0.75]);
  assert.equal(quadrupedWalkSpeed(0.25, { amount: 0 }), 0);
  assert.ok(quadrupedWalkSpeed(0.25) > 0.3 && quadrupedWalkSpeed(0.25) < 1);
});

test('a malformed file is a failed report, never a throw', () => {
  const good = readGlbJson(new Uint8Array(buildBoxPupVrm()));
  const nodes = good.nodes ?? [];
  const bad: unknown[] = [null, 5, [], {}, { ...good, nodes: 7 },
    { ...good, nodes: nodes.map((n) => ({ ...n, children: 'abc' })) },
    { ...good, nodes: nodes.map((n) => ({ ...n, matrix: 5 })) },
    { ...good, nodes: [...nodes, ...Array.from({ length: 200_000 }, (_, i) => ({ children: [nodes.length + i + 1] }))], scenes: [{ nodes: [nodes.length] }], scene: 0 }];
  for (const g of bad) assert.equal(checkQuadruped(g as never).ok, false);
});

test('readGlbJson says what is wrong with a bad file', () => {
  const glb = new Uint8Array(buildBoxPupVrm());
  assert.throws(() => readGlbJson(new Uint8Array(0)), /not a GLB file/);
  assert.throws(() => readGlbJson(glb.slice(0, 60)), /cut short/);
  const broken = glb.slice(); broken[20] = 0x21;
  assert.throws(() => readGlbJson(broken), /not valid JSON/);
});
