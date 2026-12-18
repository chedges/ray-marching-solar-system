const expeditions = {
  mars: {
    parent: 4, label: 'Mars Surface', action: 'Fly over Mars',
    title: marsTerrain.chapters[0].title, region: 'Mars · NASA MOLA elevation data', color: '#ffb384',
    credit: 'The Mars Orbiter Laser Altimeter (MOLA) aboard NASA’s Mars Global Surveyor measured the elevations used throughout this flyby. The canyon and Olympus Mons use 128 samples per degree. Between them, the flight uses 16 samples per degree averaged from a grid of 32. The flight is accelerated and relief is exaggerated 4.8 times. Dust and colors are simulated. The probe traces the rock beneath the dust.',
    link: 'https://pds-geosciences.wustl.edu/missions/mgs/megdr.html',
    citation: 'NASA Planetary Data System · MOLA elevation maps',
    path: marsTerrain.path, source: marsSource, materials: ['Martian terrain'],
  },
  rings: {
    parent: 6, label: 'Saturn Rings', action: 'Enter rings',
    title: 'Through the rings', region: 'Saturn · Ice flight', color: '#ffda92',
    detail: 'Skim the ring plane and dive among the ice fragments.',
    credit: 'The ring particles are generated around the flight path. Their size and separation are exaggerated. Try Steps to see the extra work along each silhouette.',
    link: 'https://science.nasa.gov/saturn/facts/', citation: 'NASA · Saturn and its rings',
    path: travel => icePath(true,travel), source: ringsSource, materials: ['Ice fragment','Saturn'],
  },
  kuiper: {
    parent: 8, label: 'Kuiper Belt', action: 'Kuiper Belt',
    title: 'Kuiper Belt', region: 'Beyond Neptune · Ice flight', color: '#99dcff',
    detail: 'Pass between ancient icy bodies in the outer Solar System.',
    credit: 'The Kuiper Belt is a vast region of icy objects. This imagined route compresses the gaps between them to show ray marching at close range. The dwarf planet is an artistic interpretation.',
    link: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/', citation: 'NASA · Kuiper Belt',
    path: travel => icePath(false,travel), source: kuiperSource, materials: ['Icy body','Dwarf planet'],
  },
};
for (const [key, trip] of Object.entries(expeditions)) {
  trip.initial = {yaw:0,pitch:0,radius:1};
  document.getElementById('destinations').append(new Option(trip.label,key));
}

const chapterButtons = marsTerrain.chapters.map((chapter, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.chapter = index;
  button.textContent = chapter.label;
  button.title = 'Fly from ' + chapter.title;
  document.getElementById('marsChapters').append(button);
  return button;
});

function showMarsChapter(travel) {
  const elapsed = travel % marsTerrain.duration;
  const index = marsTerrain.chapters.findLastIndex(chapter => chapter.at <= elapsed);
  const chapter = marsTerrain.chapters[index];
  if (document.getElementById('flightName').textContent === chapter.title) return;
  document.getElementById('flightName').textContent = chapter.title;
  document.getElementById('flightDetail').textContent = chapter.detail;
  chapterButtons.forEach((button, i) => button.setAttribute('aria-current', i === index ? 'step' : 'false'));
}

function showLaunch(index) {
  const trip = Object.values(expeditions).find(t => t.parent === index);
  const button = document.getElementById('launch');
  button.hidden = !trip;
  if (trip) button.querySelector('span').textContent = trip.action;
}

function showExpedition(key) {
  const trip = expeditions[key];
  document.body.style.setProperty('--accent',trip.color);
  document.getElementById('flightRegion').textContent = trip.region;
  if (key === 'mars') showMarsChapter(0);
  else {
    document.getElementById('flightName').textContent = trip.title;
    document.getElementById('flightDetail').textContent = trip.detail;
  }
  document.querySelector('#returnOrbit span').textContent = 'Back to ' + solarStops[trip.parent].name;
  const link = document.createElement('a');
  link.href = trip.link;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = trip.citation;
  document.getElementById('flightCredit').replaceChildren(trip.credit+' ',link);
}

function windTexture(gl) {
  const [dx,dy] = windSliceOffset;
  const data = new Uint8Array(256*256*2);
  let seed = 42;
  for(let i=0;i<data.length;i+=2) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    data[i] = seed>>>24;
  }
  for(let y=0;y<256;y++) for(let x=0;x<256;x++)
    data[2*(256*y+x)+1] = data[2*(256*((y+dy)&255)+((x+dx)&255))];
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,data);
  return texture;
}

const sceneTextures = new WeakMap();
function bindSceneTextures(gl,handle,key) {
  if (!sceneTextures.has(handle)) {
    if (key === 'mars') {
      gl.activeTexture(gl.TEXTURE3);
      atlas.elevation ??= marsTerrain.upload(gl);
      gl.uniform1i(gl.getUniformLocation(handle,'elevation'),3);
    }
    if (key === 'mars' || key === 'galaxy') {
      gl.activeTexture(gl.TEXTURE4);
      atlas.turbulence ??= windTexture(gl);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(gl.getUniformLocation(handle,'turbulence'),4);
    } else {
      gl.uniform1i(gl.getUniformLocation(handle,'maps'),1);
    }
    sceneTextures.set(handle,gl.getUniformLocation(handle,'storm'));
  }
  if(key==='mars') gl.uniform1i(sceneTextures.get(handle),document.getElementById('storm').ariaPressed==='true');
}
