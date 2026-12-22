// ============================================================
//  ALL GAME CONTENT LIVES HERE.
//  Change names, prices, dialogue and pictures in this file.
//  You should rarely need to touch game.js.
//
//  Every character in this game is an adult (21+).
//  Keep that true for anyone you add, in art and in text.
// ============================================================

const DATA = {
  title: "Muskmallow Dairy",     // working title
  currency: "milk",              // shown everywhere the score is
  saveKey: "muskmallow-dairy",   // changing this starts everyone from zero

  costGrowth: 1.15,              // each helper costs 15% more than the last
  offlineRate: 0.5,              // share of normal speed while the game is closed
  offlineHours: 8,               // longest absence that still earns

  // Prestige. Petals = cube root of (all-time milk / bloomAt).
  bloomAt: 1e6,
  petalBonus: 0.1,               // +10% production per petal

  // ---------- HELPERS ----------
  // cost = price of the first one, rate = milk per second each
  helpers: [
    { id: "clover",  name: "Clover",  job: "Bunny, morning shift",       cost: 15,    rate: 0.2,   img: "assets/helpers/clover.svg" },
    { id: "maple",   name: "Maple",   job: "Red panda, barista",         cost: 120,   rate: 1.5,   img: "assets/helpers/maple.svg" },
    { id: "juniper", name: "Juniper", job: "Cat, night shift",           cost: 1400,  rate: 10,    img: "assets/helpers/juniper.svg" },
    { id: "rusty",   name: "Rusty",   job: "Wolf, delivery driver",      cost: 15000, rate: 60,    img: "assets/helpers/rusty.svg" },
    { id: "fennel",  name: "Fennel",  job: "Deer, accountant",           cost: 1.6e5, rate: 340,   img: "assets/helpers/fennel.svg" },
    { id: "basil",   name: "Basil",   job: "Otter, runs the pipes",      cost: 1.8e6, rate: 2000,  img: "assets/helpers/basil.svg" },
    { id: "sorrel",  name: "Sorrel",  job: "Goat, master cheesemaker",   cost: 2.2e7, rate: 12000, img: "assets/helpers/sorrel.svg" },
    { id: "bramble", name: "Bramble", job: "Dragon, wealthy investor",   cost: 3e8,   rate: 75000, img: "assets/helpers/bramble.svg" },
  ],

  // Every helper gets these four upgrades. Each one doubles that helper.
  // cost is a multiple of the helper's first price.
  tiers: [
    { need: 10,  cost: 20,   name: "Comfy Uniform" },
    { need: 25,  cost: 250,  name: "Better Snacks" },
    { need: 50,  cost: 8000, name: "Private Office" },
    { need: 100, cost: 8e6,  name: "Employee of the Year" },
  ],

  // ---------- OTHER UPGRADES ----------
  // kind "click"   : taps give (power) times as much
  // kind "percent" : each tap also gives this share of your milk per second
  // kind "all"     : everything makes (power) times as much
  // Shows up once you've made "at" milk in this run.
  upgrades: [
    { id: "c1", name: "Soft Paws",        text: "Taps give twice as much.",             kind: "click",   power: 2,    at: 50,   cost: 100 },
    { id: "c2", name: "Warm Mittens",     text: "Taps give twice as much.",             kind: "click",   power: 2,    at: 300,  cost: 600 },
    { id: "p1", name: "Good Rhythm",      text: "Taps also give 2% of your milk per second.", kind: "percent", power: 0.02, at: 3000, cost: 6000 },
    { id: "a1", name: "Mood Lighting",    text: "Everything makes 25% more.",           kind: "all",     power: 1.25, at: 3e4,  cost: 5e4 },
    { id: "p2", name: "Perfect Rhythm",   text: "Taps also give 3% more of your milk per second.", kind: "percent", power: 0.03, at: 4e5, cost: 8e5 },
    { id: "a2", name: "Heart-Shaped Tub", text: "Everything makes 50% more.",           kind: "all",     power: 1.5,  at: 5e6,  cost: 1e7 },
    { id: "a3", name: "Velvet Everything", text: "Everything makes twice as much.",     kind: "all",     power: 2,    at: 1e9,  cost: 3e9 },
  ],

  // ---------- GALLERY ----------
  // at   = all-time milk needed to unlock (kept when you bloom)
  // art  = path to your picture or video, e.g. "assets/scenes/opening-day.png"
  //        (.png .jpg .webp .gif .svg, or .mp4 .webm for a looping video)
  //        null shows a placeholder frame.
  scenes: [
    { id: "s1", at: 100,   title: "Opening Day",      text: "Placeholder text for the first scene.",  art: null },
    { id: "s2", at: 2500,  title: "Coffee Break",     text: "Placeholder text for Maple's scene.",    art: null },
    { id: "s3", at: 5e4,   title: "Night Shift",      text: "Placeholder text for Juniper's scene.",  art: null },
    { id: "s4", at: 1e6,   title: "Special Delivery", text: "Placeholder text for Rusty's scene.",    art: null },
    { id: "s5", at: 2.5e7, title: "Overtime",         text: "Placeholder text for Fennel's scene.",   art: null },
    { id: "s6", at: 1e9,   title: "Pipe Trouble",     text: "Placeholder text for Basil's scene.",    art: null },
    { id: "s7", at: 5e10,  title: "Staff Party",      text: "Placeholder text for the group scene.",  art: null },
    { id: "s8", at: 2e12,  title: "The Whole Tip",    text: "Placeholder text for Tip's scene. He made you wait for it.", art: null },
  ],

  // ---------- TIP TEASE ----------
  tip: {
    name: "Tip Tease",
    img: "assets/tip.svg",
    // Said once each, at the matching moment.
    lines: {
      welcome:   "Hi, I'm Tip Tease! Yes, that's my real name. Tap the bottle and let's get this dairy going.",
      firstTap:  "Look at that, you're a natural. Keep tapping!",
      canHire:   "You can afford some help! Open Helpers and hire Clover.",
      firstHire: "Now Clover does the work and you just watch. Comfy, isn't it?",
      upgrade:   "Ooh, there's a new upgrade. Bigger numbers, faster flow!",
      flower:    "See that flower? Grab it before it drifts off. It's lucky.",
      bloom:     "You've made enough to bloom. It starts you over, but stronger. Have a look under More.",
      finale:    "Okay, okay. You earned the whole Tip. Go and look.",
    },
    // {title} becomes the scene's name
    scene: "You unlocked \"{title}\"! It's waiting in the Gallery.",
    // {amount} becomes what was made while away
    back: "You're back! The crew made {amount} while you were out.",
    bloomed: "Fresh start, sweeter milk. Let's do it all again!",
    lucky: "Lucky you! That's {amount}.",
    boost: "Lucky you! Everything runs at triple speed for 30 seconds.",
    // Tapping on Tip
    poke: [
      "That's not the bottle, silly.",
      "Need another Tip? Hire the cheapest helper you can afford. It adds up.",
      "Careful, my ears are ticklish.",
      "Own 10 of the same helper and a special upgrade shows up.",
      "I could stand here all day. I do, actually.",
      "Helpers keep working at half speed while you're away.",
      "You still haven't seen my scene. It's the last one. Obviously.",
    ],
  },
};
