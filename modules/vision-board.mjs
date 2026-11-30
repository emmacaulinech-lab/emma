const STAGED_PRODUCTS = [
  ['dior-rosy-glow', /\b169490\b|dior.*rosy[ -]glow/],
  ['soleil-blanc', /\b139680\b|tom ford.*soleil blanc|soleil blanc/],
  ['rhode-blush', /rhode.*pocket blush|pocket blush/],
  ['ysl-blush', /\b164986\b|make me blush.*(?:poudre|powder)/],
  ['dior-skin-glow', /\b174106\b|dior.*forever (?:skin )?glow|forever skin glow/],
  ['dior-blush-liquide', /\b171188\b|forever blush soft filter/]
];
const BACKDROPS = ['lagon', 'parasols', 'terrasse', 'perles', 'yacht', 'piscine', 'satin', 'plage'];
const CROSSINGS = [[63, 54], [52, 45], [53, 56], [39, 43]];
const EDGES = [[0, 0], [30, 23], [50, 48], [79, 72], [100, 100]];

export const wallSizes = {iPhone: [1290, 2796], iPad: [2048, 2732], MacBook: [2880, 1800]};
const sceneSource = name => `assets/vision-board/${name}.jpg`;

export function stagedSource(card) {
  const match = STAGED_PRODUCTS.find(([, pattern]) => pattern.test(`${card.name} ${card.link || ''}`.toLowerCase()));
  return match ? sceneSource(match[0]) : '';
}

export function rotatingSelection(items, limit, rotation) {
  if (items.length <= limit) return items;
  const start = rotation * limit % items.length;
  return Array.from({length: limit}, (_, index) => items[(start + index) % items.length]);
}

function rotateOrder(items, order) {
  if (items.length < 2) return items;
  const offset = order % items.length;
  return offset ? [...items.slice(offset), ...items.slice(0, offset)] : items;
}

export function composition(board, width, height) {
  const landscape = width > height;
  const {staged, stickers, moment, rotation, order = 0} = board;
  if (staged.length > 6 || stickers.length > 2) return fullComposition(board, width, height);
  const entries = rotateOrder([staged[0], null, staged[1], staged[2], staged[3], staged[4], moment, staged[5]], order);
  const scenes = [];
  for (let row = 0; row < CROSSINGS.length; row++) {
    const [upperSplit, lowerSplit] = CROSSINGS[row];
    const [upperLeft, upperRight] = EDGES[row];
    const [lowerLeft, lowerRight] = EDGES[row + 1];
    const upperMid = upperLeft + (upperRight - upperLeft) * upperSplit / 100;
    const lowerMid = lowerLeft + (lowerRight - lowerLeft) * lowerSplit / 100;
    const polygons = [
      [[0, upperLeft], [upperSplit, upperMid], [lowerSplit, lowerMid], [0, lowerLeft]],
      [[upperSplit, upperMid], [100, upperRight], [100, lowerRight], [lowerSplit, lowerMid]]
    ];
    polygons.forEach((polygon, column) => {
      const index = row * 2 + column;
      const points = landscape ? polygon.map(([x, y]) => [y, 100 - x]) : polygon;
      const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
      const x = Math.min(...xs), y = Math.min(...ys);
      const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      const role = entries[index];
      const source = role?.source || sceneSource(BACKDROPS[(index + rotation) % BACKDROPS.length]);
      const clip = points.map(([left, top]) => [(left - x) * 100 / w, (top - y) * 100 / h]);
      scenes.push({x, y, w, h, points, clip, source, card: role?.card, moment: role?.moment});
    });
  }
  return {scenes, stickers: seamStickers(scenes, rotateOrder(stickers, order), width, height, order)};
}

function fullComposition({staged, stickers, moment, order = 0}, width, height) {
  const landscape = width > height;
  const orient = ([x, y]) => landscape ? [y, 100 - x] : [x, y];
  const entries = [...staged];
  entries.splice(Math.ceil(entries.length / 3), 0, null);
  entries.splice(Math.ceil(entries.length * 2 / 3), 0, moment);
  while (entries.length < 8) entries.push(null);
  const orderedEntries = rotateOrder(entries, order);
  const rows = Math.ceil(entries.length / 4);
  const scenes = [];
  let index = 0;
  let top = 0;
  for (let row = 0; row < rows; row++) {
    const columns = Math.ceil((entries.length - index) / (rows - row));
    const bottom = row === rows - 1 ? 100 : (row + 1) * 100 / rows + (row % 2 ? -2 : 2);
    let upperLeft = 0, lowerLeft = 0;
    for (let column = 0; column < columns; column++, index++) {
      const last = column === columns - 1;
      const seam = (column + 1) * 100 / columns;
      const shift = (column + row) % 2 ? -1 : 1;
      const upperRight = last ? 100 : seam + 5 * shift;
      const lowerRight = last ? 100 : seam + 2 * shift;
      const points = [[upperLeft, top], [upperRight, top], [lowerRight, bottom], [lowerLeft, bottom]].map(orient);
      const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
      const x = Math.min(...xs), y = Math.min(...ys);
      const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      const clip = points.map(([left, upper]) => [(left - x) * 100 / w, (upper - y) * 100 / h]);
      const role = orderedEntries[index];
      const source = role?.source || sceneSource(BACKDROPS[index % BACKDROPS.length]);
      scenes.push({x, y, w, h, points, clip, source, card: role?.card, moment: role?.moment});
      upperLeft = upperRight;
      lowerLeft = lowerRight;
    }
    top = bottom;
  }
  return {scenes, stickers: seamStickers(scenes, rotateOrder(stickers, order), width, height, order)};
}

function seamStickers(scenes, stickers, width, height, order) {
  if (!stickers.length) return [];
  const shortSide = Math.min(width, height);
  const size = shortSide * Math.min(.13, .45 / Math.sqrt(stickers.length));
  const margin = size * .62;
  const candidates = scenes.flatMap(({points}) => points.flatMap(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    if ((x1 === x2 && (x1 === 0 || x1 === 100)) || (y1 === y2 && (y1 === 0 || y1 === 100))) return [];
    const length = Math.hypot((x2 - x1) * width / 100, (y2 - y1) * height / 100);
    const samples = Math.max(2, Math.ceil(length / (size * .4)));
    return Array.from({length: samples}, (_, n) => {
      const t = (n + .5) / samples;
      return {x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t};
    });
  })).filter(({x, y}) =>
    Math.min(x, 100 - x) * width / 100 >= margin &&
    Math.min(y, 100 - y) * height / 100 >= margin
  );
  const distance = (a, b) => ((a.x - b.x) * width) ** 2 + ((a.y - b.y) * height) ** 2;
  const centers = [{x: 50, y: 50}, {x: 31, y: 38}, {x: 68, y: 62}, {x: 62, y: 31}];
  const center = centers[order % centers.length];
  const anchors = candidates.map(point => ({...point, distance: -distance(point, center)}));
  return stickers.map((entry, i) => {
    const best = anchors.reduce((a, b) => b.distance > a.distance ? b : a);
    for (const point of anchors) {
      const spacing = distance(point, best);
      point.distance = i === 0 ? spacing : Math.min(point.distance, spacing);
    }
    return {entry, x: best.x, y: best.y, size: size * (i % 3 === 0 ? 1 : .86), angle: i % 2 ? 10 : -9};
  });
}

export async function harmonizePhoto(source, intensity) {
  const strength = Math.min(1, Math.max(0, Number(intensity) || 0));
  if (!strength) return source;
  const image = await loadImage(source);
  const canvas = makeCanvas(image.width, image.height);
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const light = (pixels.data[index] + pixels.data[index + 1] + pixels.data[index + 2]) / 765;
    const warmth = (.48 + .52 * Math.sin(Math.PI * light)) * strength;
    pixels.data[index] += 19 * warmth + (128 - pixels.data[index]) * .055 * strength;
    pixels.data[index + 1] += 7 * warmth + (128 - pixels.data[index + 1]) * .055 * strength;
    pixels.data[index + 2] -= 8 * warmth - (128 - pixels.data[index + 2]) * .065 * strength;
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/jpeg', .88);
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

export async function cutout(source, photoServers, keepPackshot = false) {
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
  if (!bounds && keepPackshot) return canvas.toDataURL('image/jpeg', .88);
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

export async function wallpaper(device, board) {
  const [width, height] = wallSizes[device];
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d');
  const layout = composition(board, width, height);
  const scenes = await Promise.all(layout.scenes.map(scene => loadImage(scene.source)));
  layout.scenes.forEach(({x, y, w, h, points}, index) => {
    context.save();
    context.beginPath();
    points.forEach(([left, top], point) => {
      if (point) context.lineTo(left * width / 100, top * height / 100);
      else context.moveTo(left * width / 100, top * height / 100);
    });
    context.closePath();
    context.clip();
    cover(context, scenes[index], x * width / 100, y * height / 100, w * width / 100, h * height / 100);
    context.restore();
  });
  const accents = await Promise.all(layout.stickers.map(sticker => sticker.entry.source ? loadImage(sticker.entry.source).catch(() => null) : null));
  layout.stickers.forEach(({x, y, size, angle}, index) => {
    const image = accents[index];
    if (!image) {
      context.save();
      const left = width * x / 100, top = height * y / 100;
      context.fillStyle = '#fff4ea';
      context.fillRect(left - size / 2, top - size / 3, size, size * 2 / 3);
      context.font = `600 ${size * .14}px sans-serif`;
      context.fillStyle = '#623e51';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(layout.stickers[index].entry.card.name, left, top, size * .85);
      context.restore();
      return;
    }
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
  });
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Le fond d’écran n’a pas pu être créé.')), 'image/jpeg', .94));
}
