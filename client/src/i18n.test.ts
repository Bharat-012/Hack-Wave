import { describe, expect, it } from 'vitest';
import en from './i18n/locales/en.json';
import hi from './i18n/locales/hi.json';

describe('PatchMyCity Client i18n Localization Integrity', () => {
  it('loads English translation bundle with required top-level sections', () => {
    expect(en).toHaveProperty('nav');
    expect(en).toHaveProperty('hero');
    expect(en).toHaveProperty('stats');
    expect(en).toHaveProperty('report_flow');
    expect(en).toHaveProperty('quests');
    expect(en).toHaveProperty('categories');
    expect(en).toHaveProperty('severities');
    expect(en).toHaveProperty('statuses');
  });

  it('loads Hindi translation bundle with matching top-level sections', () => {
    expect(hi).toHaveProperty('nav');
    expect(hi).toHaveProperty('hero');
    expect(hi).toHaveProperty('stats');
    expect(hi).toHaveProperty('report_flow');
    expect(hi).toHaveProperty('quests');
    expect(hi).toHaveProperty('categories');
    expect(hi).toHaveProperty('severities');
    expect(hi).toHaveProperty('statuses');
  });

  it('verifies all category translations exist in both English and Hindi', () => {
    const requiredCategories = [
      'roads_potholes',
      'streetlights_electricity',
      'sanitation_garbage',
      'water_drainage',
      'parks_public_spaces',
      'other',
    ];

    for (const cat of requiredCategories) {
      expect((en.categories as any)[cat]).toBeDefined();
      expect((hi.categories as any)[cat]).toBeDefined();
    }
  });

  it('verifies all report lifecycle status labels exist in both English and Hindi', () => {
    const statuses = [
      'submitted',
      'under_review',
      'verified',
      'in_progress',
      'awaiting_resolution_verification',
      'resolved',
      'reopened',
      'rejected',
    ];

    for (const st of statuses) {
      expect((en.statuses as any)[st]).toBeDefined();
      expect((hi.statuses as any)[st]).toBeDefined();
    }
  });

  it('verifies all severities exist in both English and Hindi', () => {
    const severities = ['low', 'medium', 'high', 'critical'];
    for (const sev of severities) {
      expect((en.severities as any)[sev]).toBeDefined();
      expect((hi.severities as any)[sev]).toBeDefined();
    }
  });
});
