const SCENES = [
  ['lagon', 'terrasse', 'perles', 'piscine'],
  ['cabriolet', 'satin', 'parasols', 'plage'],
  ['rose', 'yacht', 'hublot', 'sorbet']
];
const SCENE_LAYOUTS = [
  [[0, 0, 64, 100], [62, 0, 38, 55], [62, 53, 38, 47], [46, 27, 26, 34]],
  [[0, 0, 61, 63], [59, 0, 41, 63], [0, 61, 100, 39], [64, 50, 27, 34]],
  [[41, 0, 59, 100], [0, 0, 43, 46], [0, 44, 43, 56], [21, 51, 30, 31]]
];
const SLOTS = [
  [39, 49, 30, -10], [61, 43, 31, 8], [57, 65, 30, -6], [35, 70, 28, 6],
  [74, 67, 23, 12], [24, 44, 24, -7], [49, 24, 24, -8], [75, 29, 24, 9]
];

export const wallSizes = {iPhone: [1290, 2796], iPad: [2048, 2732], MacBook: [2880, 1800]};
export const sceneSource = name => `assets/vision-board/${name}.jpg`;

export function boardPages(cards) {
  const count = Math.max(1, Math.ceil(cards.length / SLOTS.length));
  return Array.from({length: count}, (_, page) =>
    cards.slice(Math.floor(page * cards.length / count), Math.floor((page + 1) * cards.length / count)));
}

export function composition(cards, page = 0, clock = false) {
  const theme = page % SCENES.length;
  const cycle = Math.floor(page / SCENES.length);
  const scenes = SCENE_LAYOUTS[(theme + cycle) % SCENE_LAYOUTS.length].map(([x, y, w, h], index) =>
    ({x, y, w, h, name: SCENES[theme][(index + cycle) % SCENES[theme].length]}));
  const stickers = cards.map((card, index) => {
    const [baseX, y, size, tilt] = SLOTS[index];
    const x = page % 2 ? 100 - baseX : baseX;
    return {card, x, y: clock ? 20 + y * .78 : y, size, angle: page % 2 ? -tilt : tilt};
  });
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
  const pages = boardPages(figures);
  const panels = pages.length;
  const sceneNames = new Set(pages.flatMap((cards, page) => composition(cards, page).scenes.map(scene => scene.name)));
  const scenes = Object.fromEntries(await Promise.all([...sceneNames].map(async name => [name, await loadImage(sceneSource(name))])));
  const columns = Math.min(panels, Math.max(1, Math.round(Math.sqrt(panels * width / height))));
  const rows = Math.ceil(panels / columns);
  for (let row = 0; row < rows; row++) {
    const cells = Math.min(columns, panels - row * columns);
    for (let column = 0; column < cells; column++) {
      const page = row * columns + column;
      const w = width / cells, h = height / rows;
      context.save();
      context.translate(column * w, row * h);
      const layout = composition(pages[page], page, device === 'iPhone' && row === 0);
      for (const {x, y, w: sw, h: sh, name} of layout.scenes) {
        cover(context, scenes[name], x * w / 100, y * h / 100, sw * w / 100, sh * h / 100);
      }
      for (const {card: {image}, x, y, size, angle} of layout.stickers) {
        const scale = Math.min(w, h) * size / 100 / Math.max(image.width, image.height);
        const iw = scale * image.width, ih = scale * image.height;
        context.save();
        context.translate(w * x / 100, h * y / 100);
        context.rotate(angle * Math.PI / 180);
        context.shadowColor = 'rgba(64, 30, 18, .42)';
        context.shadowBlur = w * .015;
        context.shadowOffsetY = h * .008;
        context.drawImage(image, -iw / 2, -ih / 2, iw, ih);
        context.restore();
      }
      context.restore();
    }
  }
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Le fond d’écran n’a pas pu être créé.')), 'image/jpeg', .94));
}
