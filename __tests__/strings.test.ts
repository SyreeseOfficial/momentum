import { s } from '../src/strings';

test('messages match the spec', () => {
  expect(s.added('Inbox')).toBe('Added to Inbox');
  expect(s.deleted(1)).toBe('Deleted 1 todo');
  expect(s.moved(4, 'Work')).toBe('Moved 4 todos to Work');
  expect(s.cleared(5)).toBe('Cleared 5 completed todos');
  expect(s.label.deleteN(3)).toBe('Delete 3 todos');
  expect(s.removedCategory('Work', 3)).toBe('Removed Work. Moved 3 todos to Inbox.');
});
