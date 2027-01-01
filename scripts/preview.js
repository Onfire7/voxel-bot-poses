/** Writes preview.html: every pose with every gesture, the items, then random seeds. */
import { writeFileSync } from 'node:fs';
import { Avatar, Style } from '@dicebear/core';
import definition from '../dist/voxel-bot-poses.json' with { type: 'json' };

const style = new Style(definition);
const img = (options) =>
  `<img width="180" height="180" alt="" src="${new Avatar(style, { animation: true, ...options }).toDataUri()}">`;
const [poses, arms, items] = ['pose', 'arms', 'item']
  .map((name) => Object.keys(definition.components[name].variants));
const seeds = Array.from({ length: 18 }, (_, i) => `seed-${i}`);

const section = (title, items) => `<h2>${title}</h2><div>${items.join('')}</div>`;
const html = `<!doctype html><meta charset="utf-8"><title>Voxel Bot Poses preview</title>
<style>body{font:16px system-ui;margin:16px}div{display:flex;flex-wrap:wrap;gap:6px}h2{font-size:18px}</style>
${poses.map((poseVariant) => section(`Pose: ${poseVariant}`, arms.map((armsVariant) =>
  img({ seed: poseVariant + armsVariant, poseVariant, armsVariant })))).join('')}
${section('Items', items.map((itemVariant) =>
  img({ seed: itemVariant, armsVariant: 'holding', itemVariant })))}
${section('Random', seeds.map((seed) => img({ seed, poseVariant: poses, armsVariant: arms })))}`;
writeFileSync(new URL('../preview.html', import.meta.url), html);
