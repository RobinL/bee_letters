import assert from 'node:assert/strict';
import { years, nextProblem, correct, savedMaths } from './problems.js';

assert.equal(years.length, 7);
for (const year of years) {
    let previous;
    for (let i = 0; i < 100; i++) {
        const problem = nextProblem(year, previous);
        assert.ok(problem.expression);
        assert.match(problem.answer, /^\d+(\.\d+)?$/);
        assert.ok(problem.answer.length <= 10);
        assert.ok(correct(problem, problem.answer));
        previous = problem.expression;
    }
}
const choices = [
    { expression: '1 + 2', formattedAnswer: '3' },
    { expression: 'Which is bigger?', formattedAnswer: '1/2' },
    { expression: '1/4 = ?', formattedAnswer: '0.25' }
];
const next = nextProblem('year4', '1 + 2', () => choices.shift());
assert.equal(next.expression, '1/4 = ?');
assert.ok(correct(next, '.25'));
assert.ok(correct(next, '0.250'));
for (const input of ['', '.', ' ', '1/4', '0.25.1', '2.5', '0.25001']) assert.ok(!correct(next, input));
assert.ok(!correct({ answer: '0' }, ''));
assert.ok(correct({ answer: '0' }, '0'));

const round = { map: 'garden', year: 'year4', total: 9, seed: 178, ending: 'pond',
    matches: [{ style: 'poppy', slot: 0 }], problem: next };
assert.deepEqual(savedMaths(JSON.stringify(round)), round);
for (const change of [{ year: 'unknown' }, { total: 5 }, { problem: {} }, { matches: [] }, { map: 'unknown' }]) {
    assert.equal(savedMaths(JSON.stringify({ ...round, ...change })), null);
}
