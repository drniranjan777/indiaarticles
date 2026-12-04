import { checkTranslation } from './translation-check';

describe('checkTranslation', () => {
  it('passes when numbers and quotes are preserved', () => {
    const source = {
      headline: 'Budget raised by 500 crore',
      summary: 'Officials said "a historic step".',
      body: 'The figure of 500 crore was confirmed. "A historic step", they said.',
    };
    const target = {
      headline: '[hi] Budget raised by 500 crore',
      summary: '[hi] Officials said "a historic step".',
      body: '[hi] The figure of 500 crore. "A historic step", they said.',
    };
    expect(checkTranslation(source, target).valid).toBe(true);
  });

  it('fails when a number is dropped or changed', () => {
    const source = { headline: 'Up by 500 crore', summary: '', body: 'exactly 500 crore' };
    const target = { headline: 'Up by 999 crore', summary: '', body: 'exactly 999 crore' };
    const result = checkTranslation(source, target);
    expect(result.valid).toBe(false);
    expect(result.issues).toContainEqual({ kind: 'number', value: '500' });
  });

  it('fails when a quotation is dropped', () => {
    const source = { headline: 'X', summary: '', body: 'He said "no comment" today.' };
    const target = { headline: 'X', summary: '', body: 'He declined to comment today.' };
    const result = checkTranslation(source, target);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.kind === 'quote')).toBe(true);
  });
});
