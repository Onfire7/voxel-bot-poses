/**
 * What both arms do, independent of the pose.
 *
 * An arm is drawn in two layers: the part at the shoulder is below the head,
 * everything raised or reaching forward is in front of it. Arms and claws have
 * no color of their own, they inherit it from the group they are in.
 */
import { animated, armBox } from './draw.js';
import { box } from './voxel.js';
import { CARRIED, RAISED, SIPPED, sipping, WIDE } from './items.js';

const SIZE = 7.5;
/** Front of a raised arm: the elbow's top, and the wrist. */
const ELBOW = 86;
const WRIST = 71.5;
/** Cheering arms are longer, so that they differ from raised ones. */
const CHEER_WRIST = 66.5;

/**
 * Sides are the avatar's own: its right hand is on the left of the image.
 * `down` is where Voxel Bot draws the arm, `up` where the raised forearm goes:
 * right next to the head, which is wider than the shoulders.
 */
export const SIDES = {
  right: { down: 32.5, up: 14.5 },
  left: { down: 80, up: 99.5 },
};

/** What each arm does, by the `arms` variant. The first is the default. */
export const ARMS = {
  down: { right: 'down', left: 'down' },
  leftUp: { right: 'down', left: 'up' },
  rightUp: { right: 'up', left: 'down' },
  bothUp: { right: 'up', left: 'up' },
  waving: { right: 'wave', left: 'down' },
  cheering: { right: 'cheer', left: 'cheer' },
  onHips: { right: 'hips', left: 'hips' },
  holding: undefined, // Depends on the item, see `usesOf`.
};
const HOLDING = [
  { items: RAISED, right: 'up', left: 'down', suffix: 'Raising' },
  { items: CARRIED, right: 'carry', left: 'carry', suffix: '' },
  { items: WIDE, right: 'grip', left: 'grip', suffix: '' },
  { items: SIPPED, right: 'sip', left: 'sip', suffix: '' },
];

/** When an arm is in a state: `when` is a condition on the picked variants. */
export function usesOf(side, state) {
  const arms = Object.keys(ARMS).filter((name) => ARMS[name]?.[side] === state);
  return [
    ...(arms.length ? [{ suffix: '', when: { arms } }] : []),
    ...HOLDING.filter((holding) => holding[side] === state)
      .map(({ items, suffix }) => ({ suffix, when: { arms: ['holding'], item: items } })),
  ];
}

const cheering = (children) =>
  animated('cheer', 0.9, { translateY: [[0, 0], [50, -4]] }, children);

const wave = (distance, children) => {
  const positions = [[0, 0], [10, distance], [20, 0], [30, distance], [40, 0]];
  return animated('wave', 3, { translateX: positions }, children);
};

/** From the shoulder sideways to the elbow. */
function upperArm(side) {
  const { down, up } = SIDES[side];
  const [from, to] = side === 'right' ? [up, 39.5] : [down, up + SIZE];
  return armBox(from, ELBOW, to - from, SIZE);
}

const forearm = (side, wrist) => armBox(SIDES[side].up, wrist, SIZE, ELBOW - wrist);

/** A claw has two prongs with a gap in between, upright or lying. */
const PRONG = 2.5;
const clawUp = (x, y, depth) =>
  [x, x + SIZE - PRONG].flatMap((at) => box(at, y, PRONG, SIZE, depth));
const clawAcross = (x, y, w, h, depth) =>
  [y + h - PRONG, y].flatMap((at) => box(x, at, w, PRONG, depth));
const claw = (side, wrist) => clawUp(SIDES[side].up, wrist - SIZE, 6);

/** The waving forearm leans outwards in steps. */
const WAVE_X = SIDES.right.up;

/** In front of the chest: arms come from both sides, claws meet the item. */
const FRONT = 95;
const HAND = 5.5;
/** Outer edges of the claws, where the arms end. */
const NARROW = { right: 44.5, left: 65.5 };
const EDGES = { right: 37, left: 72 };
const reaching = (side, grip = NARROW) =>
  side === 'right'
    ? armBox(29.5, FRONT, grip.right - 29.5, SIZE)
    : armBox(grip.left, FRONT, 84.5 - grip.left, SIZE);
/** Flat, so that it does not hide the item. */
const reachingClaw = (side, grip = NARROW) =>
  clawAcross(side === 'right' ? grip.right : grip.left - HAND, FRONT, HAND, SIZE, 1.25);

/** Elbow pointing outwards, claw on the hip. */
const HIPS = { right: 24, left: 88 };
function hipsArm(side) {
  const x = HIPS[side];
  const outer = armBox(x, 86, SIZE, 20);
  return side === 'right'
    ? [...outer, ...armBox(x + SIZE, 86, 8, 6.5)]
    : [...armBox(79.5, 86, x - 79.5, 6.5), ...outer];
}
const hipsClaw = (side) =>
  side === 'right'
    ? clawAcross(HIPS.right + SIZE, 98.5, 8, SIZE, 6)
    : clawAcross(79.5, 98.5, HIPS.left - 79.5, SIZE, 6);

/** Lowered arms are shorter when seated, as the claws would be in the floor. */
const shortArm = (side) => armBox(SIDES[side].down, 85.7, SIZE, 12);
const shortClaw = (side) => clawUp(SIDES[side].down, 97.7, 6);

const bent = (side) => armBox(SIDES[side].down, 85.7, SIZE, 15);

/**
 * How every state is drawn. `shoulder` and `hip`, a claw, are below the head,
 * `forearm` and `claw` in front of it. `down` is for seated bots only, standing
 * ones keep the original artwork.
 */
export const STATES = {
  down: { shoulder: shortArm, hip: shortClaw },
  up: {
    shoulder: upperArm,
    forearm: (side) => forearm(side, WRIST),
    claw: (side) => claw(side, WRIST),
  },
  wave: {
    shoulder: upperArm,
    forearm: () => [
      ...armBox(WAVE_X, 79, SIZE, ELBOW - 79),
      wave(2.5, armBox(WAVE_X - 2.5, WRIST, SIZE, 79 - WRIST)),
    ],
    claw: () => [wave(5, clawUp(WAVE_X - 5, WRIST - SIZE, 6))],
  },
  cheer: {
    shoulder: (side) => [cheering(upperArm(side))],
    forearm: (side) => [cheering(forearm(side, CHEER_WRIST))],
    claw: (side) => [cheering(claw(side, CHEER_WRIST))],
  },
  hips: { shoulder: hipsArm, hip: hipsClaw },
  carry: { shoulder: bent, forearm: (side) => reaching(side), claw: (side) => reachingClaw(side) },
  grip: {
    shoulder: bent,
    forearm: (side) => reaching(side, EDGES),
    claw: (side) => reachingClaw(side, EDGES),
  },
  sip: {
    shoulder: bent,
    forearm: (side) => [sipping(reaching(side))],
    claw: (side) => [sipping(reachingClaw(side))],
  },
};
