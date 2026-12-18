# Raymarch · A Solar System Tour

**[Launch the interactive tour](https://chedges.github.io/ray-marching-solar-system/)** in a browser with WebGL 2 enabled. No download or installation is required.

Start in the Milky Way, then explore the Sun, eight planets, and 17 moons in a JavaScript and WebGL 2 ray marching demo. Pick a pixel to inspect the ray through the scene.

[![Launch the tour with the Solar System marked on the Orion Spur](milky-way.jpg)](https://chedges.github.io/ray-marching-solar-system/)

## Run offline

1. [Download the project ZIP](https://github.com/chedges/ray-marching-solar-system/archive/refs/heads/main.zip) and extract it.
2. Open `index.html` in a current browser with JavaScript and WebGL 2 enabled. Keep the extracted files together.
3. Select **Solar System** to visit the Sun, or select the red **You are here** pin to visit Earth.
4. Select **Start tour** to travel between planets, or choose a planet from the bottom of the screen.

The tour runs offline without a build step. The ZIP includes all scripts, textures, and elevation data.

## Dependencies

| Task | What you need |
| --- | --- |
| Run the tour | A browser with JavaScript and WebGL 2 enabled |
| Clone the repository | Git, if you prefer cloning to downloading the ZIP |
| Build the single HTML file or run the optional local server | Python 3 with the standard library (tested with Python 3.12.8) |

The demo uses WebGL 2 directly. It has no Node.js, npm, or third-party Python dependencies.

## Run from source

To get the source with Git, run these commands in a terminal.

```sh
git clone https://github.com/chedges/ray-marching-solar-system.git
cd ray-marching-solar-system
```

Open `index.html` directly. After editing the source files, reload the browser tab to see your changes.

If your browser blocks local files, start a local server from the folder containing `index.html`.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in your browser. Press **Ctrl+C** in the terminal to stop the server.

On Windows, you can replace `python3` with `py -3` in both Python commands if you use the Python launcher.

## Build a standalone HTML file

To share the tour as a single file, run the exporter from the project folder.

```sh
python3 export.py
```

The exporter creates `dist/Solar-System.html` and prints its location. Open that file in your browser to test it. You can move it anywhere and run it offline without Python or the source folder.

The generated file is excluded from Git.

## Troubleshooting

- **“This demo needs WebGL 2.”** Check that hardware acceleration is enabled in your browser. Restart the browser or try another browser with WebGL 2 support.
- **The scene is still.** The tour starts paused if your system requests reduced motion. Press **Space** to play.
- **Changes are missing from the standalone file.** Run `python3 export.py` again and reload `dist/Solar-System.html`.

## Explore the tour

The tour opens on the [Milky Way](https://chedges.github.io/ray-marching-solar-system/#milky-way). Drag to orbit the galaxy and scroll or pinch to zoom. Select the red **You are here** pin to visit Earth, or [start at the Sun](https://chedges.github.io/ray-marching-solar-system/#solar-system).

[![Ganymede magnified beside Jupiter](moon-scale.jpg)](https://chedges.github.io/ray-marching-solar-system/#solar-system)

Hover over a moon or its name to magnify it. Click or tap to pin the view.

Use **Explore scenes** beside the Raymarch logo to switch scenes or take one of three flights.

- **Mars Surface** follows Valles Marineris across Tharsis to Olympus Mons. Choose **Caldera** to jump to the summit.
- **Saturn Rings** takes you between ice fragments in the ring plane.
- **Kuiper Belt** takes you past icy bodies beyond Neptune.

![The approach to Olympus Mons](olympus-flight.jpg)

## Inspect a ray

Press **2** to see how many steps the shader takes per pixel. Press **I** to freeze the view, then click a pixel. Move the slider to follow the ray toward the surface. The inspector traces solid geometry, so you can probe the rock beneath the Martian dust.

| Control | Action |
| --- | --- |
| Drag or arrow keys | Orbit or look around |
| Scroll, pinch, W or S | Zoom or adjust flight speed |
| [ or ] | Visit the previous or next world |
| Space | Pause or resume |
| 1, 2, 3 | Show shading, step counts, or surface normals |
| M | Toggle moon labels |
| H | Hide or show controls |
| R | Reset the view |
| Esc | Close the active panel or return from a flight |

## Data and credits

The Milky Way is an artistic reconstruction. The pin marks the Sun’s approximate position in the [Orion Spur](https://science.nasa.gov/solar-system/solar-system-facts/), about 26,000 light-years from the galactic center. The shader samples starlight and dust along each ray through the disk.

The Mars flight uses [NASA Mars Global Surveyor MOLA elevation maps](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html). The canyon and volcano use 128 samples per degree. The crossing uses 16 samples per degree averaged from the 32-sample grid. The renderer exaggerates relief by 4.8 times and simulates dust and surface colors.

Each moon is scaled to its planet using [JPL satellite radii](https://ssd.jpl.nasa.gov/sats/phys_par/) and [planet radii](https://ssd.jpl.nasa.gov/planets/phys_par.html). The tour compresses distances and accelerates orbits. The Saturn and Kuiper Belt flights use procedurally generated ice.

[Solar System Scope](https://www.solarsystemscope.com/textures/) provides the texture maps under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The demo embeds the textures and applies custom shading.
