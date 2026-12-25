import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dist = new URL('../dist/', import.meta.url);
const modules = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.mjs'))
  .map(entry => join(entry.parentPath, entry.name));

test('Стартовая страница подключает файлы Покровки 1.12.0', () => {
  const index = readFileSync(new URL('index.html', dist), 'utf8');
  assert.match(index, /Покровка после 20:00[^<]*1\.12\.0/);
  for (const path of ['assets/play.mjs', 'assets/after.css', 'assets/mark.png']) {
    assert.ok(index.includes(path) && existsSync(new URL(path, dist)), path);
  }
});

test('Восстановленные модули разбираются и находят относительные импорты', () => {
  assert.ok(modules.length > 1);
  for (const filename of modules) {
    execFileSync(process.execPath, ['--check', filename]);
    const source = readFileSync(filename, 'utf8');
    const imports = source.matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?)(['"])(\.{1,2}\/[^'"\s]+\.mjs)(?:\?[^'"]*)?\1/g);
    for (const [, , target] of imports) {
      assert.ok(existsSync(new URL(target, pathToFileURL(filename))), `${fileURLToPath(dist)}: ${filename} → ${target}`);
    }
  }
});

test('Доступны фотографии 14 локаций и 12 дворов', () => {
  for (let location = 1; location <= 14; location += 1) {
    assert.ok(existsSync(new URL(`views/loc${location}.jpg`, dist)), `Локация ${location}`);
  }
  for (let courtyard = 0; courtyard < 12; courtyard += 1) {
    assert.ok(existsSync(new URL(`views/yard${courtyard}.jpg`, dist)), `Двор ${courtyard}`);
  }
});
