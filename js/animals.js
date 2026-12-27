// The animal pages. m: 3D models as [label, file, length in metres]. home: true = lived at Hell Creek with T. rex.
// f: quick facts. t: text, same format as library.js. game: how it behaves in the game and why.
import { MORE } from "./animals2.js";
const BASE = [
  {
    id: "rex",
    v0: 4,
    n: "Tyrannosaurus rex",
    say: "tie-RAN-oh-SORE-us",
    home: 1,
    m: [
      ["Hatchling", "hatch", 0.75],
      ["Age 3", "hatch", 2.2],
      ["Teenager", "teen", 5],
      ["Young adult", "sub", 9],
      ["Full grown", "king", 12.2],
    ],
    f: [
      ["Means", "Tyrant lizard king"],
      ["Lived", "68 to 66 million years ago"],
      ["Size", "12 to 13 m, 8 to 9 tonnes"],
      ["Food", "Meat and bone"],
    ],
    t: `
The last and heaviest of a family that started out small. Early tyrannosaurs, 100 million years older, were about as big as a person. They got huge only after other giant hunters had died out.
# How to recognise it
A deep, boxy skull with a wide back and a narrow snout. Two tiny fingers. A thick neck, because that head weighed as much as a cow. The tail isn’t for show either: it balances the head, and it holds the muscle that pulls the leg back with every step.
# Press the age buttons
Look at how the shape changes. A hatchling has big eyes, a low head and long legs for its size. The head gets **deeper and wider** as a teenager, and the body fills out last. Teenagers are the shaky part: no complete skeleton has been described, so this one borrows from a close relative in Mongolia, Tarbosaurus.
@tsui long wood
There’s a whole chapter on how it grew, bit, smelled and walked. You’ll find it in the list of chapters.`,
    game: "You.",
  },
  {
    id: "nano",
    n: "Nanotyrannus",
    say: "NAN-oh-tie-RAN-us",
    home: 1,
    m: [["Full grown", "nano", 5.6]],
    f: [
      ["Means", "Dwarf tyrant"],
      ["Lived", "About 67 million years ago"],
      ["Size", "5 to 6 m, around 700 kg to 1.2 tonnes"],
      ["Food", "Smaller, quicker animals"],
    ],
    t: `
The most argued-over dinosaur of the last forty years. Small tyrannosaur skulls kept turning up in T. rex country. Were they **young T. rex**, or adults of something smaller?
# How it was settled, more or less
In 2025 two scientists published a skeleton that had died tangled up with a Triceratops. Its bones had finished growing at around 20 years old, at about **a tenth of the weight** of a grown T. rex. That same year another team sliced a throat bone from the very first Nanotyrannus skull. It was an adult too, they said, though a third team doubts the method.
The best clue is the simplest. Its **arms were bigger** than those of a full-grown T. rex. Animals don’t grow smaller arm bones as they get older.
@zann grif wdrf
# Built for something else
Much longer legs, a light body, and thin, blade-like teeth that slice instead of crushing. If T. rex was a lion, this was the cheetah living next door. It means a teenage T. rex had serious competition.
@pers`,
    game: "The slim grey hunters. They’re quicker than you and hunt in ones and twos, but back off once you’re much bigger.",
  },
  {
    id: "trike",
    n: "Triceratops",
    say: "try-SERRA-tops",
    home: 1,
    m: [
      ["Adult", "trike", 8.2],
      ["Young", "trikej", 2.9],
    ],
    f: [
      ["Means", "Three-horned face"],
      ["Lived", "68 to 66 million years ago"],
      ["Size", "8 to 9 m, 6 to 10 tonnes"],
      ["Food", "Tough, low plants"],
    ],
    t: `
The most common big dinosaur here: 40% of the large ones found in one survey. If you walked across Hell Creek for a day, this is what you’d meet.
# A pair of garden shears on legs
The beak clips, and the cheeks work like a mill. Each side of each jaw held up to 40 stacks of teeth, **as many as 800** in all. Only the top ones were used, and new ones pushed up from below. It never ran out.
@trik horn
# What were the horns for?
Mostly for **each other**. Scientists checked the frills of Triceratops and of a cousin with different horns. Triceratops had about ten times more injuries in one particular spot, just where a rival’s horn would land if they locked heads like deer.
They worked on hunters too. One animal has T. rex bite marks on its horn that had healed over. It won, or at least it left.
@fark flmn
# That giant nose
A third of the skull is nose. In 2026 scans suggested that it held a thin scroll of tissue that cools the blood and catches water from every breath. With a head that size in that heat, it would need one.
@tada
# Was it a herd animal?
We don’t know. Five were found together in Wyoming, stuck in the same mud. Nearly all the others were alone.
@kask`,
    game: "It charges if you get close. After a charge it needs to catch its breath, and that’s your chance. Bites on the frill do almost nothing.",
  },
  {
    id: "edmo",
    n: "Edmontosaurus",
    say: "ed-MON-toe-SORE-us",
    home: 1,
    m: [
      ["Adult", "edmo", 11],
      ["Young", "edmo", 4.2],
    ],
    f: [
      ["Means", "Lizard from Edmonton"],
      ["Lived", "73 to 66 million years ago"],
      ["Size", "Up to about 12 m"],
      ["Food", "Leaves, twigs, conifer needles"],
    ],
    t: `
No horns, no armour, no club. Its defence was **being big and being many**. As long as a T. rex, it walked on all fours and probably rose onto two legs to run.
# We know its outline
Two “mummies” from Wyoming, described in 2025, show the whole surface. A soft **crest** ran along the neck and back. Behind the hips came a single row of **spikes**, one for each bone of the tail. And its toes ended in **hooves**, the oldest known on any land animal, the team says.
They aren’t real mummies. The body dried out in the sun, a flood buried it, and a film of clay less than a millimetre thick settled on the skin before it rotted. The skin is gone. What’s left is a perfect mould.
@sere
# The best evidence for a hunt
A duckbill tail has a **T. rex tooth stuck between two bones**, with new bone grown around it. It got bitten and lived. Another skull, described in 2026, has a tyrannosaur tooth in its face, and that one never healed.
@depa wyen
# Living in crowds
One bone bed holds more than 13,000 Edmontosaurus bones. That hints at big groups, though a flood can also sweep separate animals together.
@snyd`,
    game: "Herds run from you. The one that lags behind is your best chance, and the tail can knock you over.",
  },
  {
    id: "anky",
    n: "Ankylosaurus",
    say: "an-KILE-oh-SORE-us",
    home: 1,
    m: [["Adult", "anky", 7]],
    f: [
      ["Means", "Stiffened lizard"],
      ["Lived", "68 to 66 million years ago"],
      ["Size", "6.5 to 8 m, 5 to 8 tonnes"],
      ["Food", "Low plants"],
    ],
    t: `
Everybody knows it, and hardly anybody has found one. It’s about **1% of the big dinosaurs** here, and only a handful of skeletons exist.
# Armour from skin
The plates didn’t grow from the skeleton. They formed **inside the skin**, the way a crocodile’s do, so after death they fall off and scatter. That’s why the exact pattern on this model is partly taken from relatives.
@arbm
# The club
The last tail bones lock into a stiff handle, and at the end sits a knob of bone about 60 cm long. For a century everyone assumed it was for breaking T. rex shins. Then came **Zuul**, an older cousin, with broken and healed spikes along its sides exactly where another club would hit. They may have been fighting each other over territory or mates.
@arbm arbz
# A weird nose
The nostrils sit far back and point sideways, and nobody has a good explanation.
@arbm`,
    game: "Slow and nearly bite-proof. If you walk up behind it, you’ll meet the club.",
  },
  {
    id: "pachy",
    n: "Pachycephalosaurus",
    say: "PACK-ee-SEF-a-lo-SORE-us",
    home: 1,
    m: [
      ["Adult", "pachy", 4.5],
      ["Teenager", "pachyj", 2.6],
    ],
    f: [
      ["Means", "Thick-headed lizard"],
      ["Lived", "About 68 to 66 million years ago"],
      ["Size", "About 4.5 m, a few hundred kg"],
      ["Food", "Mostly plants"],
    ],
    t: `
A bone dome up to 25 cm thick, with a small brain sitting safely underneath. Your own skull is about 7 mm.
# Did they really bang heads?
Scientists looked at more than a hundred domes from different species. **About one in five was damaged**, mostly right at the top, and the damage looks like infected wounds. Skulls with a flat top had none. That’s what you’d expect if grown animals rammed each other and young ones didn’t.
Others think they hit each other in the ribs, or that the dome was mainly for showing off. It can be both. Think of rams.
@pete
# The spiky teenagers
Two other dome-heads from the same rocks have long spikes and hardly any dome. One is called **Dracorex hogwartsia**, yes, after that school. In 2009 two scientists argued that both are just young Pachycephalosaurus: the spikes shrink to knobs while the dome swells up. Press the teenager button to see it. Not everybody agrees.
@horn9
# Where domes came from
In 2025 a much older relative from Mongolia was described, Zavacephale. It was only about a metre long, still growing, and **already had a full dome**. So the head came first and the big body later.
@zava`,
    game: "It would rather run, but a cornered one lowers its head and rams.",
  },
  {
    id: "raptor",
    n: "Acheroraptor",
    say: "ACK-er-oh-RAP-tor",
    home: 1,
    m: [["Adult", "raptor", 2.8]],
    f: [
      ["Means", "Underworld thief"],
      ["Lived", "About 66 million years ago"],
      ["Size", "Up to 3 m with the tail, around 40 kg"],
      ["Food", "Small animals"],
    ],
    t: `
This is what a **raptor** looks like. Compare it with the T. rex hatchling: three long fingers, one curved claw held up off the ground, a stiff tail and real feathers.
# Known from a mouth
Be careful with it, because all we have for certain is an upper jaw, a lower jaw and loose teeth. The rest of this model comes from its better-known cousins such as **Velociraptor**. One cousin has bumps along its arm bone where big feathers were fixed, exactly like a bird’s wing. It couldn’t fly. It might have used them for balance, display or keeping eggs warm.
@evan romm turn
# The killing claw
It probably wasn’t for slicing bellies open. Modern hawks use a big claw to **pin** struggling prey while the beak does the work, and that idea fits raptors well.
# The giant raptor that maybe wasn’t
Hell Creek also gave us Dakotaraptor, twice as long. Some of its bones have since turned out to be **turtle shell**, and the rest may come from more than one animal.
@ache`,
    game: "Small and quick. A real danger while you’re a hatchling, a snack later.",
  },
  {
    id: "anzu",
    n: "Anzu",
    say: "AN-zoo",
    home: 1,
    m: [["Adult", "anzu", 3.4]],
    f: [
      ["Means", "Named after a feathered demon from Mesopotamia"],
      ["Lived", "About 66 million years ago"],
      ["Size", "About 3.4 m, around 225 kg"],
      ["Food", "Probably plants, eggs and small animals"],
    ],
    t: `
Its nickname is **“the chicken from hell”**, and the scientists who named it like that nickname. Take an ostrich, give it a cassowary’s crest, long arms with hand-sized claws, and a feathered tail.
# A bird that isn’t one
It belongs to a side branch close to birds. It had a beak without teeth, hollow bones and almost certainly feathers, though they weren’t preserved in this one. Relatives from China were found with feathers, and others **sitting on their nests** with the arms spread over the eggs, like a hen.
@anzu anz2
# Odd diet
A beak like that is good at many things and perfect at none. It may have eaten plants, eggs, lizards, whatever turned up.
# New cousin
In 2026 a second animal of this kind was named from Hell Creek, Infernogallus. The family was more varied than we thought.`,
    game: "Fast and nervous. It lives in ones and twos near water.",
  },
  {
    id: "orni",
    n: "Ornithomimids",
    say: "or-NITH-oh-MY-mids",
    home: 1,
    m: [["Adult", "orni", 3.8]],
    f: [
      ["Means", "Bird mimics"],
      ["Lived", "Here about 67 million years ago"],
      ["Size", "3 to 5 m"],
      ["Food", "Plants, perhaps small animals"],
    ],
    t: `
Evolution came up with the ostrich twice. This is the first try: long legs, long neck, small head, big eyes, no teeth. The difference is the **long tail and the arms**.
# Why we don’t give it a proper name
The Hell Creek fossils are mostly loose foot bones and other scraps, and nobody agrees which species they belong to. Foot bones from South Dakota suggest a small kind and a much bigger one. “Ornithomimid” is the family, and that much is certain.
@cham pale
# Wings on a runner
Relatives in Canada were found with feathers. The babies were fluffy, and only the **adults had long feathers on the arms**. An animal that can’t fly and grows wings when it’s old enough to breed is probably showing off, or covering eggs.
@zele`,
    game: "The fastest thing on the plain. You won’t win a straight race, so use an ambush.",
  },
  {
    id: "thes",
    n: "Thescelosaurus",
    say: "THES-kel-oh-SORE-us",
    home: 1,
    m: [["Adult", "thes", 3.6]],
    f: [
      ["Means", "Marvellous neglected lizard"],
      ["Lived", "About 68 to 66 million years ago"],
      ["Size", "Up to 4 m, about 340 kg"],
      ["Food", "Low plants"],
    ],
    t: `
The skeleton lay in a museum crate for over twenty years before anyone opened it. Hence the name: marvellous, and **neglected**.
# Did it live underground?
A brain scan from 2023 found something strange. A sharp nose, good balance, and **poor hearing**: high sounds were lost on it. Animals alive today with that mix, like moles, live partly underground. A close relative really was found in a burrow. Nobody has found a burrow of this one yet, and at 340 kg it would be a big hole.
@butt ndgs
# The heart that wasn’t
In 2000 a skeleton nicknamed Willo made headlines around the world: a **fossil heart**! In 2011 scientists looked closer. It was a lump of cemented sand. That’s how science should work.
@clel`,
    game: "Good food for a teenager. Its hearing is bad, so come in quietly from behind, but its nose is not.",
  },
  {
    id: "lepto",
    n: "Leptoceratops",
    say: "LEP-toe-SERRA-tops",
    home: 1,
    m: [["Adult", "lepto", 2]],
    f: [
      ["Means", "Small horned face"],
      ["Lived", "68 to 66 million years ago"],
      ["Size", "2 to 3 m, around 100 kg"],
      ["Food", "Tough, low plants"],
    ],
    t: `
A cousin of Triceratops that never joined in with getting huge. About as heavy as a wild boar, with a deep beak and hardly any frill. The name promises horns, and it hasn’t got any.
# It chewed in circles
Put its teeth under a microscope and the scratches curve. The jaw didn’t just snap shut like scissors, it moved in a **loop**, the way some rodents chew. Nobody had caught a horned dinosaur doing that before.
@varr
# A house underground?
Three spots in Montana hold several of them together, young and grown. The people who dug them up think these were **burrows**. That would make it a family animal that dug its own home. The full study isn’t out yet, so keep the question mark.
@lepb`,
    game: "New. Small groups feed in the woods. No horns and no club, so all they can do is run.",
  },
  {
    id: "croc",
    n: "Crocodiles",
    say: "",
    home: 1,
    m: [["Adult", "croc", 3]],
    f: [
      ["Here", "At least two common kinds"],
      ["Size", "Mostly 2 to 4 m"],
      ["Food", "Fish, turtles, and anybody thirsty"],
      ["Afterwards", "They’re still here"],
    ],
    t: `
You’d recognise it at once, and that’s the interesting part. Everything around it changed, and low, armoured, patient and toothy simply **kept working**.
# Two neighbours
**Brachychampsa**, first found in these very rocks, was an early relative of the alligator, two and a half to three metres long. Its short, blunt teeth look made for crushing, and there was no shortage of turtles. **Borealosuchus** had the longer snout of a crocodile you’d see today. Ours is a mix of the two.
@brac pale
# Why it made it
The asteroid took nearly every land animal heavier than a big dog. Crocodiles came through. River life runs largely on dead leaves and whatever washes in, so it doesn’t stop when the green stops. And a cold-blooded animal can go **months without a meal**. A T. rex couldn’t.
@morg`,
    game: "New. Leave it alone while you’re small. If you drink next to one, you’ll find out how quick it is.",
  },
  {
    id: "turtle",
    n: "Turtles",
    say: "",
    home: 1,
    m: [["Adult", "turtle", 0.5]],
    f: [
      ["Here", "About 20 kinds"],
      ["Food", "Plants, snails, fish, leftovers"],
      ["Weak spot", "Being turned over"],
      ["Afterwards", "They’re still here"],
    ],
    t: `
Hell Creek is turtle country. About **twenty kinds** are known from these rocks. Go looking for dinosaurs there, and bits of turtle shell are the first thing you’ll pick up.
@lysb
# A box made of ribs
The shell is the rib cage, grown wide and fused into a box, with the shoulders on the inside. No other animal has done that. And it was old news by then, because turtles had already been around for something like **140 million years**.
# Not impressed by asteroids
Eight branches of a single river-turtle family show up below the asteroid layer and again above it. Slow bodies, water to hide in, and no need for fresh green leaves.
@lysb`,
    game: "New. They sun themselves at the water’s edge. Bite all you like, but it takes a grown-up jaw to get in.",
  },
  {
    id: "mammal",
    n: "Didelphodon",
    say: "die-DEL-foe-don",
    home: 1,
    m: [["Adult", "mammal", 0.85]],
    f: [
      ["Means", "Opossum tooth"],
      ["Lived", "About 69 to 66 million years ago"],
      ["Size", "Like an opossum, 2.5 to 5 kg"],
      ["Food", "Nearly anything, shells and bones included"],
    ],
    t: `
Mammals weren’t all hiding in holes, waiting for their turn. This one was as big as an opossum, and that made it a **giant** among the mammals of its day.
# A very serious bite
New skulls let a team work out its bite in 2016. For its size it’s one of the strongest of any mammal, alive or extinct. The thick, worn teeth say what it was for: cracking **shells and bones**.
@didi
# An opossum’s cousin
It sits on the branch of the family tree that leads to opossums and kangaroos. We think of those as Australian, but the family was at home in North America long before.
@didi
# And then?
It went the same way as T. rex. Hardly any of its close relatives here made it either, and it was other, mostly smaller mammals that took over.`,
    game: "New. Comes out at night. Small, quick, and hard to spot.",
  },
  {
    id: "small",
    n: "Lizards and other small things",
    say: "",
    home: 1,
    m: [
      ["Lizard", "liz", 0.42],
      ["Frog", "frog", 0.13],
    ],
    f: [
      ["Here", "At least eight kinds of lizard"],
      ["Also", "Snakes, frogs, salamanders, turtles"],
      ["Mammals", "Mostly mouse to rat, a few like an opossum"],
      ["Birds", "Several kinds"],
    ],
    t: `
Big bones get the headlines, but most animals here would fit in your hand. We know them from teeth and jaws the size of a fingernail, found by washing tonnes of mud through a sieve.
# Why they matter
They’re the food of every hatchling, and most of what **survived** came from this crowd. Being small, hidden and not fussy about food was the best ticket you could have when the asteroid hit. It still wasn’t a safe one: about four in five kinds of lizard and snake here disappeared too.
One salamander is known from 144 specimens. One lizard is called **Obamadon**, after the American president, for its nice straight teeth.
@pale morg dema`,
    game: "Your first meals. Bite before they reach cover.",
  },
  {
    id: "coelo",
    n: "Coelophysis",
    say: "SEE-low-FY-sis",
    m: [["Adult", "coelo", 2.8]],
    f: [
      ["Means", "Hollow form, for its hollow bones"],
      ["Lived", "Triassic, about 208 million years ago"],
      ["Size", "About 3 m, light as a small dog"],
      ["Where", "New Mexico, USA"],
    ],
    t: `
What a dinosaur looked like near the beginning: thin, quick, and nobody’s idea of a king. Crocodile relatives many times its weight ran the place.
# Hundreds in one spot
In 1947 a team at Ghost Ranch in New Mexico found **hundreds of skeletons in one heap**. Something killed them together, perhaps a drought followed by a flood. It gave us babies, youngsters and adults of one animal, which almost never happens.
@nesb
# Cleared of murder
For decades it had a bad name, because two of them seemed to have eaten their own young. In 2006 a student looked again, starting from a cast on the wall of a New York subway station. The bones in the belly belonged to a **small crocodile relative**. Not guilty.
@nesb`,
  },
  {
    id: "dilo",
    n: "Dilophosaurus",
    say: "die-LOAF-oh-SORE-us",
    m: [["Adult", "dilo", 6.5]],
    f: [
      ["Means", "Two-crested lizard"],
      ["Lived", "Early Jurassic, about 186 million years ago"],
      ["Size", "6 to 7 m, around 400 kg"],
      ["Where", "Arizona, USA"],
    ],
    t: `
In the film it’s the size of a dog, has a frill and spits poison. The real one was **as long as a car and a half**, had no frill that we know of and no venom.
# Two thin crests
They’re paper-thin plates of bone, full of air pockets, far too weak for fighting. That leaves showing off. The colour here is invented, but if you grow something like that, you probably want it to be seen.
# Not a weakling
For a long time people thought its jaws were too weak to kill. A careful new study in 2020 went through all the best skeletons and found strong jaws and big muscle attachments. It was the **largest land animal in its area** and its top hunter, at a time when dinosaurs had only just taken over.
@dilo`,
  },
  {
    id: "allo",
    n: "Allosaurus",
    say: "AL-oh-SORE-us",
    m: [["Adult", "allo", 8.5]],
    f: [
      ["Means", "Different lizard"],
      ["Lived", "Late Jurassic, about 154 to 148 million years ago"],
      ["Size", "8 to 9 m, some over 11 m"],
      ["Where", "Western USA and Portugal"],
    ],
    t: `
The T. rex of the Jurassic, except that it worked in a completely different way.
# A weak bite and a strong neck
Its bite was modest for its size. What it did have was a **huge gape**, about 79 degrees, and a powerful neck. A 2013 study rebuilt its muscles in a computer and found that it fed **like a falcon**: grab, brace, then pull the head up and back to tear a strip off. T. rex shook its food sideways, more like a crocodile.
@sniv gape
# It lived with danger
Many skeletons have broken and healed bones. One has a hole in its tail that a **Stegosaurus spike** fits into perfectly. Hunting big animals hurts.
@stsp
Three strong fingers with hooked claws, and little horns above the eyes. It was the most common big hunter of its world.`,
  },
  {
    id: "stego",
    n: "Stegosaurus",
    say: "STEG-oh-SORE-us",
    m: [["Adult", "stego", 7]],
    f: [
      ["Means", "Roof lizard"],
      ["Lived", "Late Jurassic, about 155 to 145 million years ago"],
      ["Size", "About 7 m"],
      ["Where", "Western USA and Portugal"],
    ],
    t: `
The name comes from a mistake. The first scientist thought the plates lay flat on its back like **roof tiles**.
# What the plates did
Not armour. They’re thin, and they stand up where nobody bites. They have grooves for **blood vessels**, so they could have worked as a radiator. But then you’d expect every relative of that size to have them, and most have spikes instead. The favourite idea now is **display**: to impress a mate or scare a rival. It can do both jobs, like an elephant’s ear.
@steg stpl
# The business end
Four long spikes on a swinging tail. They’re often broken, and one Allosaurus got one through the tail. Scientists call the thing a **thagomizer**. The word comes from a cartoon, and it stuck.
@stsp
# About that brain
Plum-sized, in an animal as heavy as an elephant. No, it didn’t have a second one in its hips. It didn’t need to be clever to eat ferns.
@steg brai`,
  },
  {
    id: "brachio",
    n: "Brachiosaurus",
    say: "BRACK-ee-oh-SORE-us",
    m: [["Adult", "brachio", 22]],
    f: [
      ["Means", "Arm lizard, for its long front legs"],
      ["Lived", "Late Jurassic, about 154 to 150 million years ago"],
      ["Size", "About 22 m. Weight is argued, maybe 30 to 50 tonnes"],
      ["Where", "Western USA. A close cousin lived in Tanzania"],
    ],
    t: `
Switch on the person for size. You’d come up to its elbow. How does an animal get **that** big?
# The recipe
**Don’t chew.** Chewing needs big teeth and big jaw muscles, which means a heavy head. It just raked leaves off and swallowed them, and the gut did the work for days.
**So the head stays small**, and a small head can sit on a very long neck.
**So it can stand still and eat.** The neck sweeps a huge area while the body doesn’t move, which saves energy.
**Fill the neck with air.** The bones are full of holes and air sacs, more like foam than like stone.
**Lay lots of eggs.** An elephant has one calf every few years. These giants laid many small eggs, so the population could bounce back.
Each step makes the next one possible. Mammals chew and give birth to big babies, so they never got this far.
@sand aure
# Up or out?
Most long-necks held the neck fairly low. This one had tall shoulders and probably fed from the treetops.`,
  },
  {
    id: "spino",
    n: "Spinosaurus",
    say: "SPINE-oh-SORE-us",
    m: [["Adult", "spino", 14]],
    f: [
      ["Means", "Spine lizard"],
      ["Lived", "Cretaceous, about 95 million years ago"],
      ["Size", "About 14 m, around 7.4 tonnes"],
      ["Where", "North Africa"],
    ],
    t: `
Longer than T. rex, and stranger than anything else in this list. The first bones were found in Egypt and destroyed by bombs in Munich in 1944. For decades there were only drawings.
# A dinosaur that fished
A long, narrow snout, and **cone-shaped teeth** that grip instead of cutting, like those of a crocodile. Dense, heavy bones. Short back legs. A tall, flat tail like a paddle. Everything points to water.
# Swimmer or wader?
This is one of the loudest fights in the field. One team says it **swam** and chased fish with that tail. Another built a computer model and found that it would have been slow and unstable, and too full of air to dive. They picture a giant **heron**, standing in the shallows and snapping.
In 2026 a second species was named from Niger, with a curved crest like a sword. The fight goes on.
@swim mira spsz
# The sail
Spines up to about 1.6 metres long held up skin. Probably for show.`,
  },
];
/** Hell Creek first, then the rest of the world at the same time, then other times. */
export const ANIMALS = [
  ...BASE.filter((a) => a.home),
  ...MORE.filter((a) => a.home),
  ...MORE.filter((a) => !a.home),
  ...BASE.filter((a) => !a.home),
];
