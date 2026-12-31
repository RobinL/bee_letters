import test from 'node:test';
import assert from 'node:assert/strict';
import { dropTarget } from './matching.js';

const flower = y => ({ x: 224, y });
const targets = [flower(146), flower(384), flower(622)];

test('an off-centre grab from a log can finish at the finger or the picture', () => {
    assert.equal(dropTarget(targets, 120, flower(254), flower(327)), targets[1]);
    assert.equal(dropTarget(targets, 120, flower(412), flower(487)), targets[1]);
    assert.equal(dropTarget(targets, 120, flower(50), flower(-24)), targets[0]);
    assert.equal(dropTarget(targets, 120, flower(514), flower(606)), targets[2]);
});

test('a miss outside the flower column never snaps to a letter', () => {
    assert.equal(dropTarget(targets, 120, { x: 453, y: 144 }, { x: 387, y: 177 }), undefined);
});

test('a direct touch beats a raised picture that strays towards a neighbouring shell', () => {
    const shells = targets.map(p => ({ ...p, radius: 95 }));
    assert.equal(dropTarget(shells, 120, flower(220), flower(290)), shells[1]);
    assert.equal(dropTarget(shells, 120, flower(230), flower(300)), shells[1]);
    assert.equal(dropTarget(shells, 120, flower(690), flower(760)), shells[2]);
});
