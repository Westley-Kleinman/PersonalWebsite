# Westley Kleinman - Portfolio

Static HTML/CSS/JS portfolio for mechanical engineering projects and professional experience.

## About
Mechanical engineering student at Duke University (B.S. expected May 2028, 3.88 GPA), founder of Monte, and former Duke Club Cycling president and lead safety officer.

## Technical Skills
- **CAD / Analysis**: SolidWorks, SolidWorks FEA, Fusion 360
- **Manufacturing**: RTM / composites, FGF pellet printing, fabrication, 3D printing
- **Software**: Python (GDAL / geopandas), Blender, Next.js, Three.js, TypeScript
- **Testing**: Custom impact test equipment, structured design validation

## Work Experience
1. **Re:3D Internship** - M61 canister reclamation into printable rPP; 139.7 g final FGF drone frame (~3.4x FOS); printer fleet recovery and FGF profiles (SBIR)
2. **Boyd Cycling Internship** - Wheel-impact rig (40 J UCI, up to 200 J) and RTM mold optimization at Time Bicycles / Boyd Cycling

## Class and personal projects
1. **Monte** - 3D-printed topographic trail maps; Next.js / Three.js e-commerce and GIS-to-STL pipeline at monte3d.com
2. **Bucket Washing System** - EGR 101 CompostNow prototype with a 43% reduction in cleaning time and a change from four operators to one

## Beyond engineering
1. **Duke Club Cycling** - Leadership and DukeCycling.dev, previously used by the club for ride scheduling, history, and proposals
2. **AI side quests** - Blackjack basic-strategy and card-counting game, plus the local multiplayer Lantern Kart Rally build
3. **CyberPatriot** - Team founder and three-time state champion

## Contact
- **Email**: westley.kleinman@duke.edu
- **LinkedIn**: [linkedin.com/in/westley-kleinman-154048332](https://linkedin.com/in/westley-kleinman-154048332)
- **GitHub**: [github.com/Westley-Kleinman](https://github.com/Westley-Kleinman)
- **Website**: [westleykleinman.com](https://westleykleinman.com)
- **Resume**: [resume.pdf](resume.pdf?v=20260805)

## Development
Run `python -m http.server 8000 --bind 127.0.0.1` and open [the local site](http://127.0.0.1:8000/). The HTML, CSS and JavaScript deploy directly without a build step.

The homepage links to two internships, two engineering projects, and two extracurricular case studies. The Duke Cycling card uses the [club site icon](https://github.com/Westley-Kleinman/Duke-Cycling/blob/HEAD/src/app/android-chrome-512x512.png). Keep their filenames stable for existing links. Each page includes its own header and footer and uses the same `styles.css` and `script.js`. Inter and IBM Plex Mono are self-hosted with their licenses in `fonts/`.

The rear hub in `images/hub.webp` is an AI-generated concept illustration. The project photographs and videos document the work. Small WebP previews and video posters live in `images/previews/`, with original media in the project directories.

## Media and data sources
- The [Duke](https://www.duke.edu/) and [re:3D](https://re3d.org/) marks come from the organizations’ sites. The Time and Boyd logos are existing site assets. The Monte wordmark uses Bebas Neue as on [Monte](https://www.monte3d.com/). [Devicon](https://devicon.dev/) supplies the software icons. Licenses are in `fonts/`, `images/brands/`, and `vendor/`.
- Westley’s [re:3D internship article](https://re3d.org/2026-summer-internship-perspectives-dream-big-print-huge-from-a-broken-printer-to-3d-printing-a-drone/) documents the printer repair, feedstock development, mount revisions, and the frame’s adhesion problems.
- The Vail viewer uses Monte’s published [elevation grid](https://www.monte3d.com/data/terrain/9030998fda4f92b141a2cd0eb7b272290bccefae.json) and [trail data](https://www.monte3d.com/data/trails/9030998fda4f92b141a2cd0eb7b272290bccefae.json). The local trail file retains each difficulty and raw longitude/latitude array. Terrain via OpenTopography, trails via OpenSkiMap, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The Three.js viewer exaggerates relief and adds a display base. Point elevations interpolate the grid. The exploded view separates data layers and does not specify the physical print assembly.
- The muted preview clips pair footage from the shop and the two washer stages. The uncut videos remain on the case study pages.
