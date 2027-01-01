/**
 * Poses for DiceBear's Voxel Bot. `withPoses` takes its definition and adds the
 * components `pose` (the body), `arms`, `item` and `chair`.
 *
 * DiceBear picks every variant independently. So everything that depends on a
 * pick is a part of its own, all parts are referenced, and every variant hides
 * the parts that do not go with it. A part is drawn if no pick hides it.
 */
import { ARMS, SIDES, STATES, usesOf } from './arms.js';
import { animated, colored, translated } from './draw.js';
import { ITEMS, ITEM_COLORS } from './items.js';
import { box, component, group } from './voxel.js';

/** The first pose is the default. */
const POSES = ['standing', 'sitting', 'chair'];
const SEATED = ['sitting', 'chair'];
/**
 * Names that only the related styles have, and what bots do instead. DiceBear
 * ignores unknown names, so settings shared with those styles would otherwise
 * draw nothing at all.
 */
const FALLBACKS = { pose: { lying: 'sitting' }, item: { cup: 'oilCan' } };

const TORSO_BOTTOM = 106.1;
/** How far the body sinks when sitting on the floor. */
const SIT = 8;
/** Left edges of the legs, and how much further out the feet start. */
const LEGS = [44.5, 64.5];
const FEET = [36, 61];

const shadow = (d) => ({
  name: 'path',
  type: 'element',
  attributes: { d, fill: '#000000', 'fill-opacity': '.08' },
});

/** Places boxes by their distance in front of the torso. */
const ahead = (floor) => (x, w, h, depth, distance, lift = 0) =>
  box(x - distance, floor + distance * 0.8 - lift - h, w, h, depth);

/** Legs stretched out towards the viewer, soles in front. */
const sittingLegs = () => {
  const at = ahead(TORSO_BOTTOM);
  return LEGS.flatMap((x, i) => [
    ...at(x, 10, 8, 10, 10),
    // Low enough to leave the legs in sight.
    ...at(FEET[i] + 2.5, 20, 8.5, 5, 15),
  ]);
};

/** Where the feet are when standing, so the bot fits on other seats too. */
const CHAIR_FLOOR = 118.8;
const SEAT = CHAIR_FLOOR - TORSO_BOTTOM;

const chairLegs = () => {
  const at = ahead(CHAIR_FLOOR);
  return LEGS.flatMap((x, i) => [
    // The shins stand on the feet, so they are drawn over them.
    ...at(FEET[i] + 2.5, 20, 5, 8.5, 9.5),
    ...at(x, 10, SEAT - 5, 6, 8, 5),
    ...at(x, 10, 8, 8, 8, SEAT),
  ]);
};

function chairs() {
  const at = ahead(CHAIR_FLOOR);
  const legs = (distance) => [35, 82].flatMap((x) => at(x, 3, SEAT - 3, 3, distance));
  const seat = at(35, 50, 3, 13, 2, SEAT - 3);
  return {
    wooden: [
      colored('chair', [...at(35, 50, 32, 2, -9, SEAT), ...legs(-8), ...legs(2), ...seat]),
    ],
    stool: [colored('chair', [...at(39, 42, SEAT - 3, 10, 0), ...seat])],
  };
}

/** Hips that stay where they are when the body moves up in an animation. */
const hips = () => colored('accent', box(40.5, TORSO_BOTTOM - 5.5, 38.5, 5, 6));

const changed = (what) => new Error(`Voxel Bot has changed: ${what}`);
const starts = (...starts) => (element) =>
  starts.some((start) => element.attributes?.d?.startsWith(start));
const capitalize = (name) => name[0].toUpperCase() + name.slice(1);

/**
 * Collects parts. `when` lists the variants a part goes with, by component; a
 * component that is not listed does not matter.
 */
function createParts() {
  const parts = {};
  return {
    add(name, elements, when) {
      parts[name] = { elements, when };
      return component(name);
    },
    hiddenBy: (owner, variant) =>
      Object.keys(parts).filter((name) =>
        parts[name].when[owner] && !parts[name].when[owner].includes(variant)),
    components: (size) =>
      Object.fromEntries(Object.entries(parts).map(([name, { elements }]) => [
        name,
        { ...size, variants: { default: { elements } } },
      ])),
  };
}

/** Plays the animations of a group backwards, so that they cancel out. */
const reversed = (animations = []) =>
  animations.map(({ tracks, ...animation }) => ({
    ...animation,
    tracks: Object.fromEntries(Object.entries(tracks).map(([track, { keyframes }]) => {
      if (!track.startsWith('translate')) throw changed(`the body has a ${track} animation`);
      return [track, { keyframes: keyframes.map((k) => ({ ...k, value: 0 - k.value })) }];
    })),
  }));

/**
 * Splits the arms off the body. Returns its new children: the arms that are
 * below the head stay where the original ones are, the others go to the end.
 */
function splitBody(add, body) {
  const elements = [...body.children];
  /** Adds a part for every use of every state that has a drawing for `key`. */
  const states = (side, key, name) =>
    Object.entries(STATES).flatMap(([state, drawings]) =>
      drawings[key]
        ? usesOf(side, state).map(({ suffix, when }) =>
            add(`${side}${capitalize(state)}${name}${suffix}`, drawings[key](side),
              state === 'down' ? { ...when, pose: SEATED } : when))
        : []);

  const replace = (test, count, what, build) => {
    const at = elements.findIndex(test);
    const old = elements.slice(at, at + count);
    if (at < 0 || old.length !== count || old.some((e) => e.type !== 'element')) {
      throw changed(`no ${what}`);
    }
    elements.splice(at, count, ...build(old));
  };
  const standing = { pose: ['standing'] };
  for (const [side, { down }] of Object.entries(SIDES)) {
    const original = (name, old) =>
      usesOf(side, 'down').map(({ suffix, when }) =>
        add(`${side}${name}${suffix}`, old, { ...when, ...standing }));
    // Each prong is a box, its top and its side.
    replace(starts(`M${down} 105.7`), 6, `${side} claw`, (old) => original('Claw', old));
    replace(starts(`M${down} 85.7`), side === 'right' ? 4 : 5, `${side} arm`, (old) => {
      const hip = colored('accent', states(side, 'hip', 'HipClaw'));
      const arms = colored('body', states(side, 'shoulder', 'Arm'));
      // Whatever is further right is closer to the viewer.
      return [...original('Arm', old), ...(side === 'right' ? [arms, hip] : [hip, arms])];
    });
  }
  // The shadow of the torso on both legs and, if it is lowered, on the right claw.
  const [lowered] = usesOf('right', 'down');
  const shadows = {
    leftLegShadow: ['M64.5 106.1', standing],
    rightClawShadow: ['M39.5 106.1', { ...lowered.when, ...standing }],
    rightLegShadow: ['M44.5 106.1', standing],
  };
  for (const [name, [start, when]] of Object.entries(shadows)) {
    replace(starts(start), 1, name, (old) => [add(name, old, when)]);
  }

  const standStill = (children) =>
    group([colored('accent', children)], { animations: reversed(body.animations) });
  const sides = Object.keys(SIDES);
  return [
    ...elements,
    add('sittingLegs', [standStill(sittingLegs())], { pose: ['sitting'] }),
    add('chairLegs', [standStill(chairLegs())], { pose: ['chair'] }),
    colored('body', sides.flatMap((side) => states(side, 'forearm', 'Forearm'))),
    add('heldItem', [component('item')], { arms: ['holding'] }),
    colored('accent', sides.flatMap((side) => states(side, 'claw', 'FrontClaw'))),
  ];
}

/** Returns a copy of the definition with poses added. */
export function withPoses(definition) {
  const posed = structuredClone(definition);
  const { canvas, components } = posed;
  const size = { width: canvas.width, height: canvas.height };
  const { add, ...parts } = createParts();

  const original = canvas.elements.find((e) => e.name === 'g' && e.children);
  if (!original) throw changed('no body group on the canvas');
  const body = { ...original, children: splitBody(add, original) };
  const [ground, ...figure] = canvas.elements.map((e) => (e === original ? body : e));

  const still = Object.keys(ARMS).filter((name) => name !== 'cheering');
  /** Everything that leaves the floor when cheering. */
  const hopping = (name, elements) => [
    add(`${name}Figure`, elements, { arms: still }),
    add(`${name}HoppingFigure`,
      [animated('hop', 0.9, { translateY: [[0, 0], [50, -2.5]] }, elements)],
      { arms: ['cheering'] }),
  ];
  const drawings = {
    standing: [ground, ...hopping('standing', figure)],
    sitting: [
      shadow('M21 127h49L96 106.2H47z'),
      ...hopping('sitting', [translated([0, SIT], [hips(), body])]),
    ],
    chair: [
      shadow('M27 127.5H78L103 107.5H52z'),
      component('chair'),
      ...hopping('chair', [hips(), body]),
    ],
  };

  const variantsOf = (owner, drawings) =>
    Object.fromEntries(Object.entries(drawings).map(([name, elements]) => {
      const hides = parts.hiddenBy(owner, name);
      return [name, { elements, ...(hides.length ? { hides } : {}) }];
    }));
  /** Other variants are only drawn on request, so that seeds keep their avatar. */
  const onRequest = (variants) =>
    Object.fromEntries(Object.entries(variants).map(([name, variant], i) =>
      [name, { weight: i === 0 ? 1 : 0, ...variant }]));

  /** Adds the fallbacks, which are never picked unless they are asked for. */
  const withFallbacks = (owner, variants) => ({
    ...variants,
    ...Object.fromEntries(Object.entries(FALLBACKS[owner]).map(([name, instead]) =>
      [name, { ...variants[instead], weight: 0 }])),
  });

  Object.assign(components, parts.components(size), {
    pose: {
      ...size,
      variants: withFallbacks('pose', onRequest(variantsOf('pose',
        Object.fromEntries(POSES.map((pose) => [pose, drawings[pose]]))))),
    },
    // Draws nothing, as the arms are spread over two layers.
    arms: {
      ...size,
      variants: onRequest(variantsOf('arms',
        Object.fromEntries(Object.keys(ARMS).map((name) => [name, []])))),
    },
    item: {
      ...size,
      variants: withFallbacks('item', variantsOf('item',
        Object.fromEntries(Object.entries(ITEMS).map(([name, draw]) => [name, draw()])))),
    },
    chair: { ...size, variants: variantsOf('chair', chairs()) },
  });
  posed.colors = {
    ...posed.colors,
    item: { values: ITEM_COLORS },
    chair: { values: ['#a9744f', '#80553a', '#c9a27a', '#5f6b7a', '#e9e2d6'] },
  };
  canvas.elements = [component('pose')];
  return posed;
}
