import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = join(root, 'assets', 'images', 'logos-app');
const outPath = join(root, 'src', 'components', 'splash', 'splashPaths.ts');
const THRESHOLD = 128;

function readAlpha(path) {
  return sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

function labelComponents(mask, width, height) {
  const labels = new Int32Array(width * height).fill(-1);
  const components = [];
  let next = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x;
      if (!mask[start] || labels[start] >= 0) continue;
      const id = next;
      next += 1;
      const stack = [start];
      labels[start] = id;
      let area = 0;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;

      while (stack.length) {
        const idx = stack.pop();
        const cx = idx % width;
        const cy = Math.floor(idx / width);
        area += 1;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const nidx = ny * width + nx;
            if (!mask[nidx] || labels[nidx] >= 0) continue;
            labels[nidx] = id;
            stack.push(nidx);
          }
        }
      }

      components.push({ id, area, minX, maxX, minY, maxY });
    }
  }

  components.sort((a, b) => b.area - a.area);
  return { labels, components };
}

function pathFromMask(mask, width, height) {
  const visited = new Uint8Array(width * height);
  const at = (x, y) => y * width + x;
  const fits = (x0, x1, y) => {
    for (let x = x0; x < x1; x += 1) {
      const idx = at(x, y);
      if (!mask[idx] || visited[idx]) return false;
    }
    return true;
  };
  const mark = (x0, x1, y) => {
    for (let x = x0; x < x1; x += 1) visited[at(x, y)] = 1;
  };
  const commands = [];

  for (let y = 0; y < height; y += 1) {
    let x = 0;
    while (x < width) {
      const idx = at(x, y);
      if (!mask[idx] || visited[idx]) {
        x += 1;
        continue;
      }

      const x0 = x;
      while (x < width && mask[at(x, y)] && !visited[at(x, y)]) x += 1;
      const x1 = x;
      mark(x0, x1, y);

      let y1 = y + 1;
      while (y1 < height && fits(x0, x1, y1)) {
        mark(x0, x1, y1);
        y1 += 1;
      }

      commands.push(`M${x0} ${y}H${x1}V${y1}H${x0}Z`);
    }
  }

  return commands.join('');
}

function componentPath(labels, components, position, width, height) {
  const component = components[position];
  if (!component) throw new Error(`Falta componente ${position}.`);
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i += 1) {
    mask[i] = labels[i] === component.id ? 1 : 0;
  }
  return {
    d: pathFromMask(mask, width, height),
    center: {
      x: (component.minX + component.maxX) / 2,
      y: (component.minY + component.maxY) / 2,
    },
  };
}

function componentsPath(labels, components, positions, width, height) {
  const ids = new Set(positions.map((position) => {
    const component = components[position];
    if (!component) throw new Error(`Falta componente ${position}.`);
    return component.id;
  }));
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i += 1) {
    mask[i] = ids.has(labels[i]) ? 1 : 0;
  }
  return pathFromMask(mask, width, height);
}

const bodyRaw = await readAlpha(join(assetsDir, 'logo-splash-body.png'));
const coinRaw = await readAlpha(join(assetsDir, 'logo-splash-coin.png'));
const bodyMask = new Uint8Array(bodyRaw.info.width * bodyRaw.info.height);
const coinMask = new Uint8Array(coinRaw.info.width * coinRaw.info.height);

for (let i = 0; i < bodyMask.length; i += 1) {
  bodyMask[i] = bodyRaw.data[i * 4 + 3] >= THRESHOLD ? 1 : 0;
}
for (let i = 0; i < coinMask.length; i += 1) {
  coinMask[i] = coinRaw.data[i * 4 + 3] >= THRESHOLD ? 1 : 0;
}

const body = labelComponents(bodyMask, bodyRaw.info.width, bodyRaw.info.height);
const coin = labelComponents(coinMask, coinRaw.info.width, coinRaw.info.height);
const bodyPath = componentPath(body.labels, body.components, 0, bodyRaw.info.width, bodyRaw.info.height);
const slotPath = componentPath(body.labels, body.components, 1, bodyRaw.info.width, bodyRaw.info.height);
const eyePath = componentPath(body.labels, body.components, 2, bodyRaw.info.width, bodyRaw.info.height);
const coinPath = componentsPath(coin.labels, coin.components, [0, 1], coinRaw.info.width, coinRaw.info.height);

const output = [
  `export const SPLASH_SVG_BODY = { width: ${bodyRaw.info.width}, height: ${bodyRaw.info.height} } as const;`,
  `export const SPLASH_SVG_COIN = { width: ${coinRaw.info.width}, height: ${coinRaw.info.height} } as const;`,
  `export const SPLASH_BODY_PATH = ${JSON.stringify(bodyPath.d)};`,
  `export const SPLASH_SLOT_PATH = ${JSON.stringify(slotPath.d)};`,
  `export const SPLASH_EYE_PATH = ${JSON.stringify(eyePath.d)};`,
  `export const SPLASH_COIN_PATH = ${JSON.stringify(coinPath)};`,
  `export const SPLASH_SLOT_CENTER = { x: ${slotPath.center.x}, y: ${slotPath.center.y} } as const;`,
  `export const SPLASH_EYE_CENTER = { x: ${eyePath.center.x}, y: ${eyePath.center.y} } as const;`,
  '',
].join('\n');

await mkdir(dirname(outPath), { recursive: true });
await writeFile(outPath, output);
console.log({
  body: bodyPath.d.length,
  slot: slotPath.d.length,
  eye: eyePath.d.length,
  coin: coinPath.length,
  slotCenter: slotPath.center,
  eyeCenter: eyePath.center,
});
