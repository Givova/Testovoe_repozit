import { nextRetryDelay, readNumber } from './retry';

describe('retry helpers', () => {
  it('calculates a linear retry delay', () => {
    expect(nextRetryDelay(5000, 3)).toBe(15000);
  });

  it('falls back when number is missing or invalid', () => {
    expect(readNumber(undefined, 3)).toBe(3);
    expect(readNumber('abc', 3)).toBe(3);
    expect(readNumber('7', 3)).toBe(7);
  });
});
