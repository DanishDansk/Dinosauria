// The paleontologist corner, stop by stop. Text you can edit:
//   s = which stage (see stages.js), p = how to set it, h = title, t = caption (**bold**, blank line = new paragraph).
//   more = the longer read behind "Read more", in the format of library.js. A lesson without one uses its chapter from library.js.
export const GROUPS = [
  ["The place", "Where Hell Creek is, and what happened to it.", ["map", "now", "time"]],
  [
    "Reading the rocks",
    "What a formation is, how to read one, and how to get a T. rex out of it.",
    ["mud", "form", "read", "stone", "dig", "clock"],
  ],
  [
    "The world back then",
    "The air, the weather, the plants, who ate whom, and who lived on the other side of the world.",
    ["air", "weather", "plants", "web", "else"],
  ],
  ["The animal", "How a T. rex worked, and how anybody can know.", ["rex", "how"]],
  [
    "The end, and what’s left to find",
    "The worst day in history, and the questions still open.",
    ["end", "myths", "open"],
  ],
];
export const LESSONS = [
  {
    id: "map",
    n: "Where on Earth is this?",
    k: "Montana on a map, and the sea that used to cover it.",
    steps: [
      {
        s: "map",
        p: { v: [-99, 48, 66] },
        h: "Start with a map",
        t: "The gold patch is **Montana**, in the north of the United States. Everything in this game happens in its dry, empty north-east corner, along one river.",
      },
      {
        s: "map",
        p: { v: [-105.1, 46.7, 10.5], pins: 1 },
        h: "Hell Creek is a real creek",
        t: "A small one. It runs into Fort Peck Lake near Jordan, a town of fewer than 400 people. Winters are hard, and hardly anything grows taller than your knee. It’s also in the rocks where almost every **T. rex** in a museum was found. Tap the pins to meet a few.",
      },
      {
        s: "map",
        p: { v: [-101, 48, 60], sea: 1, t: 90 },
        h: "Now turn the clock back",
        t: "Drag the slider. A shallow sea ran right through the continent, from the Arctic to the Gulf of Mexico, and cut it in two. Geologists call the western half **Laramidia** and the eastern half **Appalachia**. Montana spent millions of years on the beach, or under water.",
      },
      {
        s: "map",
        p: { v: [-103, 47, 31], sea: 1, t: 67, flow: 1 },
        h: "The sea drains away",
        t: "By the time of T. rex, 67 million years ago, the water was pulling back to the east. Rivers from the rising mountains in the west followed it and spread mud over the old sea floor. That flat, green, soggy plain is the world of this game. Nobody knows exactly where the coast was, so take the line as a sketch.",
      },
      {
        s: "map",
        p: { v: [-103.6, 46.7, 19], rocks: 1 },
        h: "What’s left of it",
        t: "The mud turned to rock. Where today’s rivers cut into it, the old plain comes back to the surface, in **Montana, North Dakota and South Dakota**. Wyoming and Canada have pieces of the same plain under other names: Lance, Scollard, Frenchman.",
      },
    ],
    more: `
# How do you map a sea that’s gone?
You look for what it left behind. Dark shale with ammonites means open water. Clean, rippled sand means a beach. Mud with roots in it means land. Mark enough of those spots for one moment in time, draw a line between wet and dry, and you have a coast.
At its biggest the sea was about 5,000 km long and in places perhaps 600 metres deep. In Montana it left slowly at first, some 50 km in a million years, and then more than ten times faster.
@ency gill
# Montana has moved too
Continents drift. In T. rex’s time this spot lay a little further north than now, at about 52 degrees instead of 47. That’s level with London.
@hcwk
# Why so many T. rex from one place?
More than 95 out of 100 T. rex in museums come from these rocks. Partly because T. rex lived here, partly because the rock is the right age, soft, bare and easy to walk on. And partly because people keep going back to where the last one was found.
@smhc spec
# About this map
Coasts, borders, rivers and lakes are real data from Natural Earth. The old sea, the brown patches of rock and the pins are drawn by us from published descriptions. Read them as “roughly here”.`,
  },
  {
    id: "now",
    n: "Then and now",
    k: "Drag a handle between today’s badlands and the green plain.",
    steps: [
      {
        s: "wipe",
        p: { x: 0.5 },
        h: "One place, two worlds",
        t: "Drag the handle. On the left is the kind of country you’d walk through in north-east Montana today. On the right is the same corner of the world 67 million years ago, live from the game.",
      },
      {
        s: "wipe",
        p: { x: 0.93, side: 0 },
        h: "Today: dry, bare and cold",
        t: "About 7 °C on average over the year, and only some 32 cm of rain. That’s hard on farmers and a gift to scientists. With few plants to hold the ground, every storm washes away a little more rock, and out come the bones.",
      },
      {
        s: "wipe",
        p: { x: 0.07, side: 1 },
        h: "Then: warm, wet and green",
        t: "Palms grew here, so hard frost must have been rare. Estimates for the yearly average run from about 7 to 27 °C, depending on the method, with around a metre and a half of rain. Laurels, plane trees, dawn redwoods, ferns, and no grassland anywhere.",
      },
      {
        s: "wipe",
        p: { x: 0.07, side: 1 },
        h: "Could you last a day?",
        t: "Breathing would be fine, or at worst like high up in the mountains. Water is everywhere, though you’d want to boil it. The trouble is that you’re about the size of a teenage T. rex’s lunch, and an adult can smell you long before you see it.",
      },
    ],
    ch: "land",
    plus: `
# Where today’s numbers come from
Weather records for the town of Jordan: yearly highs and lows that average out near 7 °C, and about 32 cm of rain and snow. The badlands picture is our own computer painting, not a photo, and we squeezed more kinds of rock into one cliff than you’d normally see together.
@jord`,
  },
  {
    id: "time",
    n: "Three worlds, not one",
    k: "Drag through 230 million years and see who was alive.",
    steps: [
      {
        s: "era",
        p: { t: 212 },
        h: "Who was around when?",
        t: "Dinosaurs had the land for about 165 million years. Drag the slider and see who turns up. The numbers are millions of years ago.",
      },
      {
        s: "era",
        p: { t: 150, gap: 1 },
        h: "The one to tell your friends",
        t: "**Stegosaurus** had been gone for at least 75 million years when T. rex hatched. T. rex died out 66 million years ago. So T. rex lived closer to you than to Stegosaurus.",
      },
      {
        s: "year",
        p: {},
        h: "All of it in one year",
        t: "Squeeze the 231 million years since the first known dinosaurs into a single calendar. One day is about 630,000 years. Watch it run, or drag the slider and tap any day.",
      },
    ],
    ch: "time",
  },
  {
    id: "mud",
    n: "Make your own rock",
    k: "Pile up mud, sand and ash, bury a dinosaur, wait 66 million years.",
    steps: [
      {
        s: "mud",
        p: { m: 0 },
        h: "Every layer was once the ground",
        t: "Something could have stood on it. Tap the buttons and lay down a few layers of your own. Whatever comes last ends up on top.",
      },
      {
        s: "mud",
        p: { m: 1 },
        h: "Let something die",
        t: "A body lying in the open doesn’t last. Scavengers, sun and rain take it apart. So drop one in, then **bury it fast**. Which buttons save it?",
      },
      {
        s: "mud",
        p: { m: 2 },
        h: "Now wait",
        t: "Press the button and give it 66 million years. The weight squeezes the water out of the mud, minerals glue the grains together, the land rises, and a river cuts down through everything.",
      },
      {
        s: "mud",
        p: { m: 3 },
        h: "Read your own cliff",
        t: "Tap any layer and it tells you what you did there. That’s the whole trick of geology. Somebody else pressed the buttons, and you work out which ones.",
      },
    ],
    more: `
# How fast does it pile up?
The Hell Creek rocks are roughly 90 to 100 metres thick and took about two million years. That’s one metre every 20,000 years, on average. But nobody ever saw an average year. One flood drops half a metre, and then nothing happens for centuries. Most of the time left no trace at all, so a cliff is a book with nearly all its pages torn out.
@hcwk
# How fast is fast enough?
One group of bones in a sandstone from eastern Montana had been lying in the open for up to 15 years before the river finally covered them. They made it, but they were weathered and scattered. The really good skeletons went under quickly.
@msub umdt
# Why the ash matters
Volcanoes far to the west blew ash over this plain again and again. It’s the layer everybody hopes for, because you can measure how old it is. There’s a whole stop about that.`,
  },
  {
    id: "form",
    n: "What is a formation?",
    k: "Four chapters of one book, and how a chapter gets its name.",
    steps: [
      {
        s: "col",
        p: {},
        h: "A formation is a chapter",
        t: "Rocks come in stacks, and a stack reads like a book. A **formation** is one chapter: a body of rock that looks different enough from what’s above and below that you can recognise it and draw it on a map. It’s a name for **rock**. Not for a place, and not for a time.",
      },
      {
        s: "col",
        p: { tap: 1, sel: "hc" },
        h: "This cliff has four",
        t: "Tap a chapter to step into the world that made it.",
      },
      {
        s: "col",
        p: { sel: "hc" },
        h: "Where the name comes from",
        t: "You name a formation after a place where you can see it well. Barnum Brown came here in 1902 looking for dinosaurs, found the first T. rex to carry that name, and in 1907 wrote about the “Hell Creek beds”. The spot that every other outcrop is compared with is the **type section**. This one only got its official one in 2014.",
      },
      {
        s: "col",
        p: { rule: 1 },
        h: "Put a person next to it",
        t: "Around 100 metres of rock for about two million years. So one metre is roughly 20,000 years. Drag the person up the cliff. From boots to hat is about 35,000 years, seven times longer than people have been writing things down.",
      },
    ],
    more: `
# The rules
A formation has to look different from its neighbours, and it has to be thick and wide enough to draw on a map. If it’s nearly all one kind of rock, the name says so: Fox Hills **Sandstone**, Bearpaw **Shale**. If it’s a mix, like Hell Creek, it’s just called a formation.
Several formations together make a **group**. A piece of a formation that stands out can be named a **member**. Geologists argue about these names the way other people argue about football.
@utah npst
# How do you know where one stops?
The top of Hell Creek is usually drawn where the first thick, steady coal seam begins. Below it: grey, dull, swelling mud, with purple and brown bands. Above it: lighter, yellower beds in neat stripes, and a lot more coal. You can see the change from a car.
@fowl
# A chapter isn’t a date
This is the part people get wrong. The rock changed when the **landscape** changed, and that didn’t happen everywhere on the same day. In some places the coal begins right at the asteroid layer, in others a bit earlier or later. So “top of Hell Creek” and “end of the dinosaurs” are close, but they aren’t the same thing.
@sprn
# Same plain, other names
Rock doesn’t stop at a border, but names do. In Wyoming this chapter is called Lance, in Saskatchewan Frenchman, in Alberta Scollard. Same time, same animals.
@fowl hart`,
  },
  {
    id: "read",
    n: "How to read a cliff",
    k: "Take a hand lens, look closely, then try it yourself.",
    steps: [
      {
        s: "cliff",
        p: { rule: 1 },
        h: "The one rule",
        t: "Unless something has flipped them, the **bottom layer is the oldest**. You’re looking at a stack of old landscapes, with the youngest on top. Everything else is detective work.",
      },
      {
        s: "cliff",
        p: { lens: 1 },
        h: "Take the hand lens",
        t: "Drag it over the cliff and look closely. Colour, grain and pattern tell you what the place was like. There are eight kinds of rock to find.",
      },
      {
        s: "cliff",
        p: { ask: "old" },
        h: "Your turn: the oldest",
        t: "Tap the **oldest** layer in this cliff.",
      },
      {
        s: "cliff",
        p: { ask: "rex" },
        h: "Where would you look?",
        t: "You want a **T. rex**. Tap the part of the cliff where you’d start walking.",
      },
      {
        s: "cliff",
        p: { ask: "river" },
        h: "Find an old river",
        t: "Somewhere in the grey mud, a river bed got filled with sand. It looks like a pale, flat lens. Tap one.",
      },
      {
        s: "cliff",
        p: { ask: "last" },
        h: "The last day",
        t: "One thin line in this cliff is a single terrible day. Tap it.",
      },
    ],
    more: `
# What to look for
**Colour.** Black means a lot of dead plants. Red usually means iron that has rusted, or here, rock baked by a burning coal seam. Grey-green means wet and short of air. It’s a first hint, never proof.
**Grain size.** Rub it. Sand scratches, silt feels like flour, clay is smooth and sticks to a wet finger. The bigger the grain, the faster the water that carried it.
**Lines.** Flat lines mean still water. Tilted lines are the fronts of ripples and sand bars, and they lean the way the current ran.
**Things inside.** Roots mean land. Ammonites mean sea. A layer packed with teeth, scales and scraps means a river dropped everything it was carrying in one spot.
@umdr
# The popcorn
Volcanic ash that lands in wet places slowly becomes a clay called bentonite. It can soak up several times its own weight in water. When it dries the surface cracks and puffs up, exactly like popcorn. After rain the same slope is so slippery that you can’t stand on it.
@npsb
# The thin line
In a few places the asteroid layer is still there, three centimetres of clay in two stripes. The lower stripe was molten rock that flew through the air. The upper one has the metal iridium, which is rare on Earth and common in asteroids, and grains of quartz cracked in a pattern that only a huge shock can make.
@izet usgk
# Red caps
Lightning and grass fires set coal seams alight. They can smoulder for years and bake the rock above into something like brick. It’s called clinker. It’s much harder than mud, so hills with a red cap last longer than their neighbours.
@npsb`,
  },
  {
    id: "stone",
    n: "How a T. rex turns to stone",
    k: "Slide through 67 million years, from the river bank to your feet.",
    steps: [
      {
        s: "stone",
        p: { t: 0.03 },
        h: "A bad day by the river",
        t: "Old age, a fight, thirst. We can’t know. A T. rex dies on the bank. For most animals the story ends here: eaten, trampled, rotted, gone.",
      },
      {
        s: "stone",
        p: { t: 0.21 },
        h: "The lucky part: a flood",
        t: "The river bursts its banks and drops a blanket of mud. Cut off from the air and from hungry mouths, the bones stay together. Flesh and skin still rot away.",
      },
      {
        s: "stone",
        p: { t: 0.42 },
        h: "Deeper and deeper",
        t: "Flood after flood, for thousands and then millions of years. Hundreds of metres of mud and sand pile up on top and press it all into rock.",
      },
      {
        s: "stone",
        p: { t: 0.6 },
        h: "Water does the rest",
        t: "Groundwater creeps through the bone and leaves minerals in every tiny hole. The bone gets heavier, harder and darker. People say it “turns to stone”, but often a good part of the original bone mineral is still there.",
      },
      {
        s: "stone",
        p: { t: 0.81 },
        h: "Up again",
        t: "The sea leaves for good, the land rises, and rivers start to cut down. What took ages to build gets carried off, a few grains at a time.",
      },
      {
        s: "stone",
        p: { t: 1 },
        h: "And then someone walks by",
        t: "For a few years a bit of bone sticks out of the hill. If nobody comes, rain and frost break it into crumbs and it’s lost for ever. If somebody does, you get a T. rex.",
      },
    ],
    more: `
# How rare is it?
Very. One team worked out that about **2.5 billion** T. rex lived in total, and that roughly **one in 80 million** has turned up so far.
@mars
# What actually happens inside the bone
Bone is full of holes: canals for blood, spaces for cells, a spongy middle. After burial, water seeps through and leaves minerals behind, often silica or iron, until the holes are full. That’s called **permineralisation**. It can copy the bone so well that you can still count its growth rings under a microscope.
Sometimes the bone itself gets swapped out, bit by bit. Sometimes hardly anything changes at all.
@npsp umdt nhmf
# Why rivers?
Most dinosaurs we know lived or died near water, because that’s where the mud is. Animals in mountains and dry hills had no such luck. Whole groups of dinosaurs must have existed that we’ll never hear about.
@nhmf`,
  },
  {
    id: "dig",
    n: "Dig one up",
    k: "Pick, brush, plaster. Careful with the pick.",
    steps: [
      {
        s: "dig",
        p: { m: "find" },
        h: "Something sticks out",
        t: "You’ve walked all morning with your eyes on the ground. And here, a row of brown spikes in the grey. Rock doesn’t do that. Tap it.",
      },
      {
        s: "dig",
        p: { m: "dig" },
        h: "Dig",
        t: "Rub the rock away. The **pick** is quick but breaks what it hits, so use it on bare rock and switch to the **brush** near bone.",
      },
      {
        s: "dig",
        p: { m: "map" },
        h: "Draw it first",
        t: "Before a single bone leaves the ground, everything gets measured, photographed and drawn on a grid. How the bones lie tells you whether the animal was buried in one go, pulled apart, or washed in by a river. Once you lift them, that’s gone.",
      },
      {
        s: "dig",
        p: { m: "jacket" },
        h: "Wrap it like a broken leg",
        t: "Damp paper first, then strips of sacking dipped in plaster. Each white lump is called a **jacket**. A big one can weigh more than a car.",
      },
      {
        s: "dig",
        p: { m: "lab" },
        h: "The slow part",
        t: "Getting **Sue**, the famous T. rex in Chicago, out of the ground took six people 17 days. Cleaning and repairing the bones took twelve people more than 30,000 hours.",
      },
    ],
    more: `
# If you ever find one
Leave it where it is. Take a photo with a coin or your shoe for size, note the place exactly, and call a museum. Where it lay is half of what it can tell.
In the United States it matters whose land it is. On public land you need a research permit for anything with a backbone, even to make a cast. On private land the fossil belongs to whoever owns the surface. A court in Montana had to settle that one, over a skeleton of a Nanotyrannus and a Triceratops worth millions. Other countries have their own rules, and in many of them every fossil belongs to the state.
@blmf murr
# Sue
Sue Hendrickson found it in 1990 near Faith, South Dakota, when she saw a few big vertebrae sticking out of a slope. It’s still the most complete grown T. rex, at about 90%.
@suef spec
# Why the neck bends back
Many skeletons lie like this one, head thrown over the back. Water, drying tendons or the last moments of life have all been blamed. Our dig site is made up, but the pose isn’t.`,
  },
  {
    id: "clock",
    n: "How old is it?",
    k: "A crystal that has been counting for 66 million years.",
    steps: [
      {
        s: "clock",
        p: { m: 0, t: 0 },
        h: "Ash is a clock",
        t: "You usually can’t date a bone. You date the **volcanic ash** near it. Ash holds tiny crystals called zircons, and when they form they lock in a little **uranium** and hardly any lead. Here’s one with a hundred atoms of uranium-235.",
      },
      {
        s: "clock",
        p: { m: 1 },
        h: "Start it",
        t: "Slide through time. One by one, uranium atoms end up as **lead**, and heat, cold or pressure make no difference to the speed. After 704 million years, half of them have changed.",
      },
      {
        s: "clock",
        p: { m: 2 },
        h: "Read one yourself",
        t: "The lab has counted this crystal: about **6 in every 100** atoms are lead by now. Move the slider until yours matches. How old is the ash?",
      },
      {
        s: "clock",
        p: { m: 3 },
        h: "The sandwich",
        t: "Now you have two layers of ash with a bone in between. The bone has to be younger than the ash below it and older than the ash above. That’s how a date ends up on a museum sign.",
      },
    ],
    more: `
# How good is the clock?
Astonishing. The ash next to the asteroid layer in Montana has been measured at 66.043 million years, give or take about 10,000. That’s like telling somebody’s age to within half a week. Add up every possible error, and it’s still only 43,000 either way.
@sprn
# Two clocks in one crystal
Zircon holds two kinds of uranium, and each has its own speed. Uranium-238 takes about four and a half billion years to lose half. If both clocks agree, you can trust the crystal. If they don’t, it leaked, and you throw it away.
# The barcode
The Earth’s magnetic field has flipped many times, north for south. Iron grains in fresh mud line up with it and stay that way. Those flips make a pattern of long and short stripes that you can match between Montana, Italy and the bottom of the Atlantic.
@fowl robe`,
  },
  {
    id: "air",
    n: "The air you’d breathe",
    k: "Slide the oxygen and feel what it does to you.",
    steps: [
      {
        s: "air",
        p: { o: 21 },
        h: "Take a breath",
        t: "About **21%** of it is oxygen. The rest is nearly all nitrogen, which does nothing for you. So how much oxygen did dinosaurs have? Nobody can open a bottle of Cretaceous air, and there are two very different answers.",
      },
      {
        s: "air",
        p: { o: 12 },
        h: "Answer one: thin air",
        t: "The chemistry of old tree resin says 10 to 15%. Step out of the time machine and it’s like being dropped on a high mountain. Your heart races, and you can’t finish a sentence.",
      },
      {
        s: "air",
        p: { o: 27 },
        h: "Answer two: plenty",
        t: "Charcoal says more than today. Below about 15% a forest can’t stay on fire, and rocks from this time have plenty of charcoal, so there was enough oxygen to burn. With this much, fires start easily and burn hot. So far this side has the better evidence.",
      },
      {
        s: "fig",
        p: { f: "lung" },
        h: "They breathed better than you",
        t: "Your lungs mix fresh air with stale air. Birds have **air sacs** that push it through in one direction. T. rex had them too. More oxygen from every breath, lighter bones, and cooling built in.",
      },
      {
        s: "fig",
        p: { f: "co2" },
        h: "The other gas",
        t: "Carbon dioxide traps heat. In 2025 a team measured it from dinosaur **teeth**: around 750 parts per million in T. rex’s time, against 280 before we started burning coal. It wouldn’t hurt you. It did make the planet warm.",
      },
    ],
    ch: "air",
  },
  {
    id: "weather",
    n: "Weather, days and nights",
    k: "Palms, floods, short days and unfamiliar stars.",
    steps: [
      {
        s: "sky",
        p: { h: 14.5, find: "p1" },
        h: "Palms in Montana",
        t: "A palm can’t take hard frost, so a palm fossil works like a thermometer: winters had to be mild. Leaf shapes say 7 to 20 °C over the year. Molecules from old swamp bacteria say 24 to 27. That’s the gap between Paris and Bangkok, so it isn’t settled.",
      },
      {
        s: "sky",
        p: { h: 13, storm: 1 },
        h: "Rain makes fossils",
        t: "About one and a half metres a year, more than twice what London gets. Rivers burst their banks and dumped mud on everything. No floods, no fossils.",
      },
      {
        s: "sky",
        p: { day: 1, h: 8 },
        h: "A day was shorter",
        t: "Slide through one. The Moon slows the Earth’s spin a tiny bit, and back then it hadn’t slowed it as much. A day lasted about **23 and a half hours**, and there were 372 of them in a year. The growth lines of a clam gave it away.",
      },
      {
        s: "sky",
        p: { h: 23 },
        h: "Stars you wouldn’t know",
        t: "In 66 million years every star has moved. No Orion, no Southern Cross. The Moon was a little closer, by about 2,500 km. You’d never notice that, but you’d be completely lost at night.",
      },
    ],
    ch: "weather",
  },
  {
    id: "plants",
    n: "The plants",
    k: "Walk up to a dawn redwood. Look for the grass that isn’t there.",
    steps: [
      {
        s: "plant",
        p: { k: "c" },
        h: "A T. rex is a walking pile of leaves",
        t: "It ate animals that ate plants. So if you want to understand a lost world, start with what was green. Tap a name to walk up to it.",
      },
      {
        s: "plant",
        p: { k: "b" },
        h: "Not the jungle from the films",
        t: "Films fill the background with tree ferns and cycads. At Hell Creek, 80 to 90% of the kinds of leaf come from **flowering plants**. And the most normal plant in your world, grass, is missing from the open ground.",
      },
      {
        s: "plant",
        p: { k: "fl" },
        h: "Gardeners that weigh ten tonnes",
        t: "In 2025 a team suggested that big plant-eaters kept the forest open by trampling and eating it, and that dark, dense forest only spread once they were gone. It’s a new idea, not a proven one.",
      },
    ],
    ch: "plants",
    plus: `
# The water plants
The big floating rosettes in the game are modelled on **Cobbania**, a relative of today’s water lettuce that grew in quiet water across western North America late in the Cretaceous.
@cobb`,
  },
  {
    id: "web",
    n: "Who ate whom",
    k: "Tap an animal and follow the food.",
    steps: [
      {
        s: "web",
        p: { k: "trike" },
        h: "Tap an animal",
        t: "The lines show who ate whom. Healed bites prove a few of these meals. The rest is worked out from teeth, size and what lived where.",
      },
      {
        s: "web",
        p: { count: 1 },
        h: "Why hunters are rare",
        t: "A plant-eater burns nearly everything it eats just staying alive, so it takes a great many of them to feed one hunter. One team put a number on it: about **20,000 grown T. rex** alive at any one time, across western North America. The honest error is huge, from 1,300 to 328,000.",
      },
      {
        s: "web",
        p: { k: "edmo", only: 1 },
        h: "Proof of a fight",
        t: "A tooth mark only says that something got eaten. For a hunt you need a wound that **healed**. There is one: a duckbill tail with a T. rex tooth still stuck in it and new bone grown around. It was attacked, got away, and lived.",
      },
    ],
    ch: "web",
  },
  {
    id: "rex",
    n: "How a T. rex worked",
    k: "Grow one from a chick, then tap its parts.",
    steps: [
      {
        s: "body",
        p: { grow: 1 },
        h: "Forty years to grow up",
        t: "Slide from hatchling to adult. A baby was about as long as a cat. Rings in the bones say it took **35 to 40 years** to reach full size, and for most of that time it hunted small, quick things.",
      },
      {
        s: "body",
        p: { spots: 1 },
        h: "Tap a part",
        t: "Each dot is something we know, or something we’d love to.",
      },
      {
        s: "body",
        p: { walk: 1 },
        h: "Could it run?",
        t: "A grown one has eight tonnes landing on one leg. Most models give it a long, fast walk, somewhere between 18 and 40 km/h. That’s how ours moves, with one foot always on the ground. Its children could run.",
      },
      {
        s: "race",
        p: {},
        h: "Would it catch you?",
        t: "Over a short distance, probably yes, if you’re jogging. Not if you’re in a car. And it wouldn’t need to be quick, because it could smell you from very far away.",
      },
    ],
    ch: "rex",
  },
  {
    id: "how",
    n: "How can you know that?",
    k: "Count the rings, measure the tracks.",
    steps: [
      {
        s: "ring",
        p: {},
        h: "How old was it?",
        t: "The best question in science is “how do you know?”. Take age. Slice a leg bone, and there are rings, about one a year. Tap them one by one, from the outside in.",
      },
      {
        s: "track",
        p: {},
        h: "How fast was it?",
        t: "Pull the footprints apart. Long steps on short legs mean speed. In 1976 a scientist compared living animals of all sizes and found one rule that fits them all. This game moves its animals with the same rule.",
      },
      { s: "cards", p: { set: "how" }, h: "Weight, colour, clones", t: "Tap a question." },
    ],
    ch: "how",
  },
  {
    id: "end",
    n: "The last day",
    k: "An asteroid, minute by minute, from where you stand.",
    steps: [
      {
        s: "end",
        p: { m: 0 },
        h: "A spring morning",
        t: "We even know the season. Fish in North Dakota died that very day, and their bones had just started the fast growth of the warm months.",
      },
      {
        s: "end",
        p: { m: 1 },
        h: "Second 0",
        t: "A rock 12 to 14 km across, wider than Everest is high, hits the coast of Mexico at about 18 km a second. It goes straight through the sea and kilometres of stone, and leaves a hole **180 to 200 km** wide.",
      },
      {
        s: "end",
        p: { m: 2 },
        h: "Hours",
        t: "Blown-out rock rides around the planet in four to five hours and rains back down, glowing. Fires start. In North Dakota a wave of river water buries fish alive.",
      },
      {
        s: "end",
        p: { m: 3 },
        h: "Weeks",
        t: "Dust, soot and sulfur spread out. Noon looks like dusk, then like night. Leaves stop growing.",
      },
      {
        s: "end",
        p: { m: 4 },
        h: "Years",
        t: "15 to 26 °C colder than before, in the models. No leaves, no Triceratops. No Triceratops, no T. rex. It falls from the bottom up, and about three out of four species go with it.",
      },
      {
        s: "end",
        p: { m: 5 },
        h: "And then, ferns",
        t: "Temperatures crawl back over 15 to 30 years. Ferns come first, from spores in the soil. Crocodiles, turtles, frogs and small mammals make it through. So do a few birds, which means the dinosaurs never quite died out.",
      },
    ],
    ch: "end",
  },
  {
    id: "myths",
    n: "True or false?",
    k: "Thirty things people say about dinosaurs. How many do you get?",
    steps: [{ s: "quiz", p: {}, h: "", t: "" }],
  },
  {
    id: "open",
    n: "What nobody knows yet",
    k: "The open questions, and what changed in the last two years.",
    steps: [
      {
        s: "cards",
        p: { set: "open" },
        h: "Questions waiting for someone",
        t: "This is the best part. Dinosaur science isn’t finished, and some of what’s in this corner will turn out to be wrong. Tap a question.",
      },
      {
        s: "cards",
        p: { set: "new" },
        h: "New in 2025 and 2026",
        t: "A good share of this corner was found in the last two years.",
      },
    ],
    ch: "open",
  },
  {
    id: "else",
    n: "Who else was alive?",
    k: "Spin the globe of 66 million years ago and meet the neighbours.",
    steps: [
      {
        s: "globe",
        p: { t: 66, at: [36, -70], tag: "hc", tagn: "T. rex lived here", who: "rex" },
        h: "One corner of the world",
        t: "This is the Earth 66 million years ago. **Drag it.** T. rex lived in western North America and nowhere else. So what was going on in the rest of the world?\n\nThe land is today’s, moved back to where it was then. The pale blue parts are the shallow edges of the continents. The sea was higher than it is now, so a lot of the green was under water too.",
      },
      {
        s: "globe",
        p: { t: 66, slide: 1, at: [2, 68], tag: "ind", tagn: "India", who: "isisa" },
        h: "Nothing stays where it is",
        t: "Pull the slider towards today and watch **India**. It was an island, moving north by about 15 centimetres a year. That’s as fast as your hair grows, and very fast for a continent. Then it ran into Asia and pushed up the Himalayas. It’s still pushing.",
      },
      {
        s: "globe",
        p: { t: 66, pins: 1, sel: "hc" },
        h: "Tap a place",
        t: "Thirteen places where animals from the very last few million years have turned up. Tap a pin and its animals come out next to the globe. Drag one to turn it, tap it to hear it. The voices are our guess.",
      },
      {
        s: "globe",
        p: { t: 66, pins: 1, two: 1, at: [6, -34] },
        h: "Two different worlds",
        t: "The colours show who did the hunting. **Gold** is tyrannosaurs. **Red** is the short-faced and big-clawed hunters of the south. **Grey** means nobody has found a big hunter yet. North and south had been split by sea for so long that they ended up with different animals.\n\nThe odd ones out are the best part. A duckbill in Morocco. A giant southern long-neck in New Mexico. Somebody got across once in a while, by swimming, drifting, or walking over a strip of land that’s gone now.",
      },
      {
        s: "dates",
        h: "Did they really live at the same time?",
        t: "To date a bone you date the rock around it. With volcanic ash that works very well. Without it you need pollen, tiny sea shells or old magnetism, and people argue. The gold strip is T. rex’s time. **Tap a bar.**",
      },
      {
        s: "globe",
        p: { t: 66, pins: 1, boom: 1, at: [20, -64] },
        h: "Nobody was far enough away",
        t: "Then the asteroid came down in Mexico. The thin rings are 2,000, 5,000, 10,000 and 15,000 kilometres from the crater. Tap a pin to see how far each place was. Of all the dinosaurs on this globe, only a few kinds of small bird came through.",
      },
    ],
    more: `
This is the short version of a big list. Here’s how we picked, and what’s missing.
# Why only thirteen places?
Because rock of exactly this age is rare. Most of it was sea floor, or has been worn away, or lies under a forest or a city. Almost everything we know about the last dinosaurs comes from **western North America**. For the whole of Africa it’s mostly one mining area in Morocco. From Australia there’s next to nothing. So the pins show where people have found bones, not where dinosaurs lived. They lived everywhere.
# How we picked
The animal’s rocks had to overlap with T. rex’s time, 68 to 66 million years ago, or at least possibly overlap. That last part matters. The three from **Mongolia** come from rocks nobody can date well. **Magyarosaurus** from Romania is probably a little too old. The two duckbills from the **Amur** depend on what you think of some pollen. And the bird from **Antarctica** lived right at the start, around the time of the very first T. rex. Every page says so.
@tana dddz olor vega2
# Rocks can surprise you
For years the New Mexico animals were thought to be 70 million years old. In 2025 new measurements moved them to the last few hundred thousand years before the asteroid. Nothing about the bones had changed. Somebody just measured the rock again, and better.
@flyn
# Who’s missing
Plenty. Hațeg Island had **Hatzegopteryx**, a flying reptile as tall as a giraffe that probably walked around and picked up dwarf dinosaurs like snacks. Patagonia had a second short-faced hunter, Koleken, without the horns. Spain and France had their own duckbills. And most of the species alive back then haven’t been found, and never will be.
@nais wcolo
# How the globe was made
Scientists read old magnetism in the sea floor and in lava to work out how every plate moved. We took one of those reconstructions, from 2016, and turned today’s coastlines back with it. Real coasts looked different. Europe, for one, was mostly islands.
@matt`,
  },
];
/** Tap-to-turn cards. [question, answer, sources] */
export const CARDS = {
  how: [
    [
      "How heavy was it?",
      "Measure how thick the leg bones are, or build a body around the skeleton in 3D and take its volume. Expect either to be off by a quarter. We did the second one for the animals in this game and had to slim several of them down.",
      ["alex", "bish", "wood"],
    ],
    [
      "What colour was it?",
      "Mostly we have no idea. A few fossils kept tiny pigment capsules, and their shape gives the colour away. Sinosauropteryx had a reddish, banded tail. For T. rex nobody has published a thing.",
      ["colr"],
    ],
    [
      "Could we bring one back?",
      "No. DNA falls apart. In bone, half of it is gone after about 521 years, then half of the rest, and so on. After a million and a half years nothing you could read is left. T. rex is 66 million years old.",
      ["alle"],
    ],
    [
      "Why does it matter who owns the bones?",
      "More than half of the known young T. rex fossils are in private hands. If a scientist can’t go back and check a bone, it can’t properly count as evidence. And young ones are exactly what we’re missing.",
      ["carr"],
    ],
  ],
  open: [
    [
      "What did a half-grown T. rex look like?",
      "The slim, leggy skeletons everybody used turned out to be a different animal, Nanotyrannus. No complete young T. rex has been described.",
      ["zann", "carr"],
    ],
    [
      "What were the arms for?",
      "Over a hundred years of ideas, no answer. They were strong for their size. One thought is that they shrank to stay out of the way when several animals fed on one body.",
      ["trex"],
    ],
    [
      "Did they live in groups?",
      "Related tyrannosaurs have been found together. That could be a family, or a flood.",
      ["trex"],
    ],
    [
      "What did they sound like?",
      "No voice has ever fossilised. Crocodiles and ostriches boom with the mouth shut, so a deep rumble is a better guess than a roar.",
      ["ried"],
    ],
    [
      "Where are the eggs?",
      "Not one T. rex egg or nest has ever been found. Maybe the shells were soft, maybe we’ve been looking in the wrong place.",
      ["long"],
    ],
    [
      "Would they still be here without the asteroid?",
      "Quite possibly. Two studies from 2025 found them doing fine in North America right up to the end.",
      ["flyn", "dean"],
    ],
  ],
  new: [
    [
      "T. rex grew up slowly",
      "35 to 40 years to full size, not 20. A team looked at 17 animals in a special light and found rings everyone had missed. (2026)",
      ["wood"],
    ],
    ["The first hatchling", "One tiny foot bone and some baby teeth, already worn. (2026)", ["long"]],
    ["It ran warm", "Three teeth gave its body temperature: about 36 °C, like yours. (2026)", ["flor"]],
    [
      "Toes first",
      "A study of its feet says it landed on its toes, the way running birds do. (2026)",
      ["boey"],
    ],
    [
      "Nanotyrannus is back",
      "For forty years most people called it a teenage T. rex. Then a fully grown one turned up, at a tenth of the weight. (2025)",
      ["zann", "grif"],
    ],
    [
      "Hooves on a duckbill",
      "Two Edmontosaurus “mummies” showed hooves and a row of spikes along the tail. (2025)",
      ["sere"],
    ],
    [
      "A new flying reptile",
      "A neck bone found next to a famous skeleton got its own name: Infernodrakon, about 3 to 4 metres from wing tip to wing tip. (2025)",
      ["infe"],
    ],
    [
      "Air from teeth",
      "A dinosaur’s breath leaves a trace in its enamel, and from that you can work out the carbon dioxide in the air. (2025)",
      ["teet"],
    ],
    [
      "No slow goodbye",
      "New dates put the dinosaurs of New Mexico in the last 400,000 years before the asteroid. They were doing fine. (2025)",
      ["flyn"],
    ],
    [
      "Crocodile for dinner",
      "Joaquinraptor, a big-clawed hunter from Argentina, was found with the arm bone of a crocodile relative between its jaws. (2025)",
      ["joaq"],
    ],
    [
      "Dwarfs and a giant",
      "Romania’s dinosaur island was famous for its tiny long-necks. Now there’s a 12-metre one from the same area. (2025)",
      ["dddz"],
    ],
    [
      "A duck’s cousin in Antarctica",
      "A skull 69 million years old shows that Vegavis was a modern bird, and that it dived for its food. (2025)",
      ["vega2"],
    ],
  ],
};
