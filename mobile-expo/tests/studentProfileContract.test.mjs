import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStudentProfileApi, experienceDraftsToProfile, experienceToDrafts, parseEducationDate, parseGraduationYear, prepareSkillReplacement, profileToDraft, saveSkillSelection, selectedProfileSkill } from '../api/studentProfile.ts';

test('profile operations use Web paths, authorization and optimistic version', async () => {
  const calls = [];
  const api = createStudentProfileApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await api.get('access');
  await api.create('access', { fullName: 'Example' });
  await api.update('access', 3, { fullName: 'Example' });
  await api.replaceSkills('access', 4, [{ skillId: 'skill-id', level: 2 }]);
  await api.catalog('C++');
  assert.deepEqual(calls, [
    { path: '/students/me/profile', options: { accessToken: 'access' } },
    { path: '/students/me/profile', options: { method: 'POST', accessToken: 'access', body: { fullName: 'Example' } } },
    { path: '/students/me/profile', options: { method: 'PATCH', accessToken: 'access', body: { fullName: 'Example', expectedVersion: 3 } } },
    { path: '/students/me/skills', options: { method: 'PUT', accessToken: 'access', body: { expectedVersion: 4, skills: [{ skillId: 'skill-id', level: 2 }] } } },
    { path: '/skills?search=C%2B%2B&page=1&limit=100', options: undefined },
  ]);
});

test('profile mapping uses existing fields and does not invent missing values', () => {
  const result = profileToDraft({ fullName: 'An', education: [{ institution: 'University', fieldOfStudy: null }], graduationYear: null, location: null, skills: [{ name: 'Python' }] }, 'an@example.com');
  assert.deepEqual(result, { values: { name: 'An', email: 'an@example.com', school: 'University', expItems: '[]' }, skills: ['Python'] });
});

test('experience entries map to the Web profile contract and back without losing activity details', () => {
  const profileExperience = experienceDraftsToProfile([{
    id: 'local-1', title: 'Career club project', role: 'Team lead', org: 'University club',
    time: '09/2024 - Hiện tại', description: 'Coordinated a student project.',
  }]);
  assert.deepEqual(profileExperience, [{
    employer: 'University club', title: 'Team lead', startDate: '2024-09-01', endDate: null,
    description: 'Hoạt động: Career club project\nCoordinated a student project.',
  }]);
  assert.deepEqual(experienceToDrafts(profileExperience), [{
    id: 'experience-0', title: 'Career club project', role: 'Team lead', org: 'University club',
    time: '09/2024 - Hiện tại', description: 'Coordinated a student project.',
    original: profileExperience[0],
  }]);
});

test('adding or removing another experience preserves existing Web entries exactly', () => {
  const existing = [
    { employer: 'Club', title: 'Lead', startDate: '2022-09-17', endDate: '2023-08-29', description: null },
    { employer: 'Company', title: 'Intern', startDate: '2024-03-14', endDate: null, description: 'Existing Web description' },
  ];
  const drafts = experienceToDrafts(existing);
  const added = { id: 'new', title: 'Project', role: 'Developer', org: 'Club', time: '09/2024 - Hiện tại', description: '' };
  assert.deepEqual(experienceDraftsToProfile([...drafts, added]).slice(0, 2), existing);
  assert.deepEqual(experienceDraftsToProfile([drafts[1]]), [existing[1]]);
});

test('experience validation rejects missing Web-required fields and invalid periods', () => {
  assert.throws(() => experienceDraftsToProfile([{ id: '1', title: 'Project', role: 'Lead', org: '', time: '09/2024 - 12/2024', description: '' }]), /đơn vị/);
  assert.throws(() => experienceDraftsToProfile([{ id: '1', title: 'Project', role: 'Lead', org: 'Club', time: '13/2024 - 12/2024', description: '' }]), /tháng\/năm/);
  assert.throws(() => experienceDraftsToProfile([{ id: '1', title: 'Project', role: 'Lead', org: 'Club', time: '09/2024 - 08/2024', description: '' }]), /kết thúc phải sau/);
});

test('existing selected skills retain their Web proficiency level when replacing the list', () => {
  assert.deepEqual(selectedProfileSkill({ skillId: 'skill-1', name: 'Python', level: 4, source: 'CV' }), { skillId: 'skill-1', level: 4 });
  assert.deepEqual(selectedProfileSkill({ skillId: 'skill-2', name: 'Git', level: null, source: 'MANUAL' }), { skillId: 'skill-2', level: null });
});

test('unchanged skill selection does not need a catalog lookup or replacement', async () => {
  const current = [{ skillId: '1', name: 'Python', level: 4, source: 'CV' }, { skillId: '2', name: 'Git', level: null, source: 'MANUAL' }];
  const result = await prepareSkillReplacement([' git ', 'PYTHON'], current, async () => { throw new Error('must not query'); });
  assert.equal(result.unchanged, true);
  assert.deepEqual(result.changedSources, []);
});

test('changed skill selection identifies retained non-manual sources and preserves levels', async () => {
  const current = [{ skillId: '1', name: 'Python', level: 4, source: 'CV' }, { skillId: '2', name: 'Git', level: null, source: 'MANUAL' }];
  const result = await prepareSkillReplacement(['Python', 'TypeScript'], current, async () => [{ id: '3', name: 'TypeScript', normalizedName: 'typescript' }]);
  assert.equal(result.unchanged, false);
  assert.deepEqual(result.skills, [{ skillId: '1', level: 4 }, { skillId: '3' }]);
  assert.deepEqual(result.changedSources, [current[0]]);
});

test('saving unchanged or cancelled skills never calls the replace endpoint', async () => {
  const profile = { version: 7, skills: [{ skillId: '1', name: 'Python', level: 4, source: 'CV' }] };
  const catalog = async () => [{ id: '2', name: 'Git', normalizedName: 'git' }];
  let calls = 0;
  const replace = async () => { calls++; return profile; };
  assert.equal(await saveSkillSelection(['Python'], profile, catalog, async () => { throw new Error('unexpected confirmation'); }, replace), profile);
  const draft = ['Python', 'Git'];
  await assert.rejects(saveSkillSelection(draft, profile, catalog, async sources => {
    assert.deepEqual(sources, profile.skills);
    return false;
  }, replace), /Đã hủy lưu/);
  assert.equal(calls, 0);
  assert.deepEqual(draft, ['Python', 'Git']);
  await saveSkillSelection(draft, profile, catalog, async () => true, async (version, skills) => {
    calls++;
    assert.equal(version, 7);
    assert.deepEqual(skills, [{ skillId: '1', level: 4 }, { skillId: '2' }]);
    return profile;
  });
  assert.equal(calls, 1);
});

test('profile form dates map to Web DTO dates without guessing invalid months', () => {
  assert.equal(parseGraduationYear('2021 - 2025'), 2025);
  assert.equal(parseGraduationYear('not set'), null);
  assert.equal(parseEducationDate('09/2024'), '2024-09-01');
  assert.equal(parseEducationDate('2024-9'), '2024-09-01');
  assert.equal(parseEducationDate('13/2024'), null);
});
