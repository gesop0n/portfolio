import { describe, expect, it } from 'vitest';
import { ephemeris, formatClock, lightPeriod, parseEnvironment, resolveClock } from './solar';

const env = (query: string) => parseEnvironment(new URLSearchParams(query));
const jst = (time: string) => Date.parse(`2026-${time}:00+09:00`);

describe('Northern Alps sky', () => {
  it.each([
    ['06-21', 77.1],
    ['12-22', 30.2],
  ] as const)('faces south at transit on %s', (date, altitude) => {
    const noon = resolveClock(env('light=day'), jst(`${date}T12:00`));
    const { sun, hourAngle } = ephemeris(noon.timestamp);
    expect(sun.z).toBeGreaterThan(0);
    expect(Math.abs(hourAngle)).toBeLessThan(0.14);
    expect(Math.abs(sun.azimuth - 180)).toBeLessThan(0.7);
    expect(Math.abs(sun.altitude - altitude)).toBeLessThan(0.15);
  });

  it('crosses the equinox horizon in the east then west', () => {
    const dawn = ephemeris(jst('03-20T05:57'));
    const dusk = ephemeris(jst('03-20T17:57'));
    expect(dawn.sun.x).toBeGreaterThan(0.999);
    expect(dusk.sun.x).toBeLessThan(-0.999);
    expect(Math.abs(dawn.sun.altitude)).toBeLessThan(0.5);
    expect(Math.abs(dusk.sun.altitude)).toBeLessThan(0.5);
    expect(dawn.equationOfTime).toBeCloseTo(-7.6, 0);
  });

  it('passes continuously through all twilight bands with finite unit vectors', () => {
    const periods = new Set<string>();
    for (let i = 0; i <= 720; i++) {
      const { sun, moon, phase } = ephemeris(jst('03-20T00:00') + i * 60000);
      periods.add(lightPeriod(sun.altitude));
      for (const body of [sun, moon]) expect(Math.hypot(body.x, body.y, body.z)).toBeCloseTo(1, 10);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThanOrEqual(1);
    }
    expect([...periods]).toEqual(['night', 'astronomical', 'nautical', 'civil', 'day']);
  });

  it('uses the JST date and fractional minute, including midnight', () => {
    const now = jst('04-01T00:00') + 12345;
    expect(resolveClock(env(''), now)).toMatchObject({ timestamp: now, season: 'spring' });
    expect(resolveClock(env(''), now - 13000).season).toBe('winter');
    expect(formatClock(resolveClock(env(''), now - 13000).minutes)).toBe('23:59');
  });

  it('accepts valid time overrides and ignores invalid parameters', () => {
    expect(env('time=06:15&light=day')).toMatchObject({ minutes: 375, light: 'manual' });
    expect(env('time=24:00&light=dusk&season=constructor')).toMatchObject({
      light: 'sunset',
      season: 'auto',
    });
    expect(env('time=05:61')).toMatchObject({ light: 'auto' });
    const now = jst('12-23T08:00');
    for (const light of ['sunrise', 'sunset']) {
      const preset = (season: string) => resolveClock(env(`season=${season}&light=${light}`), now);
      const summer = preset('summer');
      expect(Math.abs(ephemeris(summer.timestamp).sun.altitude - 5)).toBeLessThan(0.4);
      expect(
        (summer.minutes - preset('winter').minutes) * (light === 'sunrise' ? -1 : 1),
      ).toBeGreaterThan(90);
    }
  });
});
