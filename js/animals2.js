// Thirty-three more animals from the last few million years before the asteroid, and the places they came from.
// Same format as animals.js. pl: place (see SITES). d: [length, kg] used for the 3D model when it isn't in the game.
/** Where they were found. pin: id in co_world.json. ma: [oldest, youngest] from the rocks. sure: 1 dated, 2 good clues, 3 still argued. */
export const SITES = [
  {
    id: "hc",
    n: "Hell Creek",
    c: "Montana, Wyoming and the Dakotas",
    ma: [68, 66],
    sure: 1,
    by: "Ash layers and the asteroid layer on top",
    t: "Your home. Ash layers and the asteroid’s own layer pin the date down better than almost anywhere else.",
    a: ["rex", "toro", "denver", "sphae", "trier", "pecti", "eoneo", "avis", "broda"],
  },
  {
    id: "nm",
    n: "New Mexico",
    c: "United States",
    ma: [66.4, 66],
    sure: 1,
    by: "Crystals and magnetic rock, 2025",
    t: "New dates from 2025 put these animals in the **last 400,000 years**. T. rex was here too, next to the biggest long-neck in North America.",
    a: ["alamo", "dineo"],
  },
  {
    id: "ca",
    n: "California",
    c: "United States",
    ma: [69, 66],
    sure: 2,
    by: "Sea fossils in the same rock",
    t: "This was sea floor. Dead dinosaurs drifted out from the coast and sank.",
    a: ["augus"],
  },
  {
    id: "pa",
    n: "Patagonia",
    c: "Argentina",
    ma: [69, 66],
    sure: 2,
    by: "Magnetic rock and pollen",
    t: "No tyrannosaurs down here. The top jobs went to short-faced hunters with stubs for arms, and to slim ones with giant claws.",
    a: ["carno", "joaq", "titmy"],
  },
  {
    id: "mg",
    n: "Madagascar",
    c: "An island even then",
    ma: [70, 66],
    sure: 2,
    by: "Sea fossils and magnetic rock above it",
    t: "Cut off from everything for about 20 million years, with rivers that turned to dust in the dry season.",
    a: ["majun", "masia", "rapet", "rahon"],
  },
  {
    id: "mo",
    n: "Morocco",
    c: "North Africa",
    ma: [67, 66],
    sure: 2,
    by: "Sharks’ teeth in the phosphate",
    t: "Miners dig phosphate here, the remains of a rich sea floor. Once in a long while a dinosaur bone turns up between the sharks’ teeth.",
    a: ["minqa", "chena"],
  },
  {
    id: "ind",
    n: "India",
    c: "An island racing north",
    ma: [69, 66],
    sure: 2,
    by: "The lava on top of it",
    t: "Watch it on the globe. India was alone in the ocean, and huge lava flows were starting to bury it.",
    a: ["rajas", "isisa"],
  },
  {
    id: "ro",
    n: "Hațeg Island",
    c: "Romania",
    ma: [72, 66],
    sure: 3,
    by: "Pollen and magnetic rock",
    t: "Europe was a scatter of warm islands. The rocks here cover several million years, so not all of these animals knew each other, or lived as late as T. rex.",
    a: ["magya", "zalmo"],
  },
  {
    id: "be",
    n: "Belgium",
    c: "Near Maastricht",
    ma: [66.8, 66.7],
    sure: 1,
    by: "Position under the asteroid layer",
    t: "The whole last chapter of the dinosaurs, the Maastrichtian, is named after the city next door.",
    a: ["aster"],
  },
  {
    id: "am",
    n: "The Amur river",
    c: "Russia and China",
    ma: [68, 66],
    sure: 3,
    by: "Pollen, and people disagree",
    t: "Duckbills by the hundred, on both banks of a river that is now a border.",
    a: ["charo", "oloro"],
  },
  {
    id: "ga",
    n: "Ganzhou",
    c: "Southern China",
    ma: [67, 66.4],
    sure: 2,
    by: "One date from the rocks, some beds are argued",
    t: "Builders keep running into fossils here. Hardly any other place has so many kinds of parrot-faced oviraptorids.",
    a: ["qianz", "coryt"],
  },
  {
    id: "go",
    n: "The Gobi",
    c: "Mongolia",
    ma: [72, 66],
    sure: 3,
    by: "Teeth, give or take 2.5 million years",
    t: "The big question mark. These rocks have no ash to date. In 2023 a team measured the dinosaurs’ own **teeth** and got 66.7 million years, give or take 2.5 million.",
    a: ["tarbo", "theri", "deino"],
  },
  {
    id: "an",
    n: "Vega Island",
    c: "Antarctica",
    ma: [69.2, 68.4],
    sure: 1,
    by: "Sea fossils and magnetic rock",
    t: "No ice. Forest came down to the water, and the winters were cool and dark.",
    a: ["vega"],
  },
];
const W = (id, n, say, m, f, t, o) => ({ id, n, say, m, f, t, neu: 1, ...o });
export const MORE = [
  W(
    "toro",
    "Torosaurus",
    "TOR-oh-SORE-us",
    [["Adult", "toro", 8.5]],
    [
      ["Means", "Lizard with holes, for its frill"],
      ["Lived", "68 to 66 million years ago"],
      ["Size", "7.5 to 9 m, 6 to 11 tonnes"],
      ["Food", "Tough, low plants"],
    ],
    `
Triceratops’s rare neighbour. Same body, same three horns, and a frill so long that the skull reaches **almost 3 metres**. That’s one of the longest heads any land animal ever had.
# Two big holes
The frill bone has two large round openings, covered with skin when it was alive. Triceratops’s frill is solid bone. Torosaurus also has ten or more little knobs along the back edge, where Triceratops usually has five.
@wtoro
# Or is it just an old Triceratops?
In 2010 two scientists said so: the frill grew longer and opened up with age, and every Torosaurus is a grandparent. It made headlines. Most people who checked since then disagree, partly because in 2022 two **not yet full-grown** ones were described from Canada. A young one can’t be the old version of something else.
@wtoro`,
    {
      home: 1,
      look: ["h", "b"],
      game: "Rare. It charges like Triceratops does, and the same trick works: step aside, then bite while it catches its breath.",
    },
  ),
  W(
    "denver",
    "Denversaurus",
    "DEN-ver-SORE-us",
    [["Adult", "denver", 6]],
    [
      ["Means", "Denver lizard, after the museum"],
      ["Lived", "About 68 to 66 million years ago"],
      ["Size", "About 6 m, 3 tonnes"],
      ["Food", "Low, soft plants"],
    ],
    `
The other armoured dinosaur at Hell Creek. It’s a cousin of Ankylosaurus from a branch that never had a tail club.
# So how did it fight?
With its shoulders. Its close relatives carried long **spikes** there, pointing forwards and out. The usual idea is that it dropped flat to protect its belly and shoved the spikes at whatever was bothering it.
# What we really have
One skull without its lower jaw, found in South Dakota in 1922, and some plates. A better skeleton nicknamed Tank may belong to it too, but nobody is sure. So the body here is borrowed from its relative Edmontonia.
@wdenv`,
    {
      home: 1,
      look: ["a", "h"],
      game: "It doesn’t run. If you push your luck it comes at you shoulder first.",
    },
  ),
  W(
    "sphae",
    "Sphaerotholus",
    "SFEER-oh-THO-lus",
    [["Adult", "sphae", 2.3]],
    [
      ["Means", "Ball dome"],
      ["Lived", "About 68 to 66 million years ago"],
      ["Size", "Maybe 2 to 2.5 m. A guess from the skull"],
      ["Food", "Mostly plants"],
    ],
    `
Pachycephalosaurus had a little neighbour with an even rounder head, and a neat row of small knobs around the back of it.
# Head only
Like most dome-heads, it’s known from its skull and hardly anything else. The rest of the body is thin bone that rarely survives. The dome is solid, so it lasts, rolls down rivers and ends up in museums.
@hcbio wsph`,
    {
      home: 1,
      look: ["h"],
      game: "Small groups at the edge of the woods. Two males may be busy banging heads, and that’s your moment.",
    },
  ),
  W(
    "trier",
    "Trierarchuncus",
    "try-er-ark-UN-kus",
    [["Adult", "trier", 1.3]],
    [
      ["Means", "Captain Hook, in Greek and Latin"],
      ["Lived", "68 to 66 million years ago"],
      ["Size", "A bit over a metre. A guess from its relatives"],
      ["Food", "Probably insects"],
    ],
    `
Yes, really: **Captain Hook**. It’s one of the oddest animals in the valley, a fluffy runner with two stubby arms and a single huge claw on each.
# What do you do with one claw?
Its relatives had very short, very strong arms, more like a mole’s than a hunter’s. The best guess is that it **ripped open rotten logs and insect nests**. One relative from Mongolia, Shuvuuia, had ears like an owl’s and eyes made for the dark.
@choi
# A claw that changed with age
All we have is a few claws, the end of a forearm and a piece of foot. That was still enough to see something new. Claws from young and old animals have different shapes, so the hook grew into its job.
@wtri`,
    {
      home: 1,
      look: ["a", "a"],
      game: "Always alone, always digging at something. It hears well and runs like a rabbit.",
    },
  ),
  W(
    "pecti",
    "Pectinodon",
    "peck-TIN-oh-don",
    [["Adult", "pecti", 1.8]],
    [
      ["Means", "Comb tooth"],
      ["Lived", "About 68 to 66 million years ago"],
      ["Size", "Maybe 2 m, about 20 kg. A guess from its relatives"],
      ["Food", "Small animals, and probably plants too"],
    ],
    `
Everything we have of it is **teeth**. Small ones, with big points along the back edge like a comb. They belong to the troodontids, the clever, long-legged cousins of the raptors.
# Big eyes, big brain
Better-known troodontids had some of the largest brains for their size of any dinosaur, about the level of an emu. Their eyes were huge and pointed forwards. They may have been out at dusk, when the mammals were.
# Meat, or salad?
Those comb-like teeth also look a bit like the teeth of plant-eating lizards. When a team measured the chemistry of troodontid teeth from Canada, it came out as a mixed diet. So picture a fox and not a wolf.
@wpec cull2`,
    {
      home: 1,
      look: ["h", "h"],
      game: "Comes out when the light goes. It wants the same lizards and frogs you do, and it backs off once you’re bigger than it is.",
    },
  ),
  W(
    "eoneo",
    "Eoneophron",
    "EE-oh-NEE-oh-fron",
    [["Adult", "eoneo", 2.3]],
    [
      ["Means", "Pharaoh’s dawn chicken from hell"],
      ["Lived", "About 67 million years ago"],
      ["Size", "About 78 kg, the weight of a person"],
      ["Food", "Probably plants and small animals"],
    ],
    `
Anzu is nicknamed the chicken from hell. In 2024 it got a smaller relative, and the people who named it couldn’t resist.
# A baby Anzu?
That’s what everyone assumed. It was a hind leg of the right shape in the wrong size. Then Kyle Atkins-Weltman, a student, had the bone sliced. The growth rings sat **close together near the edge**, which is what you see once an animal has stopped growing fast. It was a small adult, so it had to be something new.
A third, even smaller kind may be hiding in the drawers.
@smeo`,
    {
      home: 1,
      look: ["l"],
      game: "Quick, jumpy and mostly in pairs. If you can hide until it’s close, it’s a good meal for a teenager.",
    },
  ),
  W(
    "avis",
    "Avisaurus",
    "AY-vi-SORE-us",
    [["Adult", "avis", 0.5]],
    [
      ["Means", "Bird lizard"],
      ["Lived", "68 to 66 million years ago"],
      ["Size", "Up to about 1.7 kg, as heavy as a big hawk"],
      ["Food", "Meat, going by its feet"],
    ],
    `
A bird of prey, long before hawks existed. It belongs to the **opposite birds**, the most common birds of the dinosaur age. Most of them still had teeth, and little claws on their wings.
# Strong feet
All we have are foot bones. In 2024 a team compared them with those of living birds. The place where the foot-lifting muscle was attached is big and sits low, as it does in hawks and owls that **carry heavy prey**. When the first bone was named in 1985, people thought it came from a small dinosaur.
@clar wavis
# None of them made it
Hell Creek had several kinds of opposite bird. After the asteroid there’s no trace of the whole group. The birds outside your window come from a different, luckier branch.
@clar`,
    {
      home: 1,
      look: ["f", ""],
      game: "Look for it on the ground near a carcass. It takes off when you come close.",
    },
  ),
  W(
    "broda",
    "Brodavis",
    "brod-AY-vis",
    [["Adult", "broda", 0.8]],
    [
      ["Means", "Brodkorb’s bird, after a bird expert"],
      ["Lived", "About 68 to 66 million years ago"],
      ["Size", "Around the size of a loon. Only foot bones are known"],
      ["Food", "Fish"],
    ],
    `
A diving bird **with teeth**. Its family is famous from the old inland sea, where some grew as long as a person is tall and had wings so small that they were useless. This one lived in rivers.
# Rowing with its feet
The legs sit far back, like the propeller on a boat. That’s wonderful in water and terrible on land. It probably came ashore only to nest, and shuffled about on its belly.
@hcbio wbrod`,
    {
      home: 1,
      swim: 1,
      look: [""],
      game: "It floats on the river and dives when you wade in. It comes up again somewhere else.",
    },
  ),
  W(
    "alamo",
    "Alamosaurus",
    "AL-a-mo-SORE-us",
    [["Adult", "alamo", 24]],
    [
      ["Means", "Lizard from Ojo Alamo, a trading post"],
      ["Lived", "In New Mexico until about 66 million years ago"],
      ["Size", "21 m or more, maybe 30 tonnes and up"],
      ["Food", "Leaves, lots of them"],
    ],
    `
The biggest land animal that ever walked in North America, and it **shared its world with T. rex**. Not in Montana: it lived in the warmer south.
# The giants that came back
Long-necks vanished from North America for about 30 million years. Then these turned up, probably from the south. Nobody knows quite how, or why they never went further north.
# Right up to the end
For years its rocks were thought to be 70 million years old. In 2025 a team measured crystals and magnetism in them again and got **66.4 to 66 million**. So these giants were alive when the asteroid came, and closer to it than any animal in Montana.
@flyn`,
    { pl: "nm", d: [24, 32000], look: ["k", ""] },
  ),
  W(
    "dineo",
    "Dineobellator",
    "dih-NAY-oh-BELL-a-tor",
    [["Adult", "dineo", 2]],
    [
      ["Means", "Navajo warrior"],
      ["Lived", "In New Mexico, about 66 million years ago"],
      ["Size", "About 2 m, around 20 kg"],
      ["Food", "Meat"],
    ],
    `
A raptor from T. rex’s southern border. The first word is the Navajo people’s own name for themselves, Diné, because it was found on that land.
# A hard life
One rib had been broken and had healed. A hand claw has a deep groove in it that looks like the mark of **another claw**, maybe from one of its own kind. The arms were strong for a raptor, and the tail could swing at its base, which helps when you turn fast.
@wdin flyn`,
    { pl: "nm", d: [2, 20], look: ["a"] },
  ),
  W(
    "augus",
    "Augustynolophus",
    "aw-GUS-tin-OL-o-fus",
    [["Adult", "augus", 8]],
    [
      ["Means", "Augustyn’s crest, after a family that helped the museum"],
      ["Lived", "Around 68 to 66 million years ago"],
      ["Size", "About 8 m, 3 tonnes"],
      ["Food", "Leaves and twigs"],
    ],
    `
California’s **official state dinosaur** since 2017, and one of very few dinosaurs ever found there. It had a small bony crest, most likely a spike that pointed backwards.
# A duckbill at the bottom of the sea
Both known skeletons come from sea-floor rock, found in 1939 and 1943. A dead dinosaur swells up with gas and floats. These two probably drifted away from the coast, burst, and sank among the sharks and sea lizards.
@waug`,
    { pl: "ca", d: [8, 3000], look: ["h"] },
  ),
  W(
    "carno",
    "Carnotaurus",
    "CAR-no-TORE-us",
    [["Adult", "carno", 7.8]],
    [
      ["Means", "Meat-eating bull"],
      ["Lived", "About 69 to 66 million years ago"],
      ["Size", "7.5 to 8 m, 1.3 to 2 tonnes"],
      ["Food", "Meat"],
    ],
    `
Horns, a bulldog face, and arms that make T. rex look well equipped. While T. rex ruled the north, this family ruled the **south**.
# The smallest arms in the business
The lower arm is only about a quarter as long as the upper arm, and the four stubby fingers could hardly move. Nobody knows of any use for them.
@wcar
# Built for the sprint
The muscle that pulls the leg back sits in the tail, and here it was enormous, well over 100 kg on each side. That suggests a very fast start. The price was a stiff back end, so it was probably bad at **corners**.
@wcar
# We know its skin
The one skeleton was found with prints of skin along its right side. No feathers. Small scales, with bigger knobs scattered between them without any pattern. The knobs on this model are real, the colour is ours.
@wcar wcolo`,
    { pl: "pa", d: [7.8, 1600], look: ["a", "t", "b"] },
  ),
  W(
    "joaq",
    "Joaquinraptor",
    "hwa-KEEN-rap-tor",
    [["Adult", "joaq", 7]],
    [
      ["Means", "Joaquín’s thief, after the valley and a scientist’s son"],
      ["Lived", "About 67 million years ago, maybe a bit more"],
      ["Size", "About 7 m, around 1 tonne"],
      ["Food", "Meat, crocodiles included"],
    ],
    `
Named in September 2025, from the south of Argentina. It’s a **megaraptorid**: a long, light head with small teeth, and huge arms with hooks for claws. In almost every way the opposite of Carnotaurus, which hunted in the same part of the world.
# Caught with its mouth full
Between its jaws lay the **upper arm bone of a crocodile relative**. Maybe its last meal, maybe chance. The rings in its shin say it was at least 19 years old.
@joaq`,
    { pl: "pa", d: [7, 1000], look: ["h"] },
  ),
  W(
    "titmy",
    "Titanomachya",
    "tie-TAN-oh-MAK-ee-a",
    [["Adult", "titmy", 11]],
    [
      ["Means", "Battle of the Titans, the myth where the giants lose"],
      ["Lived", "Around 67 to 66 million years ago"],
      ["Size", "About 7 tonnes. The length is our estimate"],
      ["Food", "Leaves"],
    ],
    `
Named in 2024. By the standards of its family it was **small**: about as heavy as T. rex. Other titanosaurs from Patagonia, more than 30 million years older, weighed almost ten times as much.
# Why the name?
In the Greek myth, the Titans fight the gods and are wiped out. This was one of the last of them. We know it from its legs, some ribs and a tail bone. Neck and head on this model come from relatives.
@wtit wcolo`,
    { pl: "pa", d: [11, 7000], look: ["l"] },
  ),
  W(
    "majun",
    "Majungasaurus",
    "ma-JUNG-a-SORE-us",
    [["Adult", "majun", 6.5]],
    [
      ["Means", "Mahajanga lizard, after a region"],
      ["Lived", "70 to 66 million years ago"],
      ["Size", "6 to 7 m, about 1 tonne"],
      ["Food", "Long-necks, and sometimes its own kind"],
    ],
    `
The king of Madagascar. Short legs, a long body, a broad rough face, and one stubby horn in the middle of its forehead.
# The cannibal
Several of its bones carry grooves with the same spacing and notches as **its own teeth**. No other hunter on the island fits. So it ate its own kind, though we can’t tell if it killed them or found them dead. Komodo dragons and bears do the same.
@wmaj
# The wrong head
In 1979 a piece of skull with the horn on it was named as a **dome-headed plant-eater**. It took until 1996, and a whole skull, to see the mistake.
@wmaj`,
    { pl: "mg", d: [6.5, 1100], look: ["n", "h"] },
  ),
  W(
    "masia",
    "Masiakasaurus",
    "ma-SHEE-a-ka-SORE-us",
    [["Adult", "masia", 2]],
    [
      ["Means", "Vicious lizard, in Malagasy"],
      ["Lived", "70 to 66 million years ago"],
      ["Size", "About 2 m, 20 kg"],
      ["Food", "Small animals, maybe fish"],
    ],
    `
Look at the front teeth. They stick **straight out** of its mouth, like the prongs of a fork. No other meat-eating dinosaur has quite that smile.
# Good for what?
Spearing small, slippery things, probably. Fish, lizards, big insects. The back teeth are ordinary blades.
# Its full name is a rock star’s
It’s Masiakasaurus **knopfleri**, after Mark Knopfler, the guitarist of Dire Straits. The diggers said that whenever they played his music, they found more bones.
@wmas wmaev`,
    { pl: "mg", d: [2, 20], look: ["n", ""] },
  ),
  W(
    "rapet",
    "Rapetosaurus",
    "ra-PAY-to-SORE-us",
    [["Adult", "rapet", 15]],
    [
      ["Means", "Rapeto’s lizard, after a giant in local stories"],
      ["Lived", "70 to 66 million years ago"],
      ["Size", "About 15 m, around 10 tonnes"],
      ["Food", "Leaves"],
    ],
    `
Titanosaurs are found all over the world, nearly always **without a head**. This one, named in 2001, finally had both a skull and a body, and it became the pattern for the rest. The model of Alamosaurus wears its face.
# A baby that starved
One of them was only **39 to 77 days old** when it died, and already as tall as your knee. Its bones were built like small adult bones, so it was up and walking from the start, probably without much help from its parents. Marks in the bone show that growth had almost stopped. The rivers were probably dry.
@wrap wmaev`,
    { pl: "mg", d: [15, 10000], look: ["z"] },
  ),
  W(
    "rahon",
    "Rahonavis",
    "ra-HOO-na-vis",
    [["Adult", "rahon", 0.7]],
    [
      ["Means", "Bird that threatens from the clouds"],
      ["Lived", "70 to 66 million years ago"],
      ["Size", "About 70 cm, 1 kg"],
      ["Food", "Small animals"],
    ],
    `
A bird with a raptor’s foot, or a raptor with a bird’s wing? Its bones were found among those of a giant long-neck, and people have argued about it since 1998.
# Wings
The arms are long, and one bone has a row of **bumps where big feathers were fixed**. It may well have flown, clumsily, with a lot of flapping.
# And claws
The second toe carries the raised, curved claw of a raptor. Animals like this are why nobody can draw a clean line between dinosaurs and birds.
@wrah wmaev`,
    { pl: "mg", d: [0.7, 1], look: ["a", "f"] },
  ),
  W(
    "minqa",
    "Minqaria",
    "min-KAR-ee-a",
    [["Adult", "minqa", 3.5]],
    [
      ["Means", "Beak, in Arabic"],
      ["Lived", "About 67 to 66 million years ago"],
      ["Size", "About 3.5 m, 250 kg, like a pony"],
      ["Food", "Plants"],
    ],
    `
A duckbill the size of a **pony**, and fully grown: the bones around its brain had fused together. It was named in 2024.
# How did it get there?
Duckbills come from the north. Africa was an island then, with deep water on every side. So their ancestors must have **crossed the sea**, swimming, drifting or on floating trees. It hardly ever works. Give it a few million years, and once is enough.
@minq bath
# One became three
There were at least three kinds of little duckbill in Morocco. That’s what happens when a few animals reach a new place with room to spare. Its crest is missing, so ours is copied from its closest relatives.
@minq`,
    { pl: "mo", d: [3.5, 250], look: ["", "h"] },
  ),
  W(
    "chena",
    "Chenanisaurus",
    "sheh-NAH-nee-SORE-us",
    [["Adult", "chena", 7.5]],
    [
      ["Means", "Lizard from Sidi Chennane, a phosphate mine"],
      ["Lived", "About 67 to 66 million years ago"],
      ["Size", "Maybe 7 to 8 m. A guess from a piece of jaw"],
      ["Food", "Meat"],
    ],
    `
**One piece of lower jaw**, a few teeth and little else. That’s the top hunter of the last African dinosaurs.
# What a jaw can tell you
It’s short, very deep and packed with worn teeth. That makes it an abelisaur, the short-faced family of Carnotaurus and Majungasaurus. The worn teeth suggest it bit hard things, so bone. The horns, skin and body on this model are borrowed from its relatives.
@wche`,
    { pl: "mo", d: [7.5, 1700], look: ["n"] },
  ),
  W(
    "rajas",
    "Rajasaurus",
    "RAH-ja-SORE-us",
    [["Adult", "rajas", 6.6]],
    [
      ["Means", "King lizard of the Narmada river"],
      ["Lived", "About 69 to 66 million years ago"],
      ["Size", "About 6.6 m, over a tonne"],
      ["Food", "Meat"],
    ],
    `
India’s best-known meat-eater. Its closest relatives lived in Madagascar and Argentina, because all of these places had once been **one continent**.
# Kings and eggs
In the early 1980s quarry workers near the village of Rahioli showed some geologists a few odd, round stones. They were dinosaur eggs. Around them lay one of the biggest dinosaur nesting grounds known, and the bones of this animal. It carried one low, rounded horn on its forehead.
@wraj wlam`,
    { pl: "ind", d: [6.6, 1300], look: ["h"] },
  ),
  W(
    "isisa",
    "Isisaurus",
    "IS-ee-SORE-us",
    [["Adult", "isisa", 18]],
    [
      ["Means", "Lizard of the ISI, a research institute in Kolkata"],
      ["Lived", "About 69 to 66 million years ago"],
      ["Size", "About 18 m, around 15 tonnes"],
      ["Food", "Leaves, and a little grass"],
    ],
    `
Tall in front, low at the back, with a short neck that went almost straight up. A long-neck with the outline of a **giraffe crossed with a hyena**.
# The first grass
Fossil droppings from the same rocks, most likely from long-necks, held tiny glass-like grains made by **grasses**. Before 2005 nobody had proof that dinosaurs ever ate grass. In Montana it was still rare or missing.
@wisi
# Living next to a volcano
All this time lava was pouring out of the ground in western India, again and again, over an area bigger than France. Nests from those years have been found **between the flows**. They kept coming back.
@wlam`,
    { pl: "ind", d: [18, 15000], look: ["z", ""] },
  ),
  W(
    "magya",
    "Magyarosaurus",
    "MOD-yar-oh-SORE-us",
    [["Adult", "magya", 5]],
    [
      ["Means", "Hungarian lizard. The place was in Hungary then"],
      ["Lived", "About 72 to 69 million years ago, perhaps later"],
      ["Size", "Up to 6 m, less than a tonne"],
      ["Food", "Leaves"],
    ],
    `
A long-neck you could look in the eye. Its cousins weighed as much as six elephants. This one was no heavier than a **cow**.
# The baron and the island
Franz Nopcsa, a baron who owned the land, saw around 1914 that all the dinosaurs here were too small. He said it had been an **island**, and that animals with little to eat shrink over the generations. A century later people sliced the bones and found that these tiny ones were adults. He was right.
@hats
# But not completely
In 2025 a team sorted all the bones again and found a **second long-neck**, 12 metres long and up to 8 tonnes heavy, from the same area. So the island didn’t shrink everybody.
**A warning about the date.** Its rocks are from the first half of the last chapter. It may have been gone before the first T. rex.
@dddz nais`,
    { pl: "ro", d: [5, 700], look: ["", "b"] },
  ),
  W(
    "zalmo",
    "Zalmoxes",
    "zal-MOCK-sees",
    [["Adult", "zalmo", 3.5]],
    [
      ["Means", "Zalmoxis, a god who hid underground for three years"],
      ["Lived", "About 71 to 66 million years ago"],
      ["Size", "2 to 4.5 m, up to a few hundred kg"],
      ["Food", "Tough plants"],
    ],
    `
A barrel on two legs with a head like a giant tortoise. Its family, the rhabdodonts, lived **only in Europe** and nowhere else.
# Left over
Their closest relatives had split off tens of millions of years earlier. Elsewhere, duckbills and horned dinosaurs took over. On the European islands these old-fashioned plant-eaters carried on almost to the end.
@hats wzal`,
    { pl: "ro", d: [3.5, 250], look: ["c"] },
  ),
  W(
    "aster",
    "Asteriornis",
    "as-TER-ee-OR-nis",
    [["Adult", "aster", 0.35]],
    [
      ["Means", "Asteria’s bird. She fell from the sky and became a quail"],
      ["Lived", "66.8 to 66.7 million years ago"],
      ["Size", "Just under 400 g"],
      ["Food", "Probably almost anything small"],
    ],
    `
Meet the **Wonderchicken**. It lived less than a million years before the asteroid, and it’s very close to the shared grandparent of every chicken and every duck alive.
# Hidden in a lump of rock
A collector found the block in a Belgian quarry in 2000. A few broken leg bones stuck out, and it sat around for years. In 2018 somebody put it in a scanner, and there was a **perfect skull** inside: chicken-like at the front, duck-like at the back.
@aste
# Why it matters
Birds like this got through the disaster, and Avisaurus and its kind didn’t. Being small, living on the ground and eating whatever there is may have been the ticket.
@aste`,
    { pl: "be", d: [0.35, 0.39], look: ["h", ""] },
  ),
  W(
    "charo",
    "Charonosaurus",
    "ka-RON-oh-SORE-us",
    [["Adult", "charo", 10]],
    [
      ["Means", "Charon’s lizard. He rows the dead over the river"],
      ["Lived", "Around 68 to 66 million years ago"],
      ["Size", "About 10 m, 5 tonnes"],
      ["Food", "Leaves and twigs"],
    ],
    `
A close relative of the famous Parasaurolophus, and one of the last of that branch. It was found on the bank of the Amur, so it got the ferryman of the dead for a name.
# A trumpet on its head
The top of its skull has the same strange shape as Parasaurolophus’s, so it probably had the same long, **hollow crest**. The air went up it and down again before it reached the lungs. Blow through that much pipe and you get a deep, far-carrying note. The crest itself has never been found.
@char`,
    { pl: "am", d: [10, 5000], look: ["h"] },
  ),
  W(
    "oloro",
    "Olorotitan",
    "o-LOR-oh-TIE-tan",
    [["Adult", "oloro", 8]],
    [
      ["Means", "Giant swan"],
      ["Lived", "Around 68 to 66 million years ago"],
      ["Size", "About 8 m, 3 tonnes"],
      ["Food", "Leaves and twigs"],
    ],
    `
One of the most complete dinosaurs ever found in Russia, with a crest like an **axe blade** and a neck that earned it the name giant swan. Eighteen neck bones, more than any other duckbill.
# When exactly?
The pollen in its rocks looks like pollen from Hell Creek, so many put it in T. rex’s time. Others think the same plants grew in Asia **millions of years earlier**. Until somebody finds an ash layer to date, take it as likely but not proven.
@olor`,
    { pl: "am", d: [8, 3000], look: [""] },
  ),
  W(
    "qianz",
    "Qianzhousaurus",
    "CHEN-joe-SORE-us",
    [["Adult", "qianz", 6.3]],
    [
      ["Means", "Lizard from Qianzhou, the old name of Ganzhou"],
      ["Lived", "About 67 million years ago"],
      ["Size", "At least 6 m, around 750 kg"],
      ["Food", "Smaller, quicker prey than T. rex took"],
    ],
    `
Nicknamed **Pinocchio rex**. A tyrannosaur with a long, narrow snout, thin teeth, and a row of little horns along its nose.
# Two ways to be a tyrannosaur
T. rex broke bones. This branch of the family couldn’t have. The snout is too slim for it, so it must have hunted lighter animals with quick bites. The same rocks hold a second, short-snouted tyrannosaur, so both kinds could live side by side.
@wqia wnan`,
    { pl: "ga", d: [6.3, 750], look: ["n"] },
  ),
  W(
    "coryt",
    "Corythoraptor",
    "ko-RITH-oh-RAP-tor",
    [["Adult", "coryt", 2]],
    [
      ["Means", "Helmet thief"],
      ["Lived", "About 67 to 66 million years ago"],
      ["Size", "About 2 m, a guess at 30 kg"],
      ["Food", "Probably plants, eggs and small animals"],
    ],
    `
It looks like a **cassowary**, that big, bad-tempered bird from New Guinea and Australia. We did that on purpose, and here’s why.
# The helmet
The crest is thin bone full of tiny chambers. Inside, it’s built much like a cassowary’s. Cassowaries use theirs to show off and maybe to sense or make very low sounds. The people who named this animal in 2017 think it did much the same. The blue neck is our nod to the living bird.
# Oviraptorid city
Its family had parrot beaks and **sat on their nests** like birds do. At least seven kinds are known from this one area. Either they all ate different things, or some of them are the same animal at different ages.
@wcor wnan`,
    { pl: "ga", d: [2, 30], look: ["h", ""] },
  ),
  W(
    "tarbo",
    "Tarbosaurus",
    "TAR-bo-SORE-us",
    [["Adult", "tarbo", 10]],
    [
      ["Means", "Alarming lizard"],
      ["Lived", "About 70 to 66 million years ago. Not sure how late"],
      ["Size", "About 10 m, 4 to 5 tonnes"],
      ["Food", "Duckbills, long-necks and anything else"],
    ],
    `
T. rex’s closest big relative, and the king of **Asia**. A narrower head, even smaller arms, and a whole valley of skeletons, young ones included. That’s why it stands in for the teenage T. rex so often.
# Did they live at the same time?
Maybe. Its rocks in the Gobi have no ash layers. In 2023 a team dated **Tarbosaurus’s own teeth** and got 66.7 million years, but with an error of 2.5 million either way.
@tana
# The million-dollar skeleton
In 2012 one was sold at an auction in New York for about a million dollars. It had been dug up and smuggled out of Mongolia, where every fossil belongs to the country. A court seized it, and it went **home**.
@wtar`,
    { pl: "go", d: [10, 4500], look: ["a", "h", ""] },
  ),
  W(
    "theri",
    "Therizinosaurus",
    "THER-ih-ZIN-oh-SORE-us",
    [["Adult", "theri", 10]],
    [
      ["Means", "Scythe lizard"],
      ["Lived", "About 70 to 66 million years ago. Not sure how late"],
      ["Size", "About 10 m, maybe 5 tonnes"],
      ["Food", "Plants"],
    ],
    `
The longest claws of any animal we know. **Over half a metre** each, on an enormous, pot-bellied plant-eater related to raptors and birds.
# First it was a turtle
When the claws were found in 1948, people thought they came from a giant turtle that used them to mow seaweed. It took decades to work out what kind of animal was attached. Most of the body is still missing, so ours is built from its relatives.
# What were they for?
Pulling down branches is the classic answer. But in 2023 a computer test found them too weak for digging, pulling or fighting hard. They may have been mostly for **show**.
@wthe tana`,
    { pl: "go", d: [10, 5000], look: ["j", "j"] },
  ),
  W(
    "deino",
    "Deinocheirus",
    "DIE-no-KIE-rus",
    [["Adult", "deino", 11]],
    [
      ["Means", "Horrible hand"],
      ["Lived", "About 70 to 66 million years ago. Not sure how late"],
      ["Size", "About 11 m, 6.4 tonnes"],
      ["Food", "Water plants and fish"],
    ],
    `
For almost fifty years this was the best mystery in the field: **two arms**, each 2.4 metres long, and nothing else. What on Earth had arms like that?
# The answer was silly
In 2014 the rest was published. A giant, slow, hump-backed relative of the ostrich dinosaurs, with a long duck-like snout and a feathery tail. Part of the skeleton had been stolen and sold to collectors, and had to be **tracked down in Europe**.
# What’s in the stomach?
Over 1,400 small stones to grind up plants, and fish bones and scales. It probably waded through swamps and shovelled in whatever was there.
@wdei tana`,
    { pl: "go", d: [11, 6400], look: ["b", "n"] },
  ),
  W(
    "vega",
    "Vegavis",
    "VEG-a-vis",
    [["Adult", "vega", 0.6]],
    [
      ["Means", "Bird from Vega Island"],
      ["Lived", "69.2 to 68.4 million years ago"],
      ["Size", "About as big as a mallard"],
      ["Food", "Fish"],
    ],
    `
A **modern bird** in the age of dinosaurs. It was a relative of ducks and geese that lived like a loon, chasing fish under water off a green and ice-free Antarctica.
# The skull that settled it
People doubted for twenty years that it was a modern bird at all. In 2025 a nearly complete **skull** was published: no teeth, a spear for a beak, and strong muscles to snap it shut under water.
@vega2
# It could honk
An earlier skeleton contained the oldest known **voice box** of a bird. Its shape fits a honk or a quack. No voice box like it has ever turned up in any other dinosaur, which hints that most of them couldn’t sing.
@wveg`,
    { pl: "an", swim: 1, d: [0.6, 1.3], look: ["n", "k"] },
  ),
];
