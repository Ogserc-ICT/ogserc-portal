import { expect, test } from '@playwright/test'

import { validateEffectiveTo, validateRates } from '../../src/lib/tariffs/validate'

// Checks on a tariff schedule as staff save it (FR-TAR-03, D-106).

test('a schedule needs rates, each customer category and band once', () => {
  expect(validateRates([])).toContain('at least one rate')
  expect(validateRates(undefined)).toContain('at least one rate')
  expect(validateRates([{ customerCategory: 1 }, { customerCategory: 2 }])).toBe(true)
  expect(validateRates([{ customerCategory: 1, band: 'Band A' }, { customerCategory: 1, band: 'Band B' }])).toBe(true)
  // The same pair twice, however the band is typed, or with the category as a populated object.
  expect(validateRates([{ customerCategory: 1, band: 'Band A' }, { customerCategory: { id: 1 }, band: ' band a ' }])).toContain('Rate 2')
  expect(validateRates([{ customerCategory: 1 }, { customerCategory: 1, band: '' }])).toContain('Rate 2')
})

test('the end date is optional and never before the start date', () => {
  expect(validateEffectiveTo(null, '2026-01-01T00:00:00.000Z')).toBe(true)
  expect(validateEffectiveTo('2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe(true)
  expect(validateEffectiveTo('2026-06-30T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe(true)
  expect(validateEffectiveTo('2025-12-31T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toContain('on or after')
})
