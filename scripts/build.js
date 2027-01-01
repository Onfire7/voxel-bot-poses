import { mkdirSync, writeFileSync } from 'node:fs';
import voxelBot from '@dicebear/styles/voxel-bot.json' with { type: 'json' };
import { createDefinition } from '../src/definition.js';

const target = new URL('../dist/voxel-bot-poses.json', import.meta.url);
mkdirSync(new URL('.', target), { recursive: true });
writeFileSync(target, JSON.stringify(createDefinition(voxelBot)) + '\n');
