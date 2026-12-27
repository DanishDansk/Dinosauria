# Forty Rings

A 3D browser game. You live one Tyrannosaurus rex life, from the egg to king of a river plain, over 41 years. Then you come back 67 million years later as the paleontologist, dig yourself up and work out from your own bones how you died.

Plays in a recent Chrome, Edge, Firefox or Safari on a computer, and on a recent tablet or phone with touch controls. There is nothing to install. A computer or tablet is best: it's a big, detailed world for a small screen.

## Put it online with GitHub Pages

1. Make a new **public** repository on GitHub.
2. Unzip this folder on your computer. On the repository page choose **Add file, Upload files**, drag in everything inside the folder, and press **Commit changes**.
3. Open **Settings, Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute or two the game is at `https://YOUR-NAME.github.io/YOUR-REPO/`.

## Run it on your own computer

Opening `index.html` by double-clicking won't work, because browsers block that. Start a small server in this folder and open http://localhost:8000:

    python -m http.server 8000

## Keys

| Key | What it does |
| --- | --- |
| W A S D | Move |
| Shift | Run |
| Click | Bite. Hold over a carcass to eat |
| C | Hide |
| E | Smell: blue for goal and food, orange for danger |
| R | Rest and heal. From midyear, skips to next year if the goal is done |
| Space | Call, growl, and later rumble |
| J, M, Esc | Journal, map, pause |
| H | Show or hide the list of keys. It fades by itself after about a minute |

On a touch screen, drag on the left to move, drag on the right to look, and use the buttons for the rest.

Your life is saved in the browser. To move it to another computer, copy the save code in Settings.

## What's in here

| File | What it does |
| --- | --- |
| `js/data.js` | Every year's goal and story, the animals' numbers, the field notes |
| `js/game.js` | Years, growth, goals, death, events, saving |
| `js/creatures.js` | How the animals think: grazing, hiding, hunting each other |
| `js/herds.js` | Herd life: feeding, drinking, resting, travelling, fighting each other |
| `js/life.js` | Flying birds, pterosaurs, insects, fish, fireflies, falling leaves |
| `js/player.js` | Movement, biting, hiding, camera |
| `js/physics.js` | Weight, speed, turning and strides, with sources |
| `js/engine.js` | Light, sky, mist, picture quality |
| `js/land.js`, `js/flora.js` | The plain, water, trees and ferns |
| `js/rig.js` | How the animals walk and move |
| `js/limp.js` | What happens to a body when it dies: weight, joints and friction |
| `js/hatch.js` | The egg, from inside and outside |
| `js/injury.js` | Which blows reach the bone, and the scars they leave on the skin |
| `js/self.js` | Digging yourself up, from the river to the museum |
| `js/quarry.js` | Montana today: the badlands and the rock you dig away |
| `js/bones.js` | The skeleton, with every old and new wound |
| `js/case.js` | How you died, what the bones can prove, and all the text that goes with it |
| `js/ui.js`, `style.css` | Menus and meters |
| `js/lessons.js` | The 19 stops of the paleontologist corner: every step and its text |
| `js/stages1.js`, `js/stages2.js` | What you play with at each stop: map, cliff, dig, dating, food web and so on |
| `js/globe.js` | The globe of 66 million years ago and the chart of dates |
| `js/studio.js` | The dark room that shows an animal in 3D next to the globe, plus weights, voices and the person for size |
| `js/library.js` | The longer reads behind “Read more”, and the true or false questions |
| `js/animals.js`, `js/animals2.js` | The page about each animal. The second file has the 33 that lived at the same time as T. rex, and the places they come from |
| `js/sources.js` | Every source, with its link |
| `js/figures.js` | Small pictures inside the longer reads |
| `js/corner.js` | The corner itself: pages, steps and the 3D viewer |
| `js/audio.js` | All the sound, made in code |
| `assets/` | The 3D models and textures, packed into a few big files. `co_` files are the pictures of the corner |

Start with `js/data.js` if you want to change difficulty, text or goals.

## The science

Each field note in the journal is marked known, debated or made up for the game. Names, dates and sources are in `js/data.js`.

You can dig yourself up whenever you die, after a full life, from Past lives, or from the top of the paleontologist corner. The skeleton lies the way your body fell. Its broken bones, bites and rings come from the life you played. The clues are read the way real researchers read them, and sometimes the right answer is that nobody can tell.

The paleontologist corner, in the title menu and the pause menu, is a hands-on tour with 19 stops. You drag a map of Montana back in time, spin the globe of 66 million years ago and call up the animals of any place in 3D, pile up mud and bury a dinosaur, read a cliff with a hand lens, dig up a skeleton, date a crystal, slide the oxygen, follow the food web and stand there on the last day. After that there are pages on 54 animals: 23 from the game, 25 that lived in the same last few million years in other parts of the world, and 6 from other times. Where the date or the look of an animal is a guess, its page says so.

Sources are linked under the text. It was checked in December 2026. If something goes out of date, edit `js/lessons.js`, `js/library.js`, `js/animals.js`, `js/animals2.js` or `js/case.js`.

The cliff, the dig and the rock close-ups are computer paintings made for this game, not photos. The coasts, borders and rivers on the map are real. The old sea is a sketch drawn from published maps. The globe shows today's coastlines turned back with a published model of how the plates moved.

The animal models were reworked in December 2026. The adult T. rex stands lower: the Field Museum gives SUE as 13 feet at the hip and more than 40 feet long (https://www.fieldmuseum.org/blog/sue-t-rex), and the old model was taller than that. Lips cover the teeth when the mouth is shut, after Cullen and others 2023, which not everyone accepts. Skin colour, the wrinkle pattern and the round dark eye are guesses.

## Other people's work

- [three.js](https://threejs.org), MIT licence, in `lib/three-LICENSE.txt`
- Coastlines, borders, rivers and lakes from [Natural Earth](https://www.naturalearthdata.com), public domain
- Plate motions and coastlines on the globe from Matthews and others 2016, *Global and Planetary Change*, and Seton and others 2012, *Earth-Science Reviews*, shared by the [EarthByte group](https://github.com/GPlates/pygplates-tutorials) under Creative Commons Attribution, simplified for this game
- Barlow and Barlow Condensed fonts, SIL Open Font Licence, in `lib/fonts/LICENSE.txt`

All animals, plants, land and sounds were made for this game.
