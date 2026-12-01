import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateBookSummary } from './summary.js'

test('calculates book counts by status', () => {
  const result = calculateBookSummary([
    { status: 'read' },
    { status: 'read' },
    { status: 'reading' },
    { status: 'planned' },
  ])

  assert.deepEqual(result, {
    read: 2,
    reading: 1,
    planned: 1,
  })
})

test('returns zero counts for an empty list', () => {
  const result = calculateBookSummary([])

  assert.deepEqual(result, {
    read: 0,
    reading: 0,
    planned: 0,
  })
})