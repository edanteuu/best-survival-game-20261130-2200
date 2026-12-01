// Weather and temperature for ASHFALL v3: five weathers, each of which
// changes what is safe. Rain shrinks the fire's safe ground, ash storms
// darken the day and dry you out, mist shortens sight so thorn lynxes grow
// bold, and ember rain warms the air while beasts press closer. The air
// temperature in degrees Celsius drives how fast warmth drains.
import { BEASTS, WEATHER } from './config.js';

export function weatherForDay(day) {
  const idx = Math.max(0, Math.min(WEATHER.byDay.length - 1, day - 1));
  return WEATHER.byDay[idx];
}

export function weatherSpec(weatherKey) {
  return WEATHER[weatherKey] ?? WEATHER.clear;
}

/** Air temperature in °C from the time of day and the weather. */
export function temperatureC(world) {
  const phase = world.phase();
  let base;
  if (phase < 1) {
    // Day: 11°C at dawn, 24°C at noon, 14°C at dusk.
    base = 11 + Math.sin(phase * Math.PI) * 13 - phase * 2;
  } else {
    // Night: 9°C at nightfall cooling to 4°C before dawn.
    const nt = phase - 1;
    base = 9 - nt * 5;
  }
  return Math.round(base + weatherSpec(world.weatherKey).tempMod);
}

/** How hard the cold bites right now: 0.3 (mild) to 1.8 (bitter). */
export function coldBite(world) {
  const temp = temperatureC(world);
  const bite = (18 - temp) / 12;
  return Math.max(0.3, Math.min(1.8, bite));
}

/** The radius beasts keep from firelight under the current weather. */
export function beastKeepAway(world) {
  const key = weatherSpec(world.weatherKey).keepAwayKey;
  return BEASTS[key] ?? BEASTS.fireKeepAway;
}

/** Dawn announcement line for a weather key. */
export function dawnLine(day, weatherKey) {
  const lines = {
    clear: `Day ${day} — a clear dawn over Cinder Isle.`,
    rain: `Day ${day} — rain drums the leaves. The fire looks small.`,
    storm: `Day ${day} — an ash storm is rising. Beasts will press close.`,
    mist: `Day ${day} — mist swallows the ridge. Lynxes hunt bold today.`,
    ember: `Day ${day} — ember rain. Warm air, bold beasts tonight.`,
  };
  return lines[weatherKey] ?? lines.clear;
}
