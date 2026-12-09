export type SkillRequirement = {
  skillId: string;
  isRequired: boolean;
  importance: number;
  skill: { name: string };
};

export function compareSkills<T extends SkillRequirement>(
  requirements: T[],
  skills: { skillId: string; proficiency: string }[],
) {
  const knownSkills = new Map(skills.map((skill) => [skill.skillId, skill]));
  const matched = requirements.filter((skill) =>
    knownSkills.has(skill.skillId),
  );
  const missing = skills.length
    ? requirements.filter((skill) => !knownSkills.has(skill.skillId))
    : [];
  const weight = (skill: T) =>
    Math.max(1, skill.importance) * (skill.isRequired ? 2 : 1);
  const denominator = requirements.reduce(
    (sum, skill) => sum + weight(skill),
    0,
  );
  const skillScore =
    skills.length && denominator
      ? Math.round(
          (matched.reduce((sum, skill) => sum + weight(skill), 0) * 10000) /
            denominator,
        ) / 100
      : null;
  const describe = (skill: T) => ({
    id: skill.skillId,
    name: skill.skill.name,
    required: skill.isRequired,
    importance: skill.importance,
    declaredProficiency: knownSkills.get(skill.skillId)?.proficiency ?? null,
  });
  return { knownSkills, matched, missing, denominator, skillScore, describe };
}
