import { describe, expect, it } from 'vitest';
import { average, formatDuration, gradeFor } from './grades';

describe('grades', () => {
  it('maps percentages to grades', () => {
    expect([95, 85, 75, 65, 55, 10].map(gradeFor)).toEqual(['A+', 'A', 'B', 'C', 'D', 'F']);
  });

  it('formats durations', () => {
    expect(formatDuration(30)).toBe('30 sec');
    expect(formatDuration(1200)).toBe('20 min');
    expect(formatDuration(5400)).toBe('1 h 30 min');
  });

  it('averages an empty list as 0', () => {
    expect(average([])).toBe(0);
    expect(average([50, 75])).toBe(63);
  });
});
