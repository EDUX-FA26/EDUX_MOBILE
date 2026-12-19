import { test, expect, jest } from '@jest/globals';
import api from '../../config/api';
import { StudentVersions } from './studentVersions';
import { StudentActions } from './studentActions';
import { LearningApi, FlashcardApi } from './learning.service';
import { identifiedRows } from '../../utils/identifiedRows';

jest.mock('../../config/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(async () => ({ data: { data: { versions: [], file_diff_details: [] } } })),
    patch: jest.fn(async () => ({ data: {} })),
    post: jest.fn(async () => ({ data: {} })),
  },
}));

test('day routes use unique planDayId values', () => {
  const days = [{ planDayId: 'a' }, { planDayId: 'b' }, {}, { planDayId: 'a' }];
  expect(identifiedRows(days, 'planDayId').map(d => d.id)).toEqual(['a','b']);
});

test('versions and comparison keep the school and base/target order', async () => {
  expect(await StudentVersions.list('assignment')).toEqual([]);
  expect(api.get).toHaveBeenCalledWith('/versions/assignment/assignment/my', { schoolScoped: true });
  await StudentVersions.compare('old','new');
  expect(api.get).toHaveBeenCalledWith('/versions/diff', { schoolScoped: true, params: { baseId:'old', targetId:'new' } });
  await StudentVersions.activate('new');
  expect(api.patch).toHaveBeenCalledWith('/versions/new/activate', {}, { schoolScoped:true });
});

test('student tasks and learning activity are scoped to school', async () => {
  await StudentActions.getTodo('task');
  expect(api.get).toHaveBeenCalledWith('/todos/task', { schoolScoped:true });
  await LearningApi.getActivityHistory({ subjectId:'subject', page:2 });
  expect(api.get).toHaveBeenCalledWith('/learning/activity', { schoolScoped:true, params:{subjectId:'subject', page:2} });
});

test('create by deck, read by test ID', async () => {
  await FlashcardApi.createTest('deck');
  await FlashcardApi.getTest('test');
  expect(api.post).toHaveBeenCalledWith('/flashcards/decks/deck/tests', {}, {schoolScoped:true});
  expect(api.get).toHaveBeenCalledWith('/flashcards/tests/test', {schoolScoped:true});
});

