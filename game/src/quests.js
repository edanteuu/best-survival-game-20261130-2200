// Daily quests for ASHFALL v3: one quest card per day with three checkbox
// objectives and a reward (healing, food or score). The chain walks the
// player through the whole game — gather, build, craft, fish, counter the
// Cinder Stalker, raise the beacon — and progress is measured from the
// counters snapshot taken when the day's quest begins.

export function questChain() {
  return [
    {
      day: 1, title: 'First Fire',
      objectives: [
        { type: 'gather', key: 'wood', n: 6, label: 'Gather 6 wood' },
        { type: 'build', key: 'campfire', n: 1, label: 'Build a Campfire' },
        { type: 'craft', key: 'torch', n: 1, label: 'Craft a Torch' },
      ],
      reward: { kind: 'heal', amount: 20, label: '+20 health' },
    },
    {
      day: 2, title: 'Teeth for the Dark',
      objectives: [
        { type: 'gather', key: 'fiber', n: 4, label: 'Gather 4 fiber' },
        { type: 'craft', key: 'spear', n: 1, label: 'Craft a Spear' },
        { type: 'build', key: 'spikes', n: 1, label: 'Build a Spike Wall' },
      ],
      reward: { kind: 'item', key: 'meal', amount: 1, label: '+1 Cooked Meal' },
    },
    {
      day: 3, title: 'The Workbench',
      objectives: [
        { type: 'gather', key: 'stone', n: 5, label: 'Gather 5 stone' },
        { type: 'build', key: 'workbench', n: 1, label: 'Build a Workbench' },
        { type: 'craft', key: 'bandage', n: 1, label: 'Craft a Bandage' },
      ],
      reward: { kind: 'score', amount: 50, label: '+50 score' },
    },
    {
      day: 4, title: 'Kiln and Catch',
      objectives: [
        { type: 'build', key: 'kiln', n: 1, label: 'Build a Kiln' },
        { type: 'fish', n: 1, label: 'Catch 1 fish' },
        { type: 'craft', key: 'pot', n: 1, label: 'Craft a Clay Pot' },
      ],
      reward: { kind: 'item', key: 'stew', amount: 1, label: '+1 Fish Stew' },
    },
    {
      day: 5, title: 'Hold the Ridge',
      objectives: [
        { type: 'craft', key: 'bow', n: 1, label: 'Craft a Bow' },
        { type: 'build', key: 'palisade', n: 1, label: 'Build a Palisade' },
        { type: 'kills', n: 3, label: 'Drive off 3 beasts' },
      ],
      reward: { kind: 'heal', amount: 40, label: '+40 health' },
    },
    {
      day: 6, title: 'Counter the Stalker',
      objectives: [
        { type: 'counter', n: 1, label: 'Counter the Stalker once' },
        { type: 'build', key: 'watchtower', n: 1, label: 'Build a Watchtower' },
        { type: 'craft', key: 'lantern', n: 1, label: 'Craft a Lantern' },
      ],
      reward: { kind: 'item', key: 'jerky', amount: 1, label: '+1 Jerky' },
    },
    {
      day: 7, title: 'Light the Way Home',
      objectives: [
        { type: 'build', key: 'beacon', n: 1, label: 'Build the Signal Beacon' },
        { type: 'beaconLit', n: 1, label: 'Light the Beacon (E)' },
        { type: 'kills', n: 2, label: 'Drive off 2 beasts' },
      ],
      reward: { kind: 'score', amount: 100, label: '+100 score' },
    },
  ];
}

function snapshotCounters(game) {
  return {
    gather: { ...game.counters.gather },
    craft: { ...game.counters.craft },
    build: { ...game.counters.build },
    kills: game.counters.kills,
    fish: game.counters.fish,
    traps: game.counters.traps,
    counter: game.counters.counter,
    beaconLit: game.counters.beaconLit,
  };
}

export function createQuestState(game) {
  const chain = questChain();
  return {
    chain,
    day: 1,
    quest: chain[0],
    baseline: snapshotCounters(game),
    complete: false,
    rewarded: false,
    doneCount: 0,
  };
}

/** Load the quest for a new day (called at dawn). */
export function startQuestForDay(game, day) {
  const qs = game.quests;
  const quest = qs.chain.find((q) => q.day === day) ?? qs.chain[qs.chain.length - 1];
  qs.day = day;
  qs.quest = quest;
  qs.baseline = snapshotCounters(game);
  qs.complete = false;
  qs.rewarded = false;
  qs.doneCount = 0;
  return quest;
}

export function objectiveProgress(game, objective) {
  const base = game.quests.baseline;
  const now = game.counters;
  let current = 0;
  if (objective.type === 'gather') current = (now.gather[objective.key] ?? 0) - (base.gather[objective.key] ?? 0);
  else if (objective.type === 'craft') current = (now.craft[objective.key] ?? 0) - (base.craft[objective.key] ?? 0);
  else if (objective.type === 'build') current = (now.build[objective.key] ?? 0) - (base.build[objective.key] ?? 0);
  else if (objective.type === 'kills') current = now.kills - base.kills;
  else if (objective.type === 'fish') current = now.fish - base.fish;
  else if (objective.type === 'trap') current = now.traps - base.traps;
  else if (objective.type === 'counter') current = now.counter - base.counter;
  else if (objective.type === 'beaconLit') current = now.beaconLit - base.beaconLit;
  return Math.max(0, Math.min(objective.n, current));
}

export function objectiveDone(game, objective) {
  return objectiveProgress(game, objective) >= objective.n;
}

function awardReward(game) {
  const reward = game.quests.quest.reward;
  if (reward.kind === 'heal') {
    game.health = Math.min(100, game.health + reward.amount);
    game.floater(game.player.x, game.player.y - 84, `Quest reward: ${reward.label}`, '#7ac74f');
  } else if (reward.kind === 'item') {
    game.inv[reward.key] = (game.inv[reward.key] ?? 0) + reward.amount;
    game.floater(game.player.x, game.player.y - 84, `Quest reward: ${reward.label}`, '#f2a93b');
  } else if (reward.kind === 'score') {
    game.bonusScore += reward.amount;
    game.floater(game.player.x, game.player.y - 84, `Quest reward: ${reward.label}`, '#ffd23e');
  }
}

/** Check objectives each frame; award the reward the moment all three land. */
export function stepQuests(game) {
  const qs = game.quests;
  if (qs.complete) return;
  const allDone = qs.quest.objectives.every((o) => objectiveDone(game, o));
  if (!allDone) return;
  qs.complete = true;
  qs.doneCount += 1;
  if (!qs.rewarded) {
    qs.rewarded = true;
    awardReward(game);
    game.say(`Quest complete — ${qs.quest.title}! Reward: ${qs.quest.reward.label}. Next quest at dawn.`);
    game.audio.quest();
  }
}

/** Total score: beasts, crafts, builds, quests and nights all count. */
export function scoreOf(game) {
  return game.beastsRepelled * 25
    + game.crafted * 10
    + game.built * 15
    + game.quests.doneCount * 40
    + game.nightsSurvived * 100
    + (game.bonusScore ?? 0);
}
