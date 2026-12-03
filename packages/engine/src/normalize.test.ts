import { describe, expect, it } from 'vitest';
import {
  editOne,
  emailKey,
  eplRate,
  firstLast,
  lc,
  localOf,
  money,
  nameKey,
  norm,
  pct,
  phoneKey,
  toCents,
  utmParts,
} from './normalize.ts';

describe('norm and lc', () => {
  it('trims and handles null', () => {
    expect(norm(null)).toBe('');
    expect(norm(undefined)).toBe('');
    expect(norm('  a b ')).toBe('a b');
    expect(lc('  AbC ')).toBe('abc');
  });
});

describe('nameKey and firstLast', () => {
  it('removes punctuation and extra spaces', () => {
    expect(nameKey("  Mary-Jane  O'Brien, Jr. ")).toBe('mary-jane o brien jr');
    expect(nameKey('John (Johnny)  Smith')).toBe('john johnny smith');
  });
  it('drops middle names', () => {
    expect(firstLast('john paul smith')).toBe('john smith');
    expect(firstLast('john smith')).toBe('john smith');
  });
});

describe('editOne', () => {
  it('accepts exactly one change', () => {
    expect(editOne('jsmith', 'jsmyth')).toBe(true);
    expect(editOne('jsmith', 'jsmith1')).toBe(true);
    expect(editOne('jsmith', 'smith')).toBe(true);
  });
  it('rejects zero or two changes', () => {
    expect(editOne('jsmith', 'jsmith')).toBe(false);
    expect(editOne('jsmith', 'jsmythe')).toBe(false);
    expect(editOne('abc', 'cba')).toBe(false);
  });
});

describe('emailKey (legacy gmailKey)', () => {
  it('removes dots and +tags for Gmail', () => {
    expect(emailKey('J.Smith+5dc@Gmail.com')).toBe('jsmith@gmail.com');
    expect(emailKey('j.smith@googlemail.com')).toBe('jsmith@gmail.com');
  });
  it('removes +tags but keeps dots on other domains', () => {
    expect(emailKey('j.smith+x@yahoo.com')).toBe('j.smith@yahoo.com');
  });
  it('leaves values without a usable @ alone', () => {
    expect(emailKey('@nobody')).toBe('@nobody');
    expect(emailKey('plain')).toBe('plain');
  });
  it('localOf returns the part before @', () => {
    expect(localOf('jsmith@gmail.com')).toBe('jsmith');
  });
});

describe('phoneKey (legacy normPhone)', () => {
  it('keeps digits and drops a US leading 1', () => {
    expect(phoneKey('+1 (208) 577-7377')).toBe('2085777377');
    expect(phoneKey('447984408562')).toBe('447984408562');
  });
  it('returns empty under 7 digits', () => {
    expect(phoneKey('12345')).toBe('');
    expect(phoneKey(null)).toBe('');
  });
});

describe('money, toCents, pct, eplRate', () => {
  it('parses money like the sheet', () => {
    expect(money('$1,500.00')).toBe(1500);
    expect(money('-27')).toBe(-27);
    expect(money('n/a')).toBe(0);
    expect(toCents(36.99)).toBe(3699);
  });
  it('reads a percent unless the text holds a dollar sign', () => {
    expect(pct('40%')).toBe(40);
    expect(pct('FE 40 / BE 20')).toBe(40);
    expect(pct('$2 per lead')).toBeNull();
    expect(pct('')).toBeNull();
  });
  it('reads an EPL rate only for EPL or per lead terms', () => {
    expect(eplRate('EPL', '$2')).toBe(2);
    expect(eplRate('$1.50 per lead', '')).toBe(1.5);
    expect(eplRate('FE 40 / BE 20', '40%')).toBeNull();
  });
});

describe('utmParts', () => {
  it('splits combined utm values', () => {
    expect(utmParts('healtse_5dc_w,getresponse')).toEqual(['healtse_5dc_w', 'getresponse']);
    expect(utmParts('a; b|c  d')).toEqual(['a', 'b', 'c', 'd']);
    expect(utmParts(null)).toEqual([]);
  });
});
