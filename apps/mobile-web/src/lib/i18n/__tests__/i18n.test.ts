import { describe, expect, it } from 'vitest';

import { translate, translateKnownName, translateTerm } from '../index';

describe('translate', () => {
  it('fills placeholders', () => {
    expect(translate('en', 'nutrition.confidence', { pct: 80 })).toBe('80% confidence');
    expect(translate('fr', 'nutrition.confidence', { pct: 80 })).toBe('80 % de confiance');
  });

  it('uses the _one variant for a count of 1', () => {
    expect(translate('en', 'library.count', { count: 1 })).toBe('1 exercise');
    expect(translate('en', 'library.count', { count: 3 })).toBe('3 exercises');
    expect(translate('ar', 'library.count', { count: 1 })).toBe('تمرين واحد');
  });

  it('leaves unknown placeholders untouched', () => {
    expect(translate('en', 'profile.years', {})).toBe('{age} years');
  });
});

describe('translateKnownName', () => {
  it('translates built-in program, day and goal names', () => {
    expect(translateKnownName('fr', 'Push Day A')).toBe('Jour Push A');
    expect(translateKnownName('ar', 'Upper / Lower')).toBe('الجزء العلوي / السفلي');
    expect(translateKnownName('fr', 'Day 3')).toBe('Jour 3');
  });

  it('leaves user-typed names alone', () => {
    expect(translateKnownName('fr', 'My cool split')).toBe('My cool split');
    expect(translateKnownName('en', 'Push Day A')).toBe('Push Day A');
  });
});

describe('translateTerm', () => {
  it('translates catalog terms case-insensitively', () => {
    expect(translateTerm('fr', 'muscle', 'lower back')).toBe('Lombaires');
    expect(translateTerm('ar', 'equipment', 'Barbell')).toBe('الباربل');
    expect(translateTerm('en', 'level', 'beginner')).toBe('Beginner');
  });

  it('falls back to the raw value when unknown', () => {
    expect(translateTerm('fr', 'muscle', 'soleus')).toBe('soleus');
  });
});
