import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitByMatch } from './splitByMatch.ts';

test('puts matches at odd indexes, ignoring case', () => {
  assert.deepEqual(splitByMatch('Angular and angular', 'ANGULAR'), ['', 'Angular', ' and ', 'angular', '']);
});

test('treats regex characters as plain text', () => {
  assert.deepEqual(splitByMatch('the output() function', 'output('), ['the ', 'output(', ') function']);
  assert.deepEqual(splitByMatch('c++ and [x]', 'c++'), ['', 'c++', ' and [x]']);
  assert.deepEqual(splitByMatch('c++ and [x]', '['), ['c++ and ', '[', 'x]']);
});
