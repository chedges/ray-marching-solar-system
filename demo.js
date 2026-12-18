(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  document.addEventListener('click', (event) => {
    if (event.detail && event.target.closest('button') === document.activeElement)
      document.activeElement.blur();
  });
  const canvas = $('scene');
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const fail = (error) => {
    $('error').hidden = false;
    $('error').textContent = `Rendering unavailable. ${error.message || error}`;
  };
  if (!gl) {
    fail('This demo needs WebGL 2.');
    return;
  }
  try {
    const vertex = `#version 300 es
    void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
    function program(source, fragment) {
      const p = gl.createProgram();
      for (const [type, shaderSource] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, '#version 300 es\n' + source + fragment],
      ]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, shaderSource);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return {
        handle: p,
        uniforms: Object.fromEntries(
          ['resolution', 'time', 'mode', 'eye', 'basis', 'focal', 'probe', 'pulseAge', 'framing', 'moonSpheres[0]', 'moonPreview'].map(
            (n) => [n, gl.getUniformLocation(p, n)]
          )
        ),
      };
    }
    const mainFragment = `
      out vec4 color;
      void main() {
        vec3 c = render(gl_FragCoord.xy);
        #ifdef SOLAR
        color = vec4(c, emission);
        #else
        color = vec4(c, smoothstep(.61,1.,max(c.r,max(c.g,c.b))));
        #endif
      }`;
    const inspectorFragment = `
      uniform vec2 probe;
      layout(location=0) out uvec4 result;
      void main() {
        March m = march(eye, ray(probe), int(gl_FragCoord.x) + 1);
        result = uvec4(floatBitsToUint(m.travel), floatBitsToUint(m.distanceToScene),
                       uint(m.material), uint(m.status));
      }`;
    const scenes = {
      ...expeditions,
      galaxy: {
        source: galaxySource,
        materials: ['Galactic disk'],
        target: 0,
        initial: { yaw: 0, pitch: .88, radius: 11.6 },
      },
      solar: {
        source: solarSource,
        materials: [...solarStops.map((stop) => stop.name), 'Moon', 'Saturn rings', 'Uranus rings',
          ...solarMoons.filter(moon => moon.parent !== 3).map(moon => moon.name)],
        initial: { yaw: 0, pitch: 0.065, radius: solarStops[0].distance },
      },
      singularity: {
        source: singularitySource,
        materials: ['Ocean', 'Event horizon', 'Obsidian', 'Satellite', 'Monolith', 'Ember'],
        target: 1.78,
        initial: { yaw: 0, pitch: Math.atan2(0.6, 9), radius: Math.hypot(9, 0.6) },
      },
      neon: {
        source: sceneSource,
        materials: ['Grid', 'Torus', 'Rounded cube', 'Chrome sphere', 'Octahedron', 'Gold sphere'],
        target: 1.58,
        initial: { yaw: 0, pitch: Math.atan2(0.54, 9), radius: Math.hypot(9, 0.54) },
      },
    };
    let world = location.hash === '#solar-system' ? 'solar' : 'galaxy',
      main,
      inspector,
      tour = null;
    function selectPrograms(next) {
      const scene = scenes[next];
      scene.programs ??= {
        main: program(scene.source, mainFragment),
        inspector: program(scene.source, inspectorFragment),
      };
      ({ main, inspector } = scene.programs);
      world = next;
    }
    selectPrograms(world);
    const glow = program(glowSource, '');
    const picture = gl.createTexture();
    const lightBuffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, maxSteps, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error('Ray inspector framebuffer could not be created.');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const camera = { ...scenes[world].initial };
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pulseStart = -10,
      tap = null;
    let time = 0,
      mode = 0,
      inspection = null,
      dirty = true,
      previous = performance.now();
    const flightTime = 2.8;
    const journey = {
      index: 0,
      focusX: solarStops[0].x,
      playing: false,
      completed: false,
      dwell: 0,
      flight: null,
    };
    const reducedMotion = paused;
    let pullingBack = world === 'galaxy' && !reducedMotion;
    const expedition = {travel: 0, speed: 1, origin: null};
    function setSpeed(value) {
      expedition.speed = Math.max(0, Math.min(3, value));
      $('speed').value = expedition.speed;
      $('speedValue').textContent = expedition.speed.toFixed(1) + '×';
    }
    function resetFlight() {
      setSpeed(1);
      expedition.travel = time = 0;
      Object.assign(camera, scenes[world].initial);
      dirty = true;
    }
    $('speed').addEventListener('input', e => setSpeed(Number(e.target.value)));
    $('marsChapters').addEventListener('click', event => {
      const button = event.target.closest('button[data-chapter]');
      if (world !== 'mars' || !button) return;
      leaveInspector();
      keys.clear();
      pointers.clear();
      expedition.travel = marsTerrain.chapters[Number(button.dataset.chapter)].at;
      Object.assign(camera, scenes[world].initial);
      dirty = true;
    });
    $('storm').addEventListener('click', () => {
      $('storm').ariaPressed = String($('storm').ariaPressed !== 'true');
      dirty = true;
    });
    function journeyUI() {
      document.body.classList.toggle('flying', Boolean(journey.flight));
      showStop(journey.index, journey.playing, journey.completed);
      showLaunch(journey.index);
      $('galaxyLaunch').hidden = journey.index !== 0;
    }
    function stopJourney() {
      if (!journey.playing && !journey.flight && !journey.completed) return;
      journey.playing = false;
      journey.completed = false;
      if (journey.flight) {
        journey.focusX = solarStops[journey.index].x;
        camera.radius = solarStops[journey.index].distance;
        journey.flight = null;
      }
      journeyUI();
    }
    function visitStop(index, immediate = false) {
      clearMoonFocus();
      const destination = solarStops[index];
      if (index === journey.index && !journey.flight) immediate = true;
      journey.index = index;
      journey.dwell = 0;
      journey.completed = false;
      const home = { yaw: 0, pitch: 0.065, radius: destination.distance };
      if (immediate || paused || reducedMotion) {
        Object.assign(camera, home);
        journey.focusX = destination.x;
        journey.flight = null;
      } else {
        camera.yaw = Math.atan2(Math.sin(camera.yaw), Math.cos(camera.yaw));
        journey.flight = { elapsed: 0, start: { ...camera }, x: journey.focusX, home };
      }
      journeyUI();
      dirty = true;
    }
    function navigateStop(index) {
      if (world !== 'solar') return;
      journey.playing = false;
      leaveInspector();
      keys.clear();
      pointers.clear();
      visitStop((index + solarStops.length) % solarStops.length);
    }
    function toggleJourney() {
      if (world !== 'solar') return;
      if (journey.playing) {
        journey.playing = false;
      } else {
        leaveInspector();
        keys.clear();
        pointers.clear();
        paused = false;
        motionUI();
        if (journey.completed || journey.index === solarStops.length - 1) visitStop(0);
        journey.playing = true;
        journey.dwell = 0;
      }
      journeyUI();
      dirty = true;
    }
    function advanceJourney(dt) {
      if (journey.flight) {
        const flight = journey.flight;
        flight.elapsed += dt;
        const t = Math.min(1, flight.elapsed / flightTime);
        const ease = t * t * t * (t * (t * 6 - 15) + 10);
        const destination = solarStops[journey.index];
        journey.focusX = flight.x + (destination.x - flight.x) * ease;
        for (const key of ['yaw', 'pitch', 'radius'])
          camera[key] = flight.start[key] + (flight.home[key] - flight.start[key]) * ease;
        camera.radius += Math.sin(Math.PI * ease) * Math.abs(destination.x - flight.x) * 0.65;
        if (t === 1) {
          journey.flight = null;
          journeyUI();
        }
      } else if (journey.playing) {
        journey.dwell += dt;
        camera.yaw -= dt * 0.018;
        if (journey.dwell >= 9) {
          if (journey.index === solarStops.length - 1) {
            journey.playing = false;
            journey.completed = true;
            journeyUI();
          } else visitStop(journey.index + 1);
        }
      }
    }
    const keys = new Set(),
      pointers = new Map();
    let moonTargets = [], moonFocus = null;
    function clearMoonFocus() {
      if (moonFocus) dirty = true;
      moonFocus = null;
      moonTargets = [];
      moonLens.hidden = true;
    }
    function updateMoonPreview(location, spheres, camera) {
      if (journey.flight || inspection || document.body.matches('.clean, .lab')) {
        clearMoonFocus();
      } else {
        moonTargets = projectMoons(journey.index, spheres, camera, focalLength(), framingOffset());
        const active = placeMoonLabels(moonTargets, moonFocus);
        if (active) {
          const scale = canvas.height / innerHeight;
          gl.uniform4f(location, active.x * canvas.width / innerWidth,
            canvas.height - active.y * scale, active.zoom * scale, active.i);
          return;
        }
        moonFocus = null;
      }
      gl.uniform4f(location, 0, 0, 0, -1);
    }
    function cameraValues() {
      const path = expeditions[world]?.path(expedition.travel);
      const y = camera.yaw + (path?.yaw || 0) + (world === 'galaxy' ? time * .018 : 0);
      const approach = pullingBack ? .5 + .5 * Math.cos(Math.PI * Math.min(time / 3.6, 1)) : 0;
      const r = camera.radius * (1 - .92 * approach);
      const p = Math.max(-1.56, Math.min(1.56, camera.pitch + (path?.pitch || 0)));
      const cp = Math.cos(p),
        sp = Math.sin(p),
        sy = Math.sin(y),
        cy = Math.cos(y);
      return {
        eye: path?.eye ?? [
          r * cp * sy + (world === 'solar' ? journey.focusX : galaxyHome[0] * approach),
          (world === 'solar' ? 0 : scenes[world].target) + r * sp,
          r * cp * cy + galaxyHome[2] * approach,
        ],
        basis: [cy, 0, -sy, -sy * sp, cp, -cy * sp, -sy * cp, -sp, -cy * cp],
      };
    }
    function focalLength() {
      const aspect = canvas.width / canvas.height;
      if (world === 'galaxy') return Math.min(1.26, aspect * 1.01);
      if (expeditions[world]) return Math.min(.86, aspect * 1.06);
      if (world !== 'solar') return Math.min(1.23, aspect * 0.93);
      const earth = 1 - Math.abs(journey.focusX - solarStops[3].x) / (solarStops[3].x - solarStops[2].x);
      const wide = Math.min(1, Math.max(0, earth, (journey.focusX - solarStops[4].x) /
        (solarStops[5].x - solarStops[4].x)));
      const portrait = innerWidth < 720 && innerHeight > innerWidth;
      return Math.min(1.25, aspect * (1.15 - wide * (portrait ? .34 : .41)));
    }
    function framingOffset() {
      if (world !== 'solar') return [0, 0];
      const blend = journey.flight ? Math.cos((Math.PI * journey.flight.elapsed) / flightTime) ** 2 : 1;
      return solarFraming().map((value) => value * blend);
    }
    function uniforms(p) {
      gl.useProgram(p.handle);
      const u = p.uniforms,
        c = cameraValues();
      gl.uniform2f(u.resolution, canvas.width, canvas.height);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.pulseAge, time - pulseStart);
      gl.uniform1i(u.mode, mode);
      gl.uniform3fv(u.eye, c.eye);
      gl.uniformMatrix3fv(u.basis, false, c.basis);
      gl.uniform1f(u.focal, focalLength());
      gl.uniform2fv(u.framing, framingOffset());
      if (expeditions[world] || world === 'galaxy') bindSceneTextures(gl, p.handle, world);
      if (world === 'galaxy' && p === main) placeHomePin(c, focalLength());
      if (world === 'solar') {
        const spheres = solarMoonFrame(time);
        gl.uniform4fv(u['moonSpheres[0]'], spheres);
        if (p === main) updateMoonPreview(u.moonPreview, spheres, c);
      }
    }
    function draw() {
      if (world === 'mars') showMarsChapter(expedition.travel);
      const bloom = world !== 'neon' && mode === 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloom ? lightBuffer : null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      uniforms(main);
      if (world === 'solar') bindSolarMaps(gl, main.handle);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (bloom) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, picture);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.useProgram(glow.handle);
        gl.uniform2f(glow.uniforms.resolution, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      dirty = false;
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(
        devicePixelRatio || 1,
        Math.sqrt(1600000 / Math.max(1, rect.width * rect.height))
      );
      const width = Math.max(1, Math.round(rect.width * scale)),
        height = Math.max(1, Math.round(rect.height * scale));

      canvas.width = width;
      canvas.height = height;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      dirty = true;
      if (inspection) sample(inspection.x, inspection.y);
      if (world === 'solar') journeyUI();
    }
    function motionUI() {
      $('motion').setAttribute('aria-pressed', String(paused || inspection !== null));
      const label = paused || inspection ? 'Play animation' : 'Pause animation';
      $('motion').title = label;
      $('motion').setAttribute('aria-label', label);
    }
    function leaveInspector() {
      inspection = null;
      $('inspector').hidden = true;
      $('marker').hidden = true;
      $('inspect').setAttribute('aria-pressed', 'false');
      document.body.classList.remove('inspecting');
      motionUI();
      dirty = true;
    }
    function toggleMotion() {
      if (inspection) {
        leaveInspector();
        paused = false;
      } else paused = !paused;
      motionUI();
      dirty = true;
    }
    function showLab(open) {
      document.body.classList.toggle('lab', open);
      $('lab').setAttribute('aria-pressed', String(open));
    }
    $('lab').addEventListener('click', () => {
      leaveInspector();
      const open = !document.body.classList.contains('lab');
      showLab(open);
      if (!open) setMode(0);
    });
    function setMode(value) {
      if ((world === 'solar' || world === 'galaxy' || expeditions[world]) && value !== 0) showLab(true);
      mode = value;
      document.body.dataset.mode = String(mode);
      document
        .querySelectorAll('button[data-mode]')
        .forEach((button) =>
          button.setAttribute('aria-pressed', String(Number(button.dataset.mode) === mode))
        );
      dirty = true;
    }
    function showStep() {
      const { samples, index } = inspection,
        s = samples[index];
      $('sample').textContent = `Step ${index + 1} / ${samples.length}`;
      $('travel').textContent = s.travel.toFixed(3);
      $('distance').textContent = s.distance.toFixed(3);
      const end = Math.max(0.01, samples.at(-1).travel);
      const position = (v) => 10 + (v.travel / end) * 280;
      const arcs = samples.slice(1).map((next, i) => {
        const x = position(samples[i]);
        const width = position(next) - x;
        const height = Math.min(51, width / 2);
        return `<path d="M${x} 56 a${width / 2} ${height} 0 0 1 ${width} 0" fill="none" stroke="${
          i === index ? '#ff94bd' : '#9984c9'
        }" stroke-width="${i === index ? 2.5 : 1.3}"/>`;
      });
      const dots = samples.map((v) => `<circle cx="${position(v)}" cy="56" r="2" fill="#d4c5f0"/>`);
      $('plot').innerHTML = `<path d="M10 56H290" stroke="#75678e"/>${arcs.join('')}${dots.join(
        ''
      )}<circle cx="${position(s)}" cy="56" r="4.5" fill="#ff94bd"/>`;
    }
    function sample(x, y) {
      const rect = canvas.getBoundingClientRect();
      x = Math.max(0, Math.min(1, x));
      y = Math.max(0, Math.min(1, y));
      const pixel = [
        Math.min(canvas.width - 0.5, Math.floor(x * canvas.width) + 0.5),
        Math.min(canvas.height - 0.5, Math.floor((1 - y) * canvas.height) + 0.5),
      ];
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, maxSteps, 1);
      uniforms(inspector);
      gl.uniform2fv(inspector.uniforms.probe, pixel);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const bits = new Uint32Array(4 * maxSteps);
      gl.readPixels(0, 0, maxSteps, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, bits);
      const floats = new Float32Array(bits.buffer),
        samples = [];
      for (let i = 0; i < maxSteps; i++) {
        samples.push({
          travel: floats[i * 4],
          distance: floats[i * 4 + 1],
          material: bits[i * 4 + 2],
          status: bits[i * 4 + 3],
        });
        if (bits[i * 4 + 3]) break;
      }
      inspection = { x, y, samples, index: 0 };
      $('inspector').classList.toggle('left', x > 0.5);
      const { status, material } = samples[samples.length - 1];
      const surface = scenes[world].materials[material];
      $('result').textContent = `${
        status === 1 ? surface + (world === 'galaxy' ? ' sampled' : ' hit') : status === 2 ? 'Range limit' : 'Step budget'
      } · ${samples.length} steps`;
      $('step').max = samples.length;
      $('step').value = 1;
      $('marker').hidden = false;
      $('marker').style.left = `${rect.left + x * rect.width}px`;
      $('marker').style.top = `${rect.top + y * rect.height}px`;
      $('inspector').hidden = false;
      $('inspect').setAttribute('aria-pressed', 'true');
      document.body.classList.add('inspecting');
      motionUI();
      showStep();
      dirty = true;
    }
    function toggleInspector() {
      if (inspection) leaveInspector();
      else {
        keys.clear();
        pointers.clear();
        const scale = focalLength() / camera.radius;
        if (world === 'solar') {
          document.body.classList.remove('clean');
          const framing = framingOffset();
          sample(0.5 + framing[0], 0.5 - framing[1]);
        } else if (world === 'singularity' || world === 'galaxy' || expeditions[world]) sample(0.5, 0.5);
        else sample(0.5 - (scale * canvas.height) / canvas.width, 0.5 - 0.62 * scale);
      }
    }
    function adjust(yaw, pitch, zoom) {
      if (inspection) return;
      stopTour();
      if (world === 'solar') stopJourney();
      camera.yaw += yaw;
      if (world === 'galaxy') {
        camera.pitch = Math.max(.1, Math.min(1.55, camera.pitch + pitch));
        camera.radius = Math.max(8.6, Math.min(20, camera.radius * zoom));
      } else if (expeditions[world]) {
        camera.pitch = Math.max(-1.36, Math.min(1.36, camera.pitch + pitch));
        if (zoom !== 1) setSpeed(expedition.speed - Math.log(zoom)*2);
      } else if (world === 'solar') {
        const stop = solarStops[journey.index];
        camera.pitch = Math.max(-1.36, Math.min(1.36, camera.pitch + pitch));
        camera.radius = Math.max(
          Math.max(stop.radius * 1.3, stop.distance * 0.5),
          Math.min(stop.distance * 1.9, camera.radius * zoom)
        );
      } else {
        camera.pitch = Math.max(-0.07, Math.min((Math.PI * 4) / 9, camera.pitch + pitch));
        camera.radius = Math.max(5.8, Math.min(17, camera.radius * zoom));
      }
      dirty = true;
    }
    function stopTour() {
      if (!tour) return;
      tour = null;
      $('tour').setAttribute('aria-pressed', 'false');
    }
    function toggleTour() {
      if (expeditions[world] || world === 'galaxy') return toggleMotion();
      if (world === 'solar') return toggleJourney();
      if (tour) {
        stopTour();
        return;
      }
      leaveInspector();
      keys.clear();
      pointers.clear();
      paused = false;
      camera.yaw = Math.atan2(Math.sin(camera.yaw), Math.cos(camera.yaw));
      tour = { elapsed: 0, start: { ...camera } };
      $('tour').setAttribute('aria-pressed', 'true');
      motionUI();
    }
    function advanceTour(dt) {
      tour.elapsed += dt;
      const phase = (tour.elapsed * Math.PI * 2) / 45;
      const blend = Math.min(1, tour.elapsed / 4);
      const ease = blend * blend * (3 - 2 * blend);
      const path = {
        yaw: 0.9 * Math.sin(phase),
        pitch: 0.25 - 0.23 * Math.cos(phase * 1.3),
        radius: 8.55 + 2.45 * Math.sin(phase * 0.8),
      };
      for (const key of ['yaw', 'pitch', 'radius'])
        camera[key] = tour.start[key] + (path[key] - tour.start[key]) * ease;
    }
    $('tour').setAttribute('aria-pressed', 'false');
    $('tour').addEventListener('click', toggleTour);
    $('journey').addEventListener('click', toggleJourney);
    $('back').addEventListener('click', () => navigateStop(journey.index - 1));
    $('forward').addEventListener('click', () => navigateStop(journey.index + 1));
    $('route').addEventListener('click', (event) => {
      const button = event.target.closest('[data-stop]');
      if (
        button &&
        Number.isInteger(Number(button.dataset.stop)) &&
        solarStops[Number(button.dataset.stop)]
      )
        navigateStop(Number(button.dataset.stop));
    });
    $('world').value = world;
    document.body.dataset.world = world;
    $('world').addEventListener('change', () => changeWorld($('world').value));
    $('galaxyLaunch').addEventListener('click', () => changeWorld('galaxy'));
    $('galaxyBack').addEventListener('click', () => changeWorld('solar', journey.index));
    $('homePin').addEventListener('click', () => changeWorld('solar', 3));
    $('returnOrbit').addEventListener('click', () => changeWorld('solar'));
    $('launch').addEventListener('click', () => {
      changeWorld(Object.keys(expeditions).find(k => expeditions[k].parent === journey.index));
    });
    function changeWorld(next, destination) {
      if (!Object.hasOwn(scenes, next)) return;
      try {
        clearMoonFocus();
        stopTour();
        stopJourney();
        leaveInspector();
        keys.clear();
        pointers.clear();
        const trip = expeditions[next], prior = expeditions[world];
        const origin = world === 'solar' && trip?.parent === journey.index
          ? {camera: {...camera}, time} : null;
        selectPrograms(next);
        $('world').value = next;
        $('world').blur();
        document.body.dataset.world = world;
        document.body.classList.toggle('expedition', Boolean(trip));
        showLab(false);
        setMode(0);
        time = 0;
        pullingBack = world === 'galaxy' && !paused && !reducedMotion;
        if (trip) {
          expedition.origin = origin;
          resetFlight();
          showExpedition(world);
        } else if (world === 'solar') {
          visitStop(destination ?? prior?.parent ?? 0, true);
          if (prior && expedition.origin) {
            Object.assign(camera, expedition.origin.camera);
            time = expedition.origin.time;
          }
        } else Object.assign(camera, scenes[world].initial);
        pulseStart = -10;
        dirty = true;
      } catch (error) {
        fail(error);
      }
    }
    $('motion').addEventListener('click', toggleMotion);
    $('reset').addEventListener('click', () => {
      leaveInspector();
      stopTour();
      keys.clear();
      pointers.clear();
      if (world === 'galaxy') {
        pullingBack = false;
        time = 0;
      }
      if (expeditions[world]) resetFlight();
      else if (world === 'solar') {
        stopJourney();
        visitStop(journey.index, true);
      } else Object.assign(camera, scenes[world].initial);
      dirty = true;
    });
    $('flip').addEventListener('click', () => $('inspector').classList.toggle('left'));
    $('inspect').addEventListener('click', toggleInspector);
    $('closeInspect').addEventListener('click', leaveInspector);
    $('step').addEventListener('input', () => {
      if (inspection) {
        inspection.index = Number($('step').value) - 1;
        showStep();
      }
    });
    document
      .querySelectorAll('button[data-mode]')
      .forEach((button) =>
        button.addEventListener('click', () => setMode(Number(button.dataset.mode)))
      );
    function pulse() {
      if (inspection || mode !== 0 || world !== 'singularity' || (time - pulseStart < 0.85 && !paused))
        return;
      pulseStart = time;
      paused = false;
      motionUI();
    }
    canvas.addEventListener('pointerup', (event) => {
      if (tap?.id === event.pointerId && pointers.has(event.pointerId)) {
        if (world === 'solar') {
          const index = pickMoon(moonTargets, event.clientX, event.clientY);
          moonFocus = index === null || (moonFocus?.index === index && !moonFocus.cursor)
            ? null : { index, cursor: null };
          dirty = true;
        } else pulse();
      }
      tap = null;
    });
    canvas.addEventListener('pointerleave', () => {
      if (moonFocus?.cursor) clearMoonFocus();
    });
    canvas.addEventListener('pointerdown', (event) => {
      if (inspection) {
        const r = canvas.getBoundingClientRect();
        sample((event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height);
        return;
      }
      tap =
        event.button === 0 && pointers.size === 0
          ? { id: event.pointerId, x: event.clientX, y: event.clientY }
          : null;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    });
    canvas.addEventListener('pointermove', (event) => {
      const old = pointers.get(event.pointerId);
      if (inspection) return;
      const next = { x: event.clientX, y: event.clientY };
      if (!old) {
        if (world !== 'solar' || event.pointerType === 'touch' || (moonFocus && !moonFocus.cursor)) return;
        const index = pickMoon(moonTargets, next.x, next.y);
        if (index !== (moonFocus?.index ?? null)) dirty = true;
        moonFocus = index === null ? null : { index, cursor: next };
        return;
      }
      if (tap) {
        if (Math.hypot(next.x - tap.x, next.y - tap.y) < 4) return;
        tap = null;
      }
      if (moonFocus) clearMoonFocus();
      if (pointers.size === 2) {
        const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
        const before = Math.hypot(old.x - other.x, old.y - other.y),
          after = Math.hypot(next.x - other.x, next.y - other.y);
        if (after > 0) adjust(0, 0, before / after);
      } else adjust(-(next.x - old.x) * 0.006, (next.y - old.y) * 0.005, 1);
      pointers.set(event.pointerId, next);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      canvas.addEventListener(event, (e) => pointers.delete(e.pointerId));
    canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        adjust(0, 0, Math.exp(Math.max(-200, Math.min(200, event.deltaY)) * 0.001));
      },
      { passive: false }
    );

    const actions = {
      ' ': toggleMotion,
      r: () => $('reset').click(),
      i: toggleInspector,
      m: () => {
        if (world === 'solar') {
          $('moonLabels').hidden = !$('moonLabels').hidden;
          dirty = true;
        }
      },
      c: toggleTour,
      '[': () => navigateStop(journey.index - 1),
      ']': () => navigateStop(journey.index + 1),
      p: pulse,
      escape: () => {
        if (inspection) leaveInspector();
        else if (moonFocus) clearMoonFocus();
        else if (document.body.classList.contains('lab')) { showLab(false); setMode(0); }
        else if (world === 'galaxy') $('galaxyBack').click();
        else if (expeditions[world] && !document.body.classList.contains('clean')) changeWorld('solar');
      },
      1: () => setMode(0),
      2: () => setMode(1),
      3: () => setMode(2),
    };
    const movement = new Set(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 's', 'a', 'd']);
    function move(dt) {
      const h =
        Number(keys.has('arrowleft') || keys.has('a')) -
        Number(keys.has('arrowright') || keys.has('d'));
      const v = Number(keys.has('arrowup')) - Number(keys.has('arrowdown'));
      const z = Number(keys.has('s')) - Number(keys.has('w'));
      if (h || v || z) adjust(h * dt, v * dt * 0.7, Math.exp(z * dt * 0.65));
    }
    window.addEventListener('keydown', (event) => {
      const k = event.key.toLowerCase();
      if (event.target.closest('select')) {
        if (k === 'escape') event.target.blur();
        return;
      }
      if ($('help').open || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!movement.has(k) && !Object.hasOwn(actions, k)) return;
      if (event.target.matches('input[type=range]') && k.startsWith('arrow')) return;
      if (k === ' ' && event.target.matches('button:focus-visible')) return;
      event.preventDefault();
      if (event.repeat) return;
      if (movement.has(k)) {
        if (!inspection) {
          keys.add(k);
          move(expeditions[world] && (k === 'w' || k === 's') ? .08 : .024);
        }
      } else actions[k]();
    });
    window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
    window.addEventListener('blur', () => {
      if (moonFocus?.cursor) clearMoonFocus();
      keys.clear();
      pointers.clear();
    });
    window.addEventListener('resize', resize);
    new MutationObserver(() => {
      dirty = true;
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fail('Graphics context lost. Reload to continue.');
    });
    function frame(now) {
      const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
      previous = now;
      if (!inspection && !$('help').open) {
        move(dt);
      }
      if (!paused && !inspection && !document.hidden && !$('help').open) {
        if (world === 'solar') advanceJourney(dt);
        else if (expeditions[world]) expedition.travel += dt * expedition.speed;
        else if (tour) advanceTour(dt);
        time += dt;
        dirty = true;
      }
      if (dirty) draw();
      requestAnimationFrame(frame);
    }
    prepareSolarMaps(gl, () => {
      dirty = true;
    });
    journeyUI();
    motionUI();
    setMode(0);
    resize();
    requestAnimationFrame(frame);
  } catch (error) {
    fail(error);
  }
})();
