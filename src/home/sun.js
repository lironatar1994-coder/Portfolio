// Where the sun is over the Israeli coast. Formulas of the NOAA solar calculator, good to about a hundredth of a degree.
const RAD = Math.PI / 180, DAY = 864e5, sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD);
const TEL_AVIV = { lat: 32.08, lon: 34.77 };
const SET = -.833;     // the centre of the sun when its top edge touches the horizon, refraction included

// Declination in degrees and the equation of time in minutes.
function orbit(ms) {
  const t = (ms / DAY + 2440587.5 - 2451545) / 36525;
  const L = 280.46646 + t * (36000.76983 + t * .0003032), M = 357.52911 + t * (35999.05029 - .0001537 * t);
  const e = .016708634 - t * (.000042037 + .0000001267 * t), node = 125.04 - 1934.136 * t;
  const centre = sin(M) * (1.914602 - t * (.004817 + .000014 * t)) + sin(2 * M) * (.019993 - .000101 * t) + sin(3 * M) * .000289;
  const long = L + centre - .00569 - .00478 * sin(node), tilt = 23.439291 - .0130042 * t + .00256 * cos(node);
  const y = Math.tan(tilt / 2 * RAD) ** 2;
  const eq = y * sin(2 * L) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L) - .5 * y * y * sin(4 * L) - 1.25 * e * e * sin(2 * M);
  return { dec: Math.asin(sin(tilt) * sin(long)) / RAD, eq: 4 * eq / RAD };
}

/**
 * sunAt(date) -> { altitude, azimuth, rising } in degrees. The altitude is that of the centre, without refraction,
 * so sunrise and sunset are at -0.833. The azimuth runs clockwise from north. rising: midnight to noon by the sun.
 */
export function sunAt(date, { lat = TEL_AVIV.lat, lon = TEL_AVIV.lon } = {}) {
  const ms = +date, { dec, eq } = orbit(ms);
  const hour = ((ms % DAY / 6e4 + eq + 4 * lon) / 4 % 360 + 360) % 360 - 180;     // 0 at noon, negative before it
  const altitude = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(hour)) / RAD;
  const azimuth = Math.atan2(sin(hour), cos(hour) * sin(lat) - Math.tan(dec * RAD) * cos(lat)) / RAD + 180;
  return { altitude, azimuth, rising: hour < 0 };
}

// Sunset in Tel Aviv on a day given by its date there, in ms.
function sunset(year, month, day) {
  const midnight = Date.UTC(year, month - 1, day);
  let ms = midnight + DAY / 2;
  for (let i = 0; i < 3; i++) {
    const { dec, eq } = orbit(ms), { lat, lon } = TEL_AVIV;
    ms = midnight + (720 - eq - 4 * lon + 4 * Math.acos((sin(SET) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))) / RAD) * 6e4;
  }
  return ms;
}

// The visitor may be anywhere: the weekday and the date are always read off a clock in Israel.
const wall = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jerusalem', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric' });
function isShabbat(date) {
  const now = Object.fromEntries(wall.formatToParts(date).map(p => [p.type, p.value]));
  if (now.weekday !== 'Fri' && now.weekday !== 'Sat') return false;
  const set = sunset(+now.year, +now.month, +now.day);
  return now.weekday === 'Fri' ? +date >= set - 20 * 6e4 : +date < set + 40 * 6e4;
}

/**
 * moment(date) -> { altitude, rising, phase, shabbat } for Tel Aviv.
 * night: the sun is more than 12 degrees down. dawn and dusk: from there to the horizon. golden: up to 8 degrees above
 * it, morning or evening (rising tells which). day: the rest.
 */
export function moment(date = new Date()) {
  const { altitude, rising } = sunAt(date);
  const phase = altitude < -12 ? 'night' : altitude < SET ? (rising ? 'dawn' : 'dusk') : altitude < 8 ? 'golden' : 'day';
  return { altitude, rising, phase, shabbat: isShabbat(date) };
}
