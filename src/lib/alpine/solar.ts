// Geometric positions at the Northern Alps. Angles in degrees, azimuth clockwise
// from north. The DEM uses east/up/south, not the usual east/north/up.
const rad = Math.PI / 180;
const latitude = 36.34 * rad;
const longitude = 137.65;
const jst = 9 * 60;
const minute = 60_000;
const { cos, sin, asin, atan2 } = Math;
const wrap = (a: number) => a - 360 * Math.floor((a + 180) / 360);

function horizontal(hourAngle: number, declination: number, parallax = 0) {
  const h = hourAngle * rad;
  const projected = cos(declination) * cos(h);
  const x = -cos(declination) * sin(h);
  const y = sin(latitude) * sin(declination) + cos(latitude) * projected - parallax;
  const z = sin(latitude) * projected - cos(latitude) * sin(declination);
  const length = Math.hypot(x, y, z);
  return {
    x: x / length,
    y: y / length,
    z: z / length,
    altitude: asin(y / length) / rad,
    azimuth: (atan2(x, -z) / rad + 360) % 360,
  };
}

// USNO solar coordinates, relative to noon UTC on 1 January 2000.
// https://aa.usno.navy.mil/faq/sun_approx
export function ephemeris(timestamp: number) {
  const d = (timestamp - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const tilt = (23.439 - 0.00000036 * d) * rad;
  const g = (357.529 + 0.98560028 * d) * rad;
  const mean = 280.459 + 0.98564736 * d;
  const lambda = (mean + 1.915 * sin(g) + 0.02 * sin(2 * g)) * rad;
  const ra = atan2(cos(tilt) * sin(lambda), cos(lambda)) / rad;
  const dec = asin(sin(tilt) * sin(lambda));
  const equationOfTime = 4 * wrap(mean - ra);
  const hourAngle = wrap((timestamp / minute + equationOfTime) / 4 + longitude - 180);
  const sun = horizontal(hourAngle, dec);

  // Leading lunar periodic terms, including evection and variation. Correct
  // for the observer's displacement by one Earth radius (~0.95° at moonrise).
  const l = (218.316 + 13.176396 * d) * rad;
  const m = (134.963 + 13.064993 * d) * rad;
  const f = (93.272 + 13.22935 * d) * rad;
  const elongation = l - mean * rad;
  const lon =
    l +
    rad *
      (6.289 * sin(m) +
        1.274 * sin(2 * elongation - m) +
        0.658 * sin(2 * elongation) +
        0.214 * sin(2 * m) -
        0.186 * sin(g));
  const lat =
    rad *
    (5.128 * sin(f) + 0.28 * sin(m + f) + 0.277 * sin(m - f) + 0.173 * sin(2 * elongation - f));
  const moonRA = atan2(sin(lon) * cos(tilt) - Math.tan(lat) * sin(tilt), cos(lon)) / rad;
  const moonDec = asin(sin(lat) * cos(tilt) + cos(lat) * sin(tilt) * sin(lon));
  const moon = horizontal(hourAngle + ra - moonRA, moonDec, 6371 / (385001 - 20905 * cos(m)));
  const phase = (1 - cos(lat) * cos(lon - lambda)) / 2;
  return { sun, moon, phase, declination: dec / rad, equationOfTime, hourAngle };
}

export function lightPeriod(altitude: number) {
  if (altitude >= 0) return 'day';
  if (altitude >= -6) return 'civil';
  if (altitude >= -12) return 'nautical';
  if (altitude >= -18) return 'astronomical';
  return 'night';
}

const dates = { spring: [4, 10], summer: [6, 15], autumn: [9, 15], winter: [0, 15] };
export type Season = keyof typeof dates;
export type Environment = {
  season: Season | 'auto';
  light: 'auto' | 'sunrise' | 'day' | 'sunset' | 'manual';
  minutes: number;
};

export function parseEnvironment(params: URLSearchParams): Environment {
  const season = params.get('season');
  const preset = params.get('light');
  const time = params.get('time') ?? '';
  const valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  const light = preset === 'dawn' ? 'sunrise' : preset === 'dusk' ? 'sunset' : preset;
  return {
    season: season && Object.hasOwn(dates, season) ? (season as Season) : 'auto',
    light: valid
      ? 'manual'
      : light === 'sunrise' || light === 'sunset' || light === 'day'
        ? light
        : 'auto',
    minutes: valid ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : 0,
  };
}

export function resolveClock(env: Environment, now = Date.now()) {
  const local = new Date(now + jst * minute);
  const month = local.getUTCMonth();
  const season =
    env.season !== 'auto'
      ? env.season
      : month < 3 || month === 11
        ? 'winter'
        : month < 6
          ? 'spring'
          : month < 9
            ? 'summer'
            : 'autumn';
  const [m, day] = env.season === 'auto' ? [month, local.getUTCDate()] : dates[season];
  const midnight = Date.UTC(local.getUTCFullYear(), m, day) - jst * minute;
  let minutes = (local.getTime() % 86400000) / minute;
  if (env.light === 'manual') minutes = env.minutes;
  else if (env.light !== 'auto') {
    // Aim just above the horizon so the presets illuminate the high ridges.
    const { declination, equationOfTime } = ephemeris(midnight + 720 * minute);
    const noon = 720 + jst - longitude * 4 - equationOfTime;
    const dec = declination * rad;
    const offset =
      (4 * Math.acos((sin(5 * rad) - sin(latitude) * sin(dec)) / (cos(latitude) * cos(dec)))) / rad;
    minutes = Math.round(
      noon + (env.light === 'day' ? 0 : env.light === 'sunrise' ? -offset : offset),
    );
  }
  return { season, minutes, timestamp: midnight + minutes * minute };
}

export function formatClock(minutes: number) {
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return `${two(minutes / 60)}:${two(minutes % 60)}`;
}
