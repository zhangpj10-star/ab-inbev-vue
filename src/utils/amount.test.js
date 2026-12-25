import assert from 'node:assert/strict'
import test from 'node:test'

import { sanitizeAmountInput } from './amount.js'

test('sanitizeAmountInput：只留数字与小数点', () => {
  assert.equal(sanitizeAmountInput('1,000'), '1000')
  assert.equal(sanitizeAmountInput('₱ 200.50'), '200.50')
  assert.equal(sanitizeAmountInput('abc12x'), '12')
  assert.equal(sanitizeAmountInput(''), '')
  assert.equal(sanitizeAmountInput(null), '')
})

test('sanitizeAmountInput：只留一个小数点、最多两位小数', () => {
  assert.equal(sanitizeAmountInput('1.2.3'), '1.23')
  assert.equal(sanitizeAmountInput('100.456'), '100.45')
  assert.equal(sanitizeAmountInput('.5'), '.5')
  assert.equal(sanitizeAmountInput('10.'), '10.')
})
