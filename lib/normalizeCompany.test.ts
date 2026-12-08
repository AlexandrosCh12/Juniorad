import { normalizeCompany } from './normalizeCompany';

describe('normalizeCompany', () => {
  test.each([
    ['  ACME   Ltd. ', 'acme'],
    ['Alpha A.E.', 'alpha'],
    ['Beta Ε.Π.Ε.', 'beta'],
    ['Café Solutions', 'cafe solutions'],
    ['Νέα Εταιρεία Α.Ε.', 'νεα εταιρεια'],
  ])('normalizes %s to %s', (name, expected) => {
    expect(normalizeCompany(name)).toBe(expected);
  });

  test.each([
    ['Acme Limited', 'acme'],
    ['Acme AE', 'acme'],
    ['Acme ΑΕ', 'acme'],
    ['Acme ΕΠΕ', 'acme'],
    ['Acme E.P.E.', 'acme'],
    ['Acme EPE', 'acme'],
    ['Acme Α.Ε.', 'acme'],
  ])('strips the trailing legal suffix in %s', (name, expected) => {
    expect(normalizeCompany(name)).toBe(expected);
  });

  test('strips more than one trailing suffix', () => {
    expect(normalizeCompany('Alpha A.E. Ltd.')).toBe('alpha');
    expect(normalizeCompany('Beta Ε.Π.Ε. Limited')).toBe('beta');
  });

  test('keeps a suffix that is not trailing', () => {
    expect(normalizeCompany('Ltd Acme')).toBe('ltd acme');
    expect(normalizeCompany('A.E. Alpha')).toBe('a e alpha');
    expect(normalizeCompany('Ε.Π.Ε. Beta')).toBe('ε π ε beta');
  });

  test('folds case, diacritics, punctuation, and repeated spaces', () => {
    expect(normalizeCompany('  ÁCMÉ---Solutions,  Ltd. ')).toBe('acme solutions');
    expect(normalizeCompany('Studio 54 Ltd.')).toBe('studio 54');
  });
});
