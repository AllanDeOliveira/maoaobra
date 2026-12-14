import { auth } from './firebase.ts';

export type Me = { id: string; name: string; phone: string; role: 'customer' | 'pro' | 'admin' };

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}) {
  // getIdToken renova o token sozinho quando está para expirar
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(`/api${path}`, {
    method: init.method ?? 'GET',
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(init.body !== undefined && { 'content-type': 'application/json' }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? 'Algo deu errado. Tente novamente.');
  return data as T;
}
