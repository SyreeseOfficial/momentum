import { parseDateWords } from '../src/logic/dateWords';

const NOW = new Date(2026, 11, 16, 10, 0); // Wed 2026-12-16, 10:00
const p = (t: string) => parseDateWords(t, NOW);

test('strips a trailing date word', () => {
  expect(p('buy milk tomorrow')).toEqual({ text: 'buy milk', date: '2026-12-17', time: null });
  expect(p('buy milk Today')).toEqual({ text: 'buy milk', date: '2026-12-16', time: null });
});

test('weekday means the next one, never today', () => {
  expect(p('gym fri').date).toBe('2026-12-18');
  expect(p('gym wed').date).toBe('2026-12-23');
  expect(p('gym Sunday').date).toBe('2026-12-20');
});

test('times', () => {
  expect(p('call mom 3pm')).toEqual({ text: 'call mom', date: null, time: '15:00' });
  expect(p('call mom 3 pm').time).toBe('15:00');
  expect(p('call mom 3:30pm').time).toBe('15:30');
  expect(p('x 12am').time).toBe('00:00');
  expect(p('x 12pm').time).toBe('12:00');
  expect(p('x 15:45').time).toBe('15:45');
  expect(p('x 09:30').time).toBe('09:30');
});

test('date and time together, either order, with at/on dropped', () => {
  expect(p('dentist fri 3pm')).toEqual({ text: 'dentist', date: '2026-12-18', time: '15:00' });
  expect(p('dentist 3pm fri')).toEqual({ text: 'dentist', date: '2026-12-18', time: '15:00' });
  expect(p('meet at 3pm tomorrow')).toEqual({ text: 'meet', date: '2026-12-17', time: '15:00' });
  expect(p('gym on fri').text).toBe('gym');
});

test('leaves ordinary text alone', () => {
  for (const t of ['buy 3 apples', 'meet at 3:30', 'read chapter 13', 'tomorrow', 'at 3pm', 'friday', 'a 13pm', 'x 25:00', 'x 0pm'])
    expect(p(t)).toEqual({ text: t, date: null, time: null });
});

test('only the end counts', () => {
  expect(p('friday dinner').date).toBeNull();
  expect(p('plan tomorrow dinner').date).toBeNull();
});

test('keeps inner spacing', () => {
  expect(p('a  b   fri').text).toBe('a  b');
});

test('durations set a reminder that far out', () => {
  const at = (t: string) => p(t); // NOW = 10:00:00
  expect(at('call mom 30m')).toEqual({ text: 'call mom', date: '2026-12-16', time: '10:30' });
  expect(at('call mom 1h')).toEqual({ text: 'call mom', date: '2026-12-16', time: '11:00' });
  expect(at('call mom 1h30m').time).toBe('11:30');
  expect(at('call mom 90min').time).toBe('11:30');
  expect(at('call mom in 2hrs')).toEqual({ text: 'call mom', date: '2026-12-16', time: '12:00' });
  expect(at('x 15M').time).toBe('10:15');
});

test('durations round up to the next minute and can cross midnight', () => {
  expect(parseDateWords('x 30m', new Date(2026, 11, 16, 10, 0, 20)).time).toBe('10:31');
  expect(parseDateWords('x 2h', new Date(2026, 11, 16, 23, 0))).toEqual({ text: 'x', date: '2026-12-17', time: '01:00' });
});

test('a duration never mixes with other words and needs text before it', () => {
  expect(p('30m')).toEqual({ text: '30m', date: null, time: null });
  expect(p('in 30m').date).toBeNull();
  expect(p('read 30m fri')).toEqual({ text: 'read 30m', date: '2026-12-18', time: null });
  expect(p('read fri 30m')).toEqual({ text: 'read fri', date: '2026-12-16', time: '10:30' });
  expect(p('gym 0m').time).toBeNull();
  expect(p('x 3x').time).toBeNull();
});
