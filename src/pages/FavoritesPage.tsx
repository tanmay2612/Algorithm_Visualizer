import { useState } from 'react';
import { Link, Navigate, useMatch, useNavigate } from 'react-router-dom';
import { getAlgorithmById } from '@/algorithms/registry';
import { AlgorithmCard, PageContainer } from '@/components/common';
import { Button, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useFavoritesStore } from '@/store/useFavoritesStore';

export function Login({ onEnter }: { onEnter?: (destination: string) => void }) {
  const { authenticate, ready, sessionUser, resume } = useFavoritesStore();
  const navigate = useNavigate();
  const [resuming, setResuming] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const title = { login: 'Log in', register: 'Create account', reset: 'Reset password' }[mode];

  const guest = (
    <button type="button" disabled={pending || resuming} className="hover:underline"
      onClick={() => {
        if (onEnter) onEnter(ROUTES.algorithms);
        else void navigate(ROUTES.algorithms);
      }}>
      Continue as guest
    </button>
  );

  if (!ready || (sessionUser && !switching && !pending)) {
    return (
      <PageContainer className="py-12 sm:py-20">
        <div className="mx-auto max-w-sm space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight">Log in</h1>
          {!ready || !sessionUser ? (
            <p role="status">Checking for a saved session…</p>
          ) : (
            <>
              <Button disabled={resuming} className="h-auto w-full whitespace-normal break-all" onClick={async () => {
                setResuming(true);
                try {
                  await resume(sessionUser.uid);
                  onEnter?.(ROUTES.favorites);
                } catch {
                  setMessage('Session changed. Please choose an account again.');
                } finally {
                  setResuming(false);
                }
              }}>
                Continue as {sessionUser.email || 'saved account'}
              </Button>
              <Button disabled={resuming} variant="outline" className="w-full" onClick={() => {
                setSwitching(true);
                setMessage('');
              }}>Switch account</Button>
              <p className="text-sm text-muted-foreground">
                Guest mode keeps your account signed in but uses only this browser’s guest favorites.
              </p>
            </>
          )}
          {message && <p role="alert">{message}</p>}
          <div className="text-center text-sm text-muted-foreground">{guest}</div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="py-12 sm:py-20">
      <div className="mx-auto max-w-sm">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground">
          {mode === 'reset' ? 'Enter your account email to request a reset link.' : 'Keep your favorite algorithms and saved test cases in sync across devices.'}
        </p>
        <form className="space-y-4" onSubmit={async e => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setPending(true);
          setMessage('');
          try {
            await authenticate(String(form.get('email')).trim(), String(form.get('password') ?? ''), mode);
            if (mode === 'reset') setMessage('If this account exists, check your inbox for a reset link.');
            else onEnter?.(ROUTES.favorites);
          } catch (error) {
            const code = (error as { code?: string }).code;
            setMessage(code === 'auth/email-already-in-use' ? 'Email already registered. Try logging in.' :
              code === 'auth/invalid-credential' ? 'Check your email and password.' :
              code === 'auth/too-many-requests' ? 'Too many attempts. Please try again later.' :
              'Could not complete the request. Check your details and connection.');
          } finally { setPending(false); }
        }}>
          <label className="block text-sm">Email
            <Input className="mt-2" name="email" type="email" required autoComplete="email" />
          </label>
          {mode !== 'reset' && <label className="block text-sm">Password
            <Input key={mode} className="mt-2" name="password" type="password" required
              minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
            {mode === 'register' && <span className="text-xs text-muted-foreground">Use at least 8 characters.</span>}
          </label>}
          {message && <p role="status" className="text-sm">{message}</p>}
          <Button className="w-full" type="submit" disabled={pending}>{pending ? 'Please wait…' : title}</Button>
        </form>
        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm text-accent">
          <button disabled={pending} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage(''); }}>
            {mode === 'login' ? 'Create account' : 'Back to login'}
          </button>
          {mode === 'login' && <button disabled={pending} onClick={() => { setMode('reset'); setMessage(''); }}>Forgot password?</button>}
        </div>
        {switching && sessionUser && (
          <button className="mt-5 text-sm text-accent" disabled={pending} onClick={() => {
            setMode('login');
            setMessage('');
            setSwitching(false);
          }}>Back to saved account</button>
        )}
        <div className="mt-8 text-center text-sm text-muted-foreground">{guest}</div>
      </div>
    </PageContainer>
  );
}

export default function FavoritesPage() {
  const { user, cases, favoriteIds, logout, removeCase } = useFavoritesStore();
  const login = useMatch('/login');
  const [error, setError] = useState('');
  if (login) return user ? <Navigate replace to={ROUTES.favorites} /> : <Login />;
  const favorites = favoriteIds.map(id => getAlgorithmById(id)).filter(a => a !== undefined);

  return (
    <PageContainer className="space-y-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{user ? 'My library' : 'Favorites'}</h1>
          <p className="break-all text-sm text-muted-foreground">{user ? user.email || 'Signed in' : 'Guest favorites stay on this browser. Log in to sync your personal library.'}</p>
        </div>
        {user ? <Button variant="outline" onClick={() => logout().catch(() => setError('Sign out failed. Try again.'))}>Sign out</Button>
          : <Button asChild><Link to="/login">Log in</Link></Button>}
      </div>
      {error && <p role="alert">{error}</p>}
      <section>
        <h2 className="mb-4 text-lg font-medium">Favorite algorithms</h2>
        {favorites.length === 0 && <p className="text-sm text-muted-foreground">Use the star on an <Link className="text-accent" to={ROUTES.algorithms}>algorithm</Link> to add it here.</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map(a => <AlgorithmCard key={a.id} algorithm={a} />)}
        </div>
      </section>
      {user && <section>
        <h2 className="mb-4 text-lg font-medium">Saved test cases</h2>
        {!cases.length && <p className="text-sm text-muted-foreground">Open a <Link className="text-accent" to={ROUTES.algorithmsByCategory('sorting')}>sorting algorithm</Link> and save a custom case to reuse it here.</p>}
        {cases.map(item => {
          const algorithm = getAlgorithmById(item.algorithm);
          if (!algorithm) return null;
          return (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-4">
              <div className="min-w-0 space-y-1">
                <h3 className="break-words font-medium">{item.name} · {algorithm.name}</h3>
                <p className="break-all font-mono text-xs text-muted-foreground">[{item.input}] → [{item.expected}]</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" asChild><Link to={ROUTES.algorithmDetail(algorithm.category, algorithm.id) + '?case=' + item.id + '#custom-case'}>Open case</Link></Button>
                <Button size="sm" variant="outline" onClick={() => {
                  if (window.confirm('Delete this saved case?')) void removeCase(item.id).catch(() => setError('Could not delete case.'));
                }}>Delete</Button>
              </div>
            </div>
          );
        })}
      </section>}
    </PageContainer>
  );
}
