import { afterEach, expect, test, vi } from 'vitest';
import { crearUuid } from '../utils/uuid';

afterEach(() => vi.unstubAllGlobals());

test('usa randomUUID cuando el navegador lo ofrece', () => {
  const uuid = '13122a47-6af4-4947-a37e-cf394cb33bed';
  const randomUUID = vi.fn(() => uuid);
  vi.stubGlobal('crypto', { randomUUID });
  expect(crearUuid()).toBe(uuid);
  expect(randomUUID).toHaveBeenCalledOnce();
});

test('genera UUID v4 validos y distintos sin randomUUID', () => {
  const cryptoOriginal = globalThis.crypto;
  vi.stubGlobal('crypto', { getRandomValues: cryptoOriginal.getRandomValues.bind(cryptoOriginal) });
  const ids = Array.from({ length: 100 }, crearUuid);
  expect(ids.every(id => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id))).toBe(true);
  expect(new Set(ids).size).toBe(ids.length);
});
