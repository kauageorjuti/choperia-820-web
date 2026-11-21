'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, updateProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function errorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  switch (code) {
    case 'auth/email-already-in-use': return 'Este e-mail já tem uma conta. Entre ou recupere sua senha.';
    case 'auth/weak-password': return 'Use uma senha com pelo menos 6 caracteres.';
    case 'auth/invalid-email': return 'Confira o endereço de e-mail.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Confira seu e-mail e sua senha.';
    case 'auth/popup-closed-by-user': return 'A janela do Google foi fechada. Tente novamente.';
    case 'auth/popup-blocked': return 'Permita a abertura da janela do Google no navegador.';
    case 'auth/too-many-requests': return 'Muitas tentativas. Aguarde um pouco e tente novamente.';
    case 'auth/operation-not-allowed': return 'Esta forma de acesso ainda precisa ser ativada no Firebase.';
    case 'auth/unauthorized-domain': return 'O endereço deste site precisa ser autorizado no Firebase.';
    case 'auth/account-exists-with-different-credential': return 'Este e-mail já usa outra forma de acesso. Entre com ela.';
    default: return 'Não foi possível concluir. Confira sua conexão e tente novamente.';
  }
}

export default function EmailLogin() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function enterPanel(user: User) {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + await user.getIdToken() },
    });
    if (!response.ok) throw new Error('Não foi possível autorizar a conta.');
    const token = await user.getIdTokenResult(true);
    if (token.claims.admin !== true) throw new Error('A conta ainda não recebeu acesso ao painel.');
    localStorage.setItem('admin_session', JSON.stringify({
      id: user.uid, name: user.displayName || user.email, role: 'admin',
    }));
    router.push('/admin/dashboard');
  }

  function changeMode(next: typeof mode) {
    setMode(next);
    setError('');
    setMessage('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email);
        setMessage('Se houver uma conta com este e-mail, você receberá as instruções para redefinir a senha. Confira também o spam.');
        return;
      }
      const password = String(form.get('password'));
      const credential = mode === 'register'
        ? await createUserWithEmailAndPassword(auth, email, password)
        : await signInWithEmailAndPassword(auth, email, password);
      if (mode === 'register') await updateProfile(credential.user, { displayName: String(form.get('name')).trim() });
      await enterPanel(credential.user);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function googleLogin() {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      await enterPanel(credential.user);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const inputClass = 'block w-full border border-[#dce2d9] rounded-lg p-3 mt-2 focus:outline-none focus:ring-2 focus:ring-[#193e32]';
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[#f7f8f5]">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white border border-[#dce2d9] p-8 flex flex-col gap-5 shadow-sm">
        <div>
          <Link href="/" className="font-bold text-[#193e32]">Choperia 820</Link>
          <h1 className="text-2xl font-bold text-[#193e32] mt-4">{mode === 'register' ? 'Crie sua conta' : mode === 'reset' ? 'Recupere sua senha' : 'Entre no painel'}</h1>
          <p className="text-sm text-gray-600 mt-2">{mode === 'register' ? 'Cadastre-se para acessar o painel administrativo.' : mode === 'reset' ? 'Informe o e-mail da sua conta.' : 'Use seu e-mail ou sua conta Google.'}</p>
        </div>
        {mode === 'register' && <label className="text-sm">Seu nome<input className={inputClass} name="name" autoComplete="name" maxLength={100} required disabled={loading} /></label>}
        <label className="text-sm">E-mail<input className={inputClass} name="email" type="email" autoComplete="username" required disabled={loading} /></label>
        {mode !== 'reset' && <label className="text-sm">Senha<input className={inputClass} name="password" type="password" minLength={6} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required disabled={loading} />{mode === 'register' && <span className="text-xs text-gray-500">Pelo menos 6 caracteres.</span>}</label>}
        {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
        {message && <p role="status" className="text-[#193e32] text-sm">{message}</p>}
        <button disabled={loading} className="bg-[#193e32] text-white p-3 rounded-lg font-bold disabled:opacity-60">{loading ? 'Aguarde…' : mode === 'register' ? 'Criar conta e entrar' : mode === 'reset' ? 'Enviar recuperação' : 'Entrar'}</button>
        {mode !== 'reset' && <button type="button" onClick={googleLogin} disabled={loading} className="border border-[#dce2d9] p-3 rounded-lg font-semibold text-[#193e32] disabled:opacity-60">Continuar com Google</button>}
        <div className="flex flex-col gap-3 text-sm text-[#193e32]">
          <button type="button" disabled={loading} className="underline" onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Ainda não tem conta? Cadastre-se' : 'Já tenho uma conta'}</button>
          {mode === 'login' && <button type="button" disabled={loading} className="underline" onClick={() => changeMode('reset')}>Esqueci minha senha</button>}
          <Link href="/admin" className="text-center underline">Usar perfil e PIN</Link>
        </div>
      </form>
    </main>
  );
}
