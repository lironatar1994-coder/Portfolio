// node --test tests/sun.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { sunAt } from '../src/home/sun.js';

const il = (day, time, offset) => new Date(`${day}T${time.padEnd(8, ':00')}${offset}`);

// moment() for a list of dates, asked in a process whose clock is in Los Angeles: the answers must still be about Israel.
function moments(dates) {
  const code = `const { moment } = await import(${JSON.stringify(new URL('../src/home/sun.js', import.meta.url).href)});
    console.log(JSON.stringify({ zone: new Date(2026, 5, 21).getTimezoneOffset(), all: ${JSON.stringify(dates.map(Number))}.map(ms => moment(new Date(ms))) }));`;
  const { zone, all } = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, TZ: 'America/Los_Angeles' }, timeout: 10_000 }));
  assert.equal(zone, 420, 'the other process is not in Los Angeles');
  return all;
}

// When the sun crosses the horizon between two moments, in ms.
function crossing(from, to) {
  let a = +from, b = +to; const up = sunAt(b).altitude > -.833;
  while (b - a > 500) { const m = (a + b) / 2; if (sunAt(m).altitude > -.833 === up) b = m; else a = m; }
  return a;
}
// From api.sunrise-sunset.org for the same spot, 23 December 2026. Half a minute is a tenth of a degree.
const known = [
  { day: '2026-06-21', offset: '+03:00', rise: '05:35:07', set: '19:50:19', noon: 81.4 },
  { day: '2026-12-21', offset: '+02:00', rise: '06:37:26', set: '16:40:25', noon: 34.5 },
];

for (const { day, offset, rise, set, noon } of known) test(`sunrise, noon and sunset in Tel Aviv, ${day}`, () => {
  const near = (ms, time) => assert.ok(Math.abs(ms - il(day, time, offset)) <= 3e4, `${new Date(ms).toISOString()} is not near ${time}${offset}`);
  near(crossing(il(day, '03:00', offset), il(day, '09:00', offset)), rise);
  near(crossing(il(day, '14:00', offset), il(day, '22:00', offset)), set);
  const mid = new Date((+il(day, rise, offset) + +il(day, set, offset)) / 2), high = sunAt(mid);
  assert.ok(Math.abs(high.altitude - noon) < .3 && Math.abs(high.azimuth - 180) < 4, JSON.stringify(high));
  assert.equal(sunAt(+mid - 36e5).rising, true); assert.equal(sunAt(+mid + 36e5).rising, false);
  assert.ok(sunAt(il(day, set, offset)).azimuth > 235 && sunAt(il(day, rise, offset)).azimuth < 125);
});

test('phases of one day', () => {
  const day = ['02:00', '06:10', '07:00', '11:00', '16:20', '17:00', '20:00'].map(time => il('2026-12-23', time, '+02:00'));
  assert.deepEqual(moments(day).map(m => `${m.phase} ${m.rising ? 'up' : 'down'}`),
    ['night up', 'dawn up', 'golden up', 'day up', 'golden down', 'dusk down', 'night down']);
});

test('Shabbat begins 20 minutes before sunset on Friday and ends 40 minutes after it on Saturday', () => {
  const cases = [
    // 25 and 26 December 2026: the sun sets at 16:42 and 16:43.
    ['2026-12-25', '16:15', '+02:00', false], ['2026-12-25', '16:28', '+02:00', true], ['2026-12-26', '00:30', '+02:00', true],
    ['2026-12-26', '12:00', '+02:00', true], ['2026-12-26', '17:17', '+02:00', true], ['2026-12-26', '17:30', '+02:00', false],
    // 19 and 20 June 2026: 19:50.
    ['2026-06-19', '19:22', '+03:00', false], ['2026-06-19', '19:36', '+03:00', true], ['2026-06-20', '20:24', '+03:00', true], ['2026-06-20', '20:37', '+03:00', false],
    // Friday morning in Israel is still Thursday evening in Los Angeles; and a Wednesday evening.
    ['2026-06-19', '06:00', '+03:00', false], ['2026-06-17', '20:00', '+03:00', false],
  ];
  const all = moments(cases.map(([day, time, offset]) => il(day, time, offset)));
  cases.forEach(([day, time, , want], n) => assert.equal(all[n].shabbat, want, `${day} ${time}`));
});
