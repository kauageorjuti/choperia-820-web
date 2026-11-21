import { adminAuth } from '@/lib/firebase-admin';

// O cadastro acadêmico concede acesso direto às contas de e-mail e Google.
export async function POST(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return Response.json({ error: 'Entre na sua conta.' }, { status: 401 });
  try {
    const identity = await adminAuth.verifyIdToken(token, true);
    if (!identity.email || !['password', 'google.com'].includes(identity.firebase.sign_in_provider)) {
      return Response.json({ error: 'Use uma conta de e-mail ou Google.' }, { status: 403 });
    }
    const user = await adminAuth.getUser(identity.uid);
    if (user.customClaims?.admin !== true) {
      await adminAuth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true });
    }
    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Entre novamente para autorizar a conta.' }, { status: 401 });
  }
}
