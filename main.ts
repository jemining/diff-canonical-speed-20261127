import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from './solve.js';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const cases: unknown = JSON.parse(readFileSync(join(input, 'cases.json'), 'utf8'));
if (!Array.isArray(cases)) throw new TypeError('Expected an array of cases');
const answers = cases.map((item: unknown) => {
  if (item === null || typeof item !== 'object' || !('input' in item)) {
    throw new TypeError('Expected a case with an input');
  }
  return run(item.input);
});
writeFileSync(join(output, 'answers.json'), JSON.stringify(answers));
