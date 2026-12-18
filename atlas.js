const solarStops = [
  {
    name: 'Sun',
    kind: 'Star',
    map: 'sun',
    x: 0,
    radius: 3.5,
    distance: 14.8,
    diameter: '1.4 million km',
    age: '4.5 billion years',
    text: 'The Sun is a sea of churning plasma. Its light takes just over eight minutes to reach Earth.',
    color: '#ffad60',
    size: 44,
  },
  {
    name: 'Mercury',
    kind: 'Rocky planet',
    map: 'mercury',
    x: 20,
    radius: 0.82,
    distance: 4.45,
    diameter: '4,880 km',
    orbit: '58 million km',
    text: 'Even this close to the Sun, ice can survive in the permanent darkness of deep polar craters.',
    color: '#dac8b3',
    size: 21,
  },
  {
    name: 'Venus',
    kind: 'Rocky planet',
    map: 'venus_atmosphere',
    x: 32,
    radius: 1.15,
    distance: 5.08,
    diameter: '12,104 km',
    orbit: '108 million km',
    text: 'Below the clouds, the Sun rises in the west. On Venus, a single rotation takes longer than a year.',
    color: '#ffd295',
    size: 30,
  },
  {
    name: 'Earth',
    kind: 'Rocky planet',
    map: 'earth_daymap',
    x: 45,
    radius: 1.25,
    meanRadiusKm: 6371.0084,
    distance: 6.85,
    diameter: '12,756 km',
    orbit: '149.7 million km',
    text: 'Oceans cover more than two thirds of our home. Turn toward the night side to see the lights of its cities.',
    color: '#85d0ff',
    size: 32,
  },
  {
    name: 'Mars',
    kind: 'Rocky planet',
    map: 'mars',
    x: 60,
    radius: 0.94,
    distance: 4.58,
    diameter: '6,792 km',
    orbit: '227.9 million km',
    text: 'Iron minerals in the dust give Mars its rusty glow. The flyby uses NASA elevation data from Valles Marineris to Olympus Mons.',
    color: '#ff946c',
    size: 26,
  },
  {
    name: 'Jupiter',
    kind: 'Gas giant',
    map: 'jupiter',
    x: 80,
    radius: 2.65,
    meanRadiusKm: 69911,
    distance: 14.4,
    diameter: '142,984 km',
    orbit: '778 million km',
    text: 'The Great Red Spot is a storm wider than Earth. Its roots reach hundreds of kilometres beneath the clouds.',
    color: '#f4c8a5',
    size: 44,
  },
  {
    name: 'Saturn',
    kind: 'Gas giant',
    map: 'saturn',
    x: 103,
    radius: 2.14,
    meanRadiusKm: 58232,
    distance: 17.5,
    diameter: '120,536 km',
    orbit: '1.4 billion km',
    text: 'Saturn’s rings hold billions of icy fragments. Some are smaller than a grain of sand. Others could fill a house.',
    color: '#efd39c',
    size: 34,
  },
  {
    name: 'Uranus',
    kind: 'Ice giant',
    map: 'uranus',
    x: 124,
    radius: 1.64,
    meanRadiusKm: 25362,
    distance: 14.2,
    diameter: '51,118 km',
    orbit: '2.9 billion km',
    text: 'Uranus spins almost on its side. At each pole, a winter night can last 21 Earth years.',
    color: '#95f2f4',
    size: 31,
  },
  {
    name: 'Neptune',
    kind: 'Ice giant',
    map: 'neptune',
    x: 146,
    radius: 1.54,
    meanRadiusKm: 24622,
    distance: 8.55,
    diameter: '49,528 km',
    orbit: '4.5 billion km',
    text: 'Sunlight is faint at the last planet on our route. Winds here outrun the speed of sound.',
    color: '#89adff',
    size: 30,
  },
];

const giantPoles = {
  5: [-.09, 1, .18],
  6: [-.39, 1, .38],
  7: [.88, -.46, .76],
  8: [-.07, 1, .21],
};

const solarMoons = [
  { name: 'Io', parent: 5, radiusKm: 1821.49, orbit: 3.5, phase: 3.2, rate: .22, tilt: .14, tint: [.95, .70, .22] },
  { name: 'Europa', parent: 5, radiusKm: 1560.80, orbit: 4.35, phase: 5.65, rate: .16, tilt: -.13, tint: [.88, .81, .64] },
  { name: 'Ganymede', parent: 5, radiusKm: 2631.20, orbit: 5.3, phase: 0.25, rate: .12, tilt: .09, tint: [.62, .55, .46] },
  { name: 'Callisto', parent: 5, radiusKm: 2410.30, orbit: 6.25, phase: 2.43, rate: .08, tilt: -.09, tint: [.40, .37, .34] },
  { name: 'Enceladus', parent: 6, radiusKm: 252.10, orbit: 5.2, phase: 3.58, rate: .22, tilt: .03, tint: [.91, .97, 1] },
  { name: 'Tethys', parent: 6, radiusKm: 531.10, orbit: 5.76, phase: 4.8, rate: .18, tilt: -.05, tint: [.75, .82, .85] },
  { name: 'Dione', parent: 6, radiusKm: 561.40, orbit: 6.36, phase: 5.15, rate: .14, tilt: .07, tint: [.72, .75, .77] },
  { name: 'Rhea', parent: 6, radiusKm: 763.50, orbit: 7.02, phase: 0.5, rate: .11, tilt: -.04, tint: [.79, .77, .70] },
  { name: 'Titan', parent: 6, radiusKm: 2574.76, orbit: 7.9, phase: 1.05, rate: .08, tilt: .04, tint: [.92, .59, .23] },
  { name: 'Miranda', parent: 7, radiusKm: 235.8, orbit: 2.25, phase: 3.55, rate: .22, tilt: .08, tint: [.74, .76, .77] },
  { name: 'Ariel', parent: 7, radiusKm: 578.9, orbit: 3.29, phase: 2.65, rate: .18, tilt: .02, tint: [.84, .85, .85] },
  { name: 'Umbriel', parent: 7, radiusKm: 584.7, orbit: 3.90, phase: 5.35, rate: .14, tilt: -.03, tint: [.40, .41, .43] },
  { name: 'Titania', parent: 7, radiusKm: 788.9, orbit: 4.58, phase: 4.5, rate: .11, tilt: .03, tint: [.69, .66, .62] },
  { name: 'Oberon', parent: 7, radiusKm: 761.4, orbit: 5.32, phase: 1.9, rate: .08, tilt: -.02, tint: [.60, .56, .53] },
  { name: 'Proteus', parent: 8, radiusKm: 208.00, orbit: 2.4, phase: 5.75, rate: .19, tilt: .08, tint: [.45, .48, .51] },
  { name: 'Triton', parent: 8, radiusKm: 1352.60, orbit: 3.5, phase: 2.55, rate: -.11, tilt: .39, tint: [.86, .75, .76] },
  { name: 'Moon', parent: 3, radiusKm: 1737.4, orbit: 2.26, phase: .34, rate: .078, tint: [1, 1, 1],
    basis: { side: [1, .66 / 2.26, 0], forward: [0, 0, 2.24 / 2.26] } },
].map(moon => ({
  ...moon,
  radius: solarStops[moon.parent].radius * moon.radiusKm / solarStops[moon.parent].meanRadiusKm,
}));

const moonOrbitBases = solarMoons.map((moon) => {
  if (moon.basis) return moon.basis;
  const pole = giantPoles[moon.parent];
  const length = Math.hypot(...pole);
  const [x, y, z] = pole.map((value) => value / length);
  const s = Math.sin(moon.tilt), c = Math.cos(moon.tilt);
  const normal = [x * c - y * s, x * s + y * c, z];
  const sideLength = Math.hypot(normal[0], normal[1]);
  const side = [normal[1] / sideLength, -normal[0] / sideLength, 0];
  const forward = [
    -side[1] * normal[2],
    side[0] * normal[2],
    side[1] * normal[0] - side[0] * normal[1],
  ];
  return { side, forward };
});
const moonSphereFrame = new Float32Array(solarMoons.length * 4);

function solarMoonFrame(time) {
  solarMoons.forEach((moon, index) => {
    const a = moon.phase + moon.rate * time;
    const c = Math.cos(a) * moon.orbit, s = Math.sin(a) * moon.orbit;
    const { side, forward } = moonOrbitBases[index];
    const offset = index * 4;
    for (let axis = 0; axis < 3; axis++)
      moonSphereFrame[offset + axis] = side[axis] * c + forward[axis] * s;
    moonSphereFrame[offset] += solarStops[moon.parent].x;
    moonSphereFrame[offset + 3] = moon.radius;
  });
  return moonSphereFrame;
}

function solarFraming() {
  if (document.body.classList.contains('clean')) return [0, 0];
  if (innerWidth < 720 && innerHeight > innerWidth) return [0, 0.162];
  return [0.162, 0.037];
}

const moonLabels = document.getElementById('moonLabels');
const tags = solarMoons.map(({ name }) => {
  const label = document.createElement('span');
  label.textContent = name;
  moonLabels.append(label);
  return label;
});

function projectMoons(index, spheres, { eye, basis }, focal, framing) {
  const body = solarStops[index];
  const portrait = innerWidth < 720 && innerHeight > innerWidth;
  const labels = [];
  const originX = innerWidth * (.5 + framing[0]);
  const originY = innerHeight * (.5 - framing[1]);
  const distance = Math.hypot(eye[0] - body.x, eye[1], eye[2]);
  const disk = focal * innerHeight * body.radius / Math.sqrt(distance ** 2 - body.radius ** 2);
  solarMoons.forEach((moon, i) => {
    if (moon.parent !== index) return;
    const dx = spheres[i * 4] - eye[0];
    const dy = spheres[i * 4 + 1] - eye[1];
    const dz = spheres[i * 4 + 2] - eye[2];
    const project = k => basis[k] * dx + basis[k + 1] * dy + basis[k + 2] * dz;
    const depth = project(6);
    if (depth <= 0) return;
    const scale = focal * innerHeight / depth;
    const x = originX + project(0) * scale;
    const y = originY - project(3) * scale;
    const r = moon.radius * scale;
    const above = y < originY - 8;
    const tagY = above ? y - Math.max(5, r) - 36 : y + Math.max(5, r) + 6;
    if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return;
    if (depth > distance && Math.hypot(x - originX, y - originY) < disk) return;
    if (index === 6 || index === 7) {
      const [a, b, c] = giantPoles[index];
      const t = -(a * (eye[0] - body.x) + b * eye[1] + c * eye[2]) / (a * dx + b * dy + c * dz);
      if (t > 0 && t < 1) {
        const radius = Math.hypot(eye[0] - body.x + t * dx, eye[1] + t * dy, eye[2] + t * dz) / body.radius;
        if (index === 6 ? radius > 1.19 && radius < 2.29 && Math.abs(radius - 1.985) > .032
          : Math.abs(radius - 1.63) < .018 || Math.abs(radius - 1.79) < .011) return;
      }
    }
    const visible = !moonLabels.hidden && x > (portrait ? 32 : .415 * innerWidth) && x < innerWidth - 34 &&
      tagY > (portrait ? 88 : 76) && tagY < (portrait ? innerHeight * .52 : innerHeight - 158);
    labels.push({ i, x, y, r, tagY, above, depth, visible, node: tags[i] });
  });
  return labels.filter(label => !labels.some(other =>
    other.depth < label.depth && Math.hypot(other.x - label.x, other.y - label.y) < other.r));
}

function pickMoon(targets, x, y) {
  let closest = null, best = Infinity;
  for (const target of targets) {
    const distance = Math.hypot(target.x - x, target.y - y);
    if (target.zoom && distance <= target.zoom + 18) return target.i;
    if (distance <= Math.max(18, target.r + 4) && distance < best) {
      closest = target.i;
      best = distance;
    }
  }
  if (closest !== null) return closest;
  return targets.find(t => t.labeled && Math.abs(t.x - x) < t.node.offsetWidth / 2 + 6 &&
    y >= t.tagY - 5 && y <= t.tagY + 36)?.i ?? null;
}

const moonLens = document.getElementById('moonLens');
function placeMoonLabels(labels, focus) {
  let active = labels.find(label => label.i === focus?.index);
  if (active) {
    const zoom = Math.max(active.r * 1.4, Math.min(62, innerWidth * .11, innerHeight * .08));
    const cursor = focus.cursor;
    if (cursor && Math.hypot(cursor.x - active.x, cursor.y - active.y) > zoom + 18) active = null;
    else active.zoom = zoom;
  }
  moonLens.hidden = !active;
  if (active) {
    const { i, x, y } = active;
    const moon = solarMoons[i];
    const size = Math.round(moon.radiusKm * 2).toLocaleString('en-US');
    const caption = moon.name + ' · ' + size + ' km across';
    if (moonLens.textContent !== caption) moonLens.firstElementChild.textContent = caption;
    moonLens.style.setProperty('--radius', active.zoom + 'px');
    moonLens.style.transform = `translate3d(${x}px,${y}px,0)`;
    moonLens.classList.toggle('above', y > innerHeight * .46 && y - active.zoom > 110);
    moonLens.style.setProperty('--shift', Math.max(104 - x, Math.min(0, innerWidth - 104 - x)) + 'px');
  }
  for (const node of tags) {
    if (!node.hidden && !labels.some(label => label.node === node)) node.style.opacity = 0;
  }
  for (const label of labels) {
    const { x, y, tagY, node } = label;
    const overlap = labels.some(other => other !== label && (
      (Math.abs(other.x - x) < other.r + 26 && Math.abs(other.y - tagY - 18) < other.r + 11) ||
      (other.visible && other.depth < label.depth && Math.abs(other.x - x) < 70 && Math.abs(other.tagY - tagY) < 28)
    ));
    label.labeled = label.visible && !overlap && !(active &&
      Math.abs(active.x - x) < active.zoom + 90 && Math.abs(active.y - tagY - 15) < active.zoom + 64);
    node.style.opacity = label.labeled ? 1 : 0;
    node.classList.toggle('tiny', label.r < 4);
    node.style.setProperty('--center', y - tagY + 'px');
    node.classList.toggle('above', label.above);
    node.style.transform = `translate3d(${x}px,${tagY}px,0) translateX(-50%)`;
  }
  return active;
}

const route = document.getElementById('route');
const journey = document.getElementById('journey');
const stops = solarStops.map((body, index) => {
  const button = document.createElement('button');
  button.dataset.stop = index;
  button.style.setProperty('--map', 'url("' + solarMaps[body.map] + '")');
  button.style.setProperty('--diameter', body.size + 'px');
  button.style.setProperty('--tint', body.color);
  button.innerHTML = '<span class="mini"></span>' + body.name;
  route.append(button);
  return button;
});

function showStop(index, playing, completed) {
  const body = solarStops[index];
  tags.forEach((tag, i) => { tag.hidden = solarMoons[i].parent !== index; });
  const set = (id, text) => {
    document.getElementById(id).textContent = text;
  };
  document.body.style.setProperty('--accent', body.color);
  set('stepNumber', String(index + 1).padStart(2, '0'));
  set('kind', body.kind);
  const name = index === 0 ? 'The Sun' : body.name;
  if (document.getElementById('name').textContent !== name) set('name', name);
  const more = document.getElementById('nasa');
  more.href = 'https://science.nasa.gov/' + body.name.toLowerCase() + '/facts/';
  more.textContent = 'NASA · ' + name;
  set('description', body.text);
  set('diameter', body.diameter);
  set('detailName', index === 0 ? 'Age' : 'Mean distance from Sun');
  set('detail', body.age || body.orbit);
  set(
    'journeyLabel',
    playing
      ? 'Stop tour'
      : completed
      ? 'Replay tour'
      : index === 0 || index === solarStops.length - 1
      ? 'Start tour'
      : 'Play tour'
  );
  journey.setAttribute('aria-pressed', String(playing));
  stops.forEach((button, i) => button.setAttribute('aria-current', i === index ? 'step' : 'false'));
  const active = stops[index];
  route.scrollLeft = active.offsetLeft - (route.clientWidth - active.clientWidth) / 2;
}

const layers = [
  ...solarStops.map((body) => body.map),
  'moon',
  'earth_nightmap',
  'earth_clouds',
  'stars_milky_way',
];
const atlas = {};
function prepareSolarMaps(gl, redraw) {
  const unit = (slot, target) => {
    gl.activeTexture(gl.TEXTURE0 + slot);
    const tex = gl.createTexture();
    gl.bindTexture(target, tex);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return tex;
  };
  const array = gl.TEXTURE_2D_ARRAY;
  atlas.maps = unit(1, array);
  gl.texStorage3D(array, 12, gl.RGBA8, 2048, 1024, layers.length);
  atlas.rings = unit(2, gl.TEXTURE_2D);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA8,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([225, 209, 171, 200])
  );
  gl.activeTexture(gl.TEXTURE0);
  function decode(key) {
    const image = new Image();
    image.src = solarMaps[key];
    return image.decode().then(() => image);
  }
  Promise.all(
    layers.map(async (key, i) => {
      const image = await decode(key);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(array, atlas.maps);
      gl.texSubImage3D(array, 0, 0, 0, i, 2048, 1024, 1, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.activeTexture(gl.TEXTURE0);
      redraw();
    })
  )
    .then(() => {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(array, atlas.maps);
      gl.generateMipmap(array);
      gl.texParameteri(array, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.activeTexture(gl.TEXTURE0);
      redraw();
    })
    .catch(mapError);
  decode('saturn_ring_alpha')
    .then((image) => {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, atlas.rings);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.activeTexture(gl.TEXTURE0);
      redraw();
    })
    .catch(mapError);
  function mapError(error) {
    document.getElementById('error').hidden = false;
    document.getElementById('error').textContent = 'Could not load a planet map. ' + error.message;
  }
}

function bindSolarMaps(gl, handle) {
  if (!atlas.uniforms) {
    atlas.uniforms = ['maps', 'rings'].map((name) => gl.getUniformLocation(handle, name));
  }
  gl.uniform1i(atlas.uniforms[0], 1);
  gl.uniform1i(atlas.uniforms[1], 2);
}
