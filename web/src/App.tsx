import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { type FormEvent, useEffect, useState } from 'react';
import { api, type Me } from './api.ts';
import { auth } from './firebase.ts';
import { Login } from './Login.tsx';

export function App() {
  // undefined = Firebase ainda restaurando a sessão
  const [user, setUser] = useState<User | null>();
  const [me, setMe] = useState<Me>();
  const [error, setError] = useState('');

  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        setUser(next);
        setMe(undefined);
        if (next)
          api<Me>('/me')
            .then(setMe)
            .catch((e: Error) => setError(e.message));
      }),
    [],
  );

  if (user === undefined || (user && !me && !error)) return <main className="center">…</main>;
  if (!user) return <Login />;
  if (!me) return <Screen title="Ops">{error}</Screen>;
  if (!me.name) return <Onboarding onDone={setMe} />;

  return (
    <Screen title={`Olá, ${me.name}`}>
      <p className="muted">{me.phone}</p>
      <button type="button" className="secondary" onClick={() => signOut(auth)}>
        Sair
      </button>
    </Screen>
  );
}

function Onboarding({ onDone }: { onDone: (me: Me) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onDone(await api<Me>('/me', { method: 'PATCH', body: { name } }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen title="Como podemos te chamar?">
      <form onSubmit={submit}>
        <label>
          Seu nome
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={busy}>
          Continuar
        </button>
      </form>
    </Screen>
  );
}

export function Screen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main>
      <p className="brand">Mão a Obra</p>
      <h1>{title}</h1>
      {children}
    </main>
  );
}
