import test from 'node:test';
import assert from 'node:assert/strict';
import { profileOptions, profileQuestion, profileNotes, needsStudyChoice } from '../frontend/route/optional-answers';

test('optional answers preserve existing IDs, distinguish unknown from none and translate', () => {
  for (const lang of ['ru', 'en', 'jp'] as const) {
    const experience = profileOptions('experience', lang, [['none', '0'], ['up2', 'old'], ['3plus', '3+']])!;
    assert.deepEqual(experience.map(([id]) => id), ['none', 'up2', '3plus', 'unknown']);
    assert.ok(experience[1]?.[1] !== 'old');
    for (const field of ['age', 'education', 'experience', 'companions', 'travelStyle']) {
      assert.ok(profileOptions(field, lang, [])?.length);
      assert.ok(profileQuestion(field, lang)?.every(Boolean));
    }
    assert.ok(profileNotes({ goal: 'work', education: 'unknown', experience: 'unknown', companions: 'unknown' }, lang).length === 3);
  }
  assert.equal(needsStudyChoice({ goal: 'study', education: 'other', studyTarget: 'undecided' }, false), true);
  assert.equal(needsStudyChoice({ goal: 'study', education: 'bachelor', studyTarget: 'undecided' }, false), false);
  assert.equal(needsStudyChoice({ goal: 'study', education: 'unknown', studyTarget: 'university' }, false), false);
  assert.equal(needsStudyChoice({ goal: 'study', education: 'unknown' }, true), false);
});
