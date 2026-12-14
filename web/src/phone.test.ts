import { expect, it } from 'vitest';
import { toE164 } from './phone.ts';

it('normaliza celular brasileiro', () => {
  expect(toE164('(65) 99999-0001')).toBe('+5565999990001');
  expect(toE164('65999990001')).toBe('+5565999990001');
  expect(toE164('+55 65 99999-0001')).toBe('+5565999990001');
  expect(toE164('5565999990001')).toBe('+5565999990001');
});

it('recusa fixo, DDD inválido e tamanho errado', () => {
  expect(toE164('(65) 3222-0001')).toBeNull();
  expect(toE164('(05) 99999-0001')).toBeNull();
  expect(toE164('9999-0001')).toBeNull();
  expect(toE164('')).toBeNull();
});
