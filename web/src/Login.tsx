import { type ConfirmationResult, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { type FormEvent, useState } from 'react';
import { Screen } from './App.tsx';
import { auth } from './firebase.ts';
import { toE164 } from './phone.ts';

const messages: Record<string, string> = {
  'auth/invalid-verification-code': 'Código incorreto. Confira o SMS.',
  'auth/code-expired': 'O código expirou. Peça outro.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.',
  'auth/invalid-phone-number': 'Número inválido.',
};
const toMessage = (e: unknown) =>
  messages[(e as { code?: string }).code ?? ''] ?? 'Não foi possível entrar. Tente novamente.';

let verifier: RecaptchaVerifier | undefined;

export function Login() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function sendCode(event: FormEvent) {
    event.preventDefault();
    const e164 = toE164(phone);
    if (!e164) return setError('Informe um celular com DDD, ex.: (65) 99999-0000');
    run(async () => {
      // reCAPTCHA invisível exigido pelo Firebase contra abuso de SMS
      verifier ??= new RecaptchaVerifier(auth, 'recaptcha', { size: 'invisible' });
      setConfirmation(await signInWithPhoneNumber(auth, e164, verifier));
    });
  }

  function verify(event: FormEvent) {
    event.preventDefault();
    // Sucesso dispara onAuthStateChanged no App, que troca de tela
    run(async () => {
      await confirmation?.confirm(code);
    });
  }

  return (
    <Screen title={confirmation ? 'Digite o código' : 'Entre com seu celular'}>
      {confirmation ? (
        <form onSubmit={verify}>
          <label>
            Código enviado por SMS para {phone}
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={busy || code.length !== 6}>
            Entrar
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setConfirmation(undefined);
              setCode('');
            }}
          >
            Trocar número
          </button>
        </form>
      ) : (
        <form onSubmit={sendCode}>
          <label>
            Celular
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              autoComplete="tel-national"
              placeholder="(65) 99999-0000"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={busy}>
            Receber código
          </button>
        </form>
      )}
      <div id="recaptcha" />
    </Screen>
  );
}
