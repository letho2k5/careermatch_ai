import { compareSkills } from './skill-comparison.js';

describe('skill comparison shared by matching and skill gap', () => {
  const requirements = [
    { skillId: 'a', isRequired: true, importance: 1, skill: { name: 'A' } },
    { skillId: 'b', isRequired: false, importance: 1, skill: { name: 'B' } },
  ];
  it('distinguishes undeclared input from unmet requirements', () => {
    const noData = compareSkills(requirements, []);
    expect(noData.skillScore).toBeNull();
    expect(noData.missing).toEqual([]);
    const other = compareSkills(requirements, [
      { skillId: 'c', proficiency: 'BEGINNER' },
    ]);
    expect(other.skillScore).toBe(0);
    expect(other.missing).toHaveLength(2);
  });
  it('uses the same required-skill weights and reaches 100 for full coverage', () => {
    const partial = compareSkills(requirements, [
      { skillId: 'a', proficiency: 'BEGINNER' },
    ]);
    expect(partial.skillScore).toBe(66.67);
    expect(partial.describe(partial.matched[0]).declaredProficiency).toBe(
      'BEGINNER',
    );
    expect(partial.describe(partial.missing[0]).declaredProficiency).toBeNull();
    const full = compareSkills(requirements, [
      { skillId: 'a', proficiency: 'BEGINNER' },
      { skillId: 'b', proficiency: 'ADVANCED' },
    ]);
    expect(full.skillScore).toBe(100);
    expect(full.missing).toEqual([]);
    expect(
      compareSkills([], [{ skillId: 'a', proficiency: 'BEGINNER' }]).skillScore,
    ).toBeNull();
  });
});
