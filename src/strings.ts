// ALL user-facing text, word for word from SPEC.md.
export const s = {
  appName: 'Momentum',
  empty: {
    page: 'Nothing here. Suspicious. Tap + and give yourself a job.',
    all: 'Zero todos anywhere. Bold. Tap + to ruin that.',
    today: 'Today is suspiciously empty. Tap + and fix that.',
    allDone: 'All done. Look at you. Tap + if you miss the chaos.',
    noCategories: 'No categories yet. Inbox is doing all the work. Tap New category.',
  },
  helper: {
    placeholder: 'What needs doing? Enter saves it.',
    pickDate: 'Pick a date first',
    autoDelete: 'Deletes completed todos after this many days',
  },
  added: (cat: string) => `Added to ${cat}`,
  deleted: (n: number) => `Deleted ${n} ${n === 1 ? 'todo' : 'todos'}`,
  moved: (n: number, cat: string) => `Moved ${n} ${n === 1 ? 'todo' : 'todos'} to ${cat}`,
  cleared: (n: number) => `Cleared ${n} completed ${n === 1 ? 'todo' : 'todos'}`,
  removedCategory: (name: string, n: number) =>
    `Removed ${name}. Moved ${n} ${n === 1 ? 'todo' : 'todos'} to Inbox.`,
  removeAsk: (name: string, n: number) =>
    n === 0 ? `Remove ${name}?` : `Remove ${name}? ${n} ${n === 1 ? 'todo' : 'todos'} will move to Inbox.`,
  categoryError: {
    empty: 'Give it a name.',
    long: 'Max 20 characters.',
    reserved: 'That name is taken.',
    duplicate: 'You already have that one.',
  },
  label: {
    addTodo: 'Add todo',
    discardTodo: 'Discard todo',
    keepTyping: 'Keep typing',
    removeCategory: 'Remove category',
    newCategory: 'New category',
    manageCategories: 'Manage categories',
    saveCategory: 'Save category',
    cancel: 'Cancel',
    undo: 'Undo',
    today: 'Today',
    tomorrow: 'Tomorrow',
    pickDate: 'Pick a date',
    clearDate: 'Clear date',
    pickTime: 'Pick a time',
    clearTime: 'Clear time',
    important: 'Mark important',
  },
};
