const SCENES = [
  ['lagon', 0, 0, 54, 24], ['perles', 54, 0, 46, 16], ['cabriolet', 54, 16, 46, 22],
  ['satin', 0, 24, 32, 20], ['piscine', 32, 24, 22, 20], ['sorbet', 54, 38, 46, 17],
  ['terrasse', 0, 44, 42, 25], ['parasols', 42, 44, 12, 25], ['plage', 54, 55, 46, 25],
  ['rose', 0, 69, 32, 31], ['yacht', 32, 69, 22, 31], ['hublot', 54, 80, 46, 20]
];
const TILTS = [-7, 5, -4, 8, -6, 3, 6, -3];
const JITTER = [-.09, .08, -.04, .10, -.07, .04, 0];

export const wallSizes = {iPhone: [1290, 2796], iPad: [2048, 2732], MacBook: [2880, 1800]};
export const sceneSource = name => `assets/vision-board/${name}.jpg`;

export function composition(cards, width, height, clock = false) {
  const landscape = width > height;
  const scenes = SCENES.map(([name, x, y, w, h]) => landscape
    ? {name, x: y, y: x, w: h, h: w}
    : {name, x, y, w, h});

  const count = cards.length;
  if (!count) return {scenes, stickers: []};
  const top = clock ? .15 : 0;
  const fieldHeight = height * (1 - top);
  const rows = Math.max(1, Math.min(count, Math.round(Math.sqrt(count * fieldHeight / width))));
  const rowHeight = fieldHeight / rows;
  const stickers = [];
  for (let row = 0; row < rows; row++) {
    const first = Math.round(row * count / rows);
    const last = Math.round((row + 1) * count / rows);
    const cellWidth = width / (last - first);
    for (let index = first; index < last; index++) {
      const jitter = JITTER[(index + row * 2) % JITTER.length];
      const x = (index - first + .5 + jitter) * cellWidth / width;
      const y = top + (row + .5 + JITTER[(index * 3 + 2) % JITTER.length]) * rowHeight / height;
      const angle = TILTS[index % TILTS.length];
      const size = Math.min(cellWidth, rowHeight) * (1.02 + jitter * .55);
      const radians = Math.abs(angle) * Math.PI / 180;
      const margin = Math.min(x * width, (1 - x) * width, y * height, (1 - y) * height);
      const safeSize = margin * 1.89 / (Math.cos(radians) + Math.sin(radians));
      stickers.push({card: cards[index], x: x * 100, y: y * 100, size: Math.min(size, safeSize), angle});
    }
  }
  return {scenes, stickers};
}

export function loadImage(source, cors = false) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timeout = setTimeout(() => finish(false), 7000);
    function finish(ok) {
      clearTimeout(timeout);
      image.onload = image.onerror = null;
      if (ok) resolve(image);
      else {
        image.removeAttribute('src');
        reject(Error('Photo inaccessible.'));
      }
    }
    if (cors) image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = source;
  });
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export async function cutout(source, photoServers) {
  let image;
  if (source.startsWith('data:')) image = await loadImage(source);
  else {
    try { image = await loadImage(source, true); }
    catch {
      const route = '/.netlify/functions/vision-photo?' + new URLSearchParams({url: source});
      image = await Promise.any(photoServers.map(server => loadImage(server + route, true)));
    }
  }
  const scale = Math.min(1, 640 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d', {willReadFrequently: true});
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  const bounds = removeBackdrop(pixels.data, width, height);
  if (!bounds) throw Error('Le fond est trop chargé. Essaie une photo sur fond uni ou un PNG détouré.');
  context.putImageData(pixels, 0, 0);
  const cropped = makeCanvas(bounds.w, bounds.h);
  cropped.getContext('2d').drawImage(canvas, bounds.x, bounds.y, bounds.w, bounds.h, 0, 0, bounds.w, bounds.h);
  return cropped.toDataURL('image/png');
}

export function removeBackdrop(data, width, height) {
  const count = width * height;
  const edge = [];
  for (let x = 0; x < width; x++) edge.push(x, count - width + x);
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1);
  const alpha = index => data[index * 4 + 3];
  if (edge.filter(index => alpha(index) < 16).length < edge.length * .40) {
    const background = [0, 1, 2].map(channel => {
      const values = edge.map(index => data[index * 4 + channel]).sort((a, b) => a - b);
      return values[Math.floor(values.length / 2)];
    });
    const [red, green, blue] = background;
    function distance(index) {
      const pixel = index * 4;
      return Math.max(Math.abs(data[pixel] - red), Math.abs(data[pixel + 1] - green), Math.abs(data[pixel + 2] - blue));
    }
    if (edge.filter(index => distance(index) < 26).length < edge.length * .72) return null;
    const seen = new Uint8Array(count);
    const queue = new Int32Array(count);
    let start = 0, end = 0;
    function add(index) {
      if (seen[index]) return;
      seen[index] = 1;
      if (alpha(index) < 16 || distance(index) < 37) queue[end++] = index;
    }
    edge.forEach(add);
    while (start < end) {
      const index = queue[start++];
      const delta = distance(index);
      data[index * 4 + 3] *= Math.max(0, (delta - 23) / 14);
      if (delta >= 30) continue;
      if (index % width) add(index - 1);
      if (index % width < width - 1) add(index + 1);
      if (index >= width) add(index - width);
      if (index < count - width) add(index + width);
    }
  }
  let left = width, top = height, right = -1, bottom = -1, visible = 0;
  for (let index = 0; index < count; index++) {
    if (alpha(index) < 20) continue;
    const x = index % width, y = Math.floor(index / width);
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
    visible++;
  }
  if (visible < count * .008 || visible > count * .88) return null;
  return {x: left, y: top, w: right - left + 1, h: bottom - top + 1};
}

function cover(context, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const sw = width / scale, sh = height / scale;
  context.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height);
}

export async function wallpaper(device, photos) {
  const [width, height] = wallSizes[device];
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d');
  const figures = await Promise.all(photos.map(async ({card, source}) => ({card, image: await loadImage(source)})));
  const layout = composition(figures, width, height, device === 'iPhone');
  const scenes = await Promise.all(layout.scenes.map(scene => loadImage(sceneSource(scene.name))));
  layout.scenes.forEach(({x, y, w, h}, index) => {
    cover(context, scenes[index], x * width / 100, y * height / 100, w * width / 100, h * height / 100);
  });
  context.fillStyle = '#fbe5c318';
  context.fillRect(0, 0, width, height);
  for (const {card: {image}, x, y, size, angle} of layout.stickers) {
    const scale = size / Math.max(image.width, image.height);
    const w = image.width * scale, h = image.height * scale;
    context.save();
    context.translate(width * x / 100, height * y / 100);
    context.rotate(angle * Math.PI / 180);
    context.shadowColor = 'rgba(64, 30, 18, .42)';
    context.shadowBlur = size * .07;
    context.shadowOffsetY = size * .035;
    context.drawImage(image, -w / 2, -h / 2, w, h);
    context.restore();
  }
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Le fond d’écran n’a pas pu être créé.')), 'image/jpeg', .94));
}
