import { describe, expect, it } from 'vitest';
import { parseDT, toInstant } from './time.ts';

describe('parseDT (legacy port)', () => {
  it('reads the three legacy formats', () => {
    expect(parseDT('2026-11-12 17:05')?.t).toBe(Date.UTC(2026, 10, 12, 17, 5));
    expect(parseDT('11/12/2026 5:05 PM')?.t).toBe(Date.UTC(2026, 10, 12, 17, 5));
    expect(parseDT('Nov 12, 2026')?.day).toBe('2026-11-12');
  });
  it('handles non-breaking spaces and 12 AM', () => {
    expect(parseDT('11/12/2026 12:30 AM')?.h).toBe(0);
  });
  it('returns null for empty or unknown text', () => {
    expect(parseDT('')).toBeNull();
    expect(parseDT('yesterday')).toBeNull();
    expect(parseDT('2026-13-01')).toBeNull();
  });
});

describe('toInstant', () => {
  it('honours an explicit offset', () => {
    expect(toInstant('2026-11-12T17:00:00Z')).toEqual({
      iso: '2026-11-12T17:00:00.000Z',
      zoneAssumed: false,
    });
    expect(toInstant('2026-07-01T12:00:00+01:00')?.iso).toBe('2026-07-01T11:00:00.000Z');
    expect(toInstant('2026-07-01 12:00:00-0500')?.iso).toBe('2026-07-01T17:00:00.000Z');
  });
  it('reads times without an offset in UK time', () => {
    expect(toInstant('2026-11-12 17:00')).toEqual({ iso: '2026-11-12T17:00:00.000Z', zoneAssumed: true });
    expect(toInstant('2026-07-01 12:00')?.iso).toBe('2026-07-01T11:00:00.000Z');
  });
  it('handles the clock change days', () => {
    expect(toInstant('2026-03-29 01:30')?.iso).toBe('2026-03-29T01:30:00.000Z');
    expect(toInstant('2026-10-25 01:30')?.iso).toBe('2026-10-25T00:30:00.000Z');
  });
  it('returns null when it cannot read the value', () => {
    expect(toInstant('not a date')).toBeNull();
    expect(toInstant(undefined)).toBeNull();
  });
});
