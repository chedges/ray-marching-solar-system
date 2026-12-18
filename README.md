# Raymarch · A Solar System Tour

Explore the Sun, eight planets, and 17 moons in a JavaScript and WebGL 2 ray marching demo. Pick a pixel to see how the renderer finds the surface behind it.

![Ganymede magnified beside Jupiter](moon-scale.jpg)

## Run the tour

Download and extract the repository or clone it. Open `index.html` in a browser with WebGL 2 enabled. The demo runs offline without a build step.

Select **Start tour** or choose a planet. Hover over a moon or its name to magnify it. Click or tap to pin the view.

The scene menu includes three flights.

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

## Export a single file

Run `python3 export.py` to create `dist/Solar-System.html`. The script uses the Python standard library and embeds the scripts, styles, and data in the HTML file.

## Data and credits

The Mars flight uses [NASA Mars Global Surveyor MOLA elevation maps](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html). The canyon and volcano use 128 samples per degree. The crossing uses 16 samples per degree averaged from the 32-sample grid. The renderer exaggerates relief by 4.8 times and simulates dust and surface colors.

Each moon is scaled to its planet using [JPL satellite radii](https://ssd.jpl.nasa.gov/sats/phys_par/) and [planet radii](https://ssd.jpl.nasa.gov/planets/phys_par.html). The tour compresses distances and accelerates orbits. The Saturn and Kuiper Belt flights use procedurally generated ice.

[Solar System Scope](https://www.solarsystemscope.com/textures/) provides the texture maps under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The demo embeds the textures and applies custom shading.
