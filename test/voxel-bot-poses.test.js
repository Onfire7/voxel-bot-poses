import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Avatar, Style } from '@dicebear/core';
import original from '@dicebear/styles/voxel-bot.json' with { type: 'json' };
import posed from '../dist/voxel-bot-poses.json' with { type: 'json' };
import { createDefinition } from '../src/definition.js';

const before = new Style(original); // Style validates against the schema.
const after = new Style(posed);
const svg = (style, options) => new Avatar(style, options).toString();
const [poses, armsVariants, items] = ['pose', 'arms', 'item']
  .map((name) => Object.keys(posed.components[name].variants));
/** Every combination of pose, arms and, where it matters, item. */
const combinations = poses.flatMap((poseVariant) =>
  armsVariants.flatMap((armsVariant) =>
    armsVariant === 'holding'
      ? items.map((itemVariant) => ({ poseVariant, armsVariant, itemVariant }))
      : [{ poseVariant, armsVariant }]));

/**
 * Every path of an SVG in drawing order, with the fill it inherits from groups
 * and the offset it is drawn at.
 */
function draw(text, inherited) {
  const root = { attributes: '', children: [] };
  const byId = new Map();
  const open = [root];
  for (const [tag, close, name, attributes] of text.matchAll(/<(\/?)(defs|g|path|use)\b([^>]*)>/g)) {
    if (close) {
      open.pop();
      continue;
    }
    const node = { name, attributes, children: [] };
    open.at(-1).children.push(node);
    if (!tag.endsWith('/>')) open.push(node);
    const id = attributes.match(/\sid="([^"]*)"/)?.[1];
    if (id) byId.set(id, node);
  }
  const result = [];
  const walk = (node, fill, [dx, dy]) => {
    const get = (key) => node.attributes.match(new RegExp(`\\s${key}="([^"]*)"`))?.[1];
    const [x, y] = get('transform')?.match(/^translate\((\S+) (\S+)\)$/)?.slice(1).map(Number) ?? [0, 0];
    const at = [dx + x, dy + y];
    fill = get('fill') ?? fill;
    if (node.name === 'path') result.push({ d: get('d'), fill, opacity: get('fill-opacity') ?? 1, at });
    if (node.name === 'use') walk(byId.get(get('href').slice(1)), fill, at);
    for (const child of node.children) if (child.name !== 'defs') walk(child, fill, at);
  };
  walk(root, inherited, [0, 0]);
  return result;
}

test('dist is up to date with the sources', () => {
  assert.deepEqual(posed, JSON.parse(JSON.stringify(createDefinition(original))));
});

test('the default is drawn exactly as Voxel Bot', () => {
  for (let i = 0; i < 300; i++) {
    const options = { seed: `seed-${i}` };
    assert.deepEqual(draw(svg(after, options)), draw(svg(before, options)), options.seed);
  }
});

test('poses and arms are only used on request', () => {
  const picks = (seed, options) => new Avatar(after, { seed, ...options }).toJSON().options;
  for (let i = 0; i < 200; i++) {
    const { poseVariant, armsVariant } = picks(`seed-${i}`);
    assert.deepEqual([poseVariant, armsVariant], ['standing', 'down']);
  }
  const mixed = Array.from({ length: 200 }, (_, i) =>
    picks(`seed-${i}`, { poseVariant: poses, armsVariant: armsVariants }));
  assert.deepEqual(new Set(mixed.map((m) => m.poseVariant)), new Set(poses));
  assert.deepEqual(new Set(mixed.map((m) => m.armsVariant)),
    new Set(armsVariants));
});

test('everything stays on the canvas', () => {
  for (const combination of combinations) {
    for (const { d, at } of draw(svg(after, { seed: 'x', topProbability: 0, ...combination }))) {
      // Generated artwork uses absolute M/L polygons and M..h..v..h rectangles.
      for (const [, px, py] of d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
        const [x, y] = [+px + at[0], +py + at[1]];
        assert.ok(x >= 0 && x <= 128 && y >= 0 && y <= 128,
          `${JSON.stringify(combination)}: ${x} ${y}`);
      }
    }
  }
});

test('the chair can be left out', () => {
  const chair = (options) => svg(after, { seed: 'x', ...options }).includes('id="chair-');
  assert.equal(chair({ poseVariant: 'chair' }), true);
  assert.equal(chair({ poseVariant: 'chair', chairProbability: 0 }), false);
  assert.equal(chair({ poseVariant: 'standing' }), false);
});

for (const pose of poses) {
  test(`${pose}: one arm and one claw per side`, () => {
    for (const combination of combinations.filter((c) => c.poseVariant === pose)) {
      const text = svg(after, { seed: 'x', ...combination });
      const drawn = [...text.matchAll(/data-dicebear-component="(\w+)"/g)].map((m) => m[1]);
      const count = (pattern) => drawn.filter((name) => pattern.test(name)).length;
      const message = JSON.stringify(combination);
      for (const side of ['left', 'right']) {
        assert.equal(count(new RegExp(`^${side}([A-Z][a-z]+)*Arm(Raising)?$`)), 1, message);
        assert.equal(count(new RegExp(`^${side}([A-Z][a-z]+)*Claw(Raising)?$`)), 1, message);
      }
      assert.equal(count(/^item$/), combination.armsVariant === 'holding' ? 1 : 0, message);
    }
  });
}

test('names of the related styles fall back to what bots can do', () => {
  const same = (shared, own) => {
    for (const armsVariant of armsVariants) {
      for (let i = 0; i < 10; i++) {
        const options = { seed: `seed-${i}`, armsVariant };
        assert.deepEqual(
          draw(svg(after, { ...options, ...shared })), draw(svg(after, { ...options, ...own })));
      }
    }
  };
  same({ poseVariant: 'lying' }, { poseVariant: 'sitting' });
  same({ itemVariant: 'cup' }, { itemVariant: 'oilCan' });
  for (let i = 0; i < 300; i++) {
    const options = { seed: `seed-${i}`, armsVariant: 'holding' };
    assert.notEqual(new Avatar(after, options).toJSON().options.itemVariant, 'cup');
  }
});
