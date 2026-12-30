import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../data/initialState';
import { getTodayColombo, parseERPState } from '../services/erpService';

describe('clean workspace', () => {
  it('starts with no business records', () => {
    const { settings, inventoryBuckets, version, ...lists } = createEmptyState();
    for (const list of Object.values(lists)) expect(list).toEqual([]);
    expect(inventoryBuckets.distributorStock).toEqual({});
    expect(settings.businessName).toBe('Dilan Bake House');
    expect(version).toBe(2);
  });

  it('keeps business settings when data is cleared', () => {
    expect(createEmptyState({ phone: '077', language: 'si' }).settings).toMatchObject({ phone: '077', language: 'si' });
  });

  it('restores its own backup and rejects other files', () => {
    const state = createEmptyState();
    expect(parseERPState(JSON.stringify(state))).toEqual(state);
    expect(parseERPState('{"products":[]}')).toBeNull();
    expect(parseERPState('not json')).toBeNull();
  });

  it('uses the real calendar date', () => {
    expect(getTodayColombo()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getTodayColombo(1) > getTodayColombo()).toBe(true);
  });
});
