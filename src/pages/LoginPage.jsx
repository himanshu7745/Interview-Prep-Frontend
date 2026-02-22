import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { login } from '@features/auth/authThunks';
import { selectAuth } from '@features/auth/selectors';
export default function LoginPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const auth = useAppSelector(selectAuth);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [formError, setFormError] = useState(null);
    const from = location.state?.from?.pathname || '/';
    const onSubmit = async (event) => {
        event.preventDefault();
        setFormError(null);
        try {
            await dispatch(login({ email, password })).unwrap();
            navigate(from, { replace: true });
        }
        catch (error) {
            setFormError(typeof error === 'string' ? error : 'Unable to login');
        }
    };
    return (<div className="auth-shell">
      <form onSubmit={onSubmit} className="auth-card space-y-4">
        <div>
          <span className="chip chip-brand">User Access</span>
          <h2 className="mt-3 text-2xl font-semibold">Welcome Back</h2>
          <p className="mt-1 text-sm muted">Continue your interview prep journey.</p>
        </div>
        <input className="field" type="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required/>
        <input className="field" type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required/>
        {(formError || auth.error) && <p className="text-sm text-rose-400">{formError || auth.error}</p>}
        <button className="btn-primary w-full px-4 py-2 font-medium disabled:opacity-60" type="submit" disabled={auth.status === 'loading'}>
          {auth.status === 'loading' ? 'Signing in...' : 'Sign In'}
        </button>
        <p className="text-sm text-slate-400">
          No account?{' '}
          <Link to="/register" className="link-accent">
            Register
          </Link>
        </p>
        <p className="text-sm text-slate-400">
          Admin access?{' '}
          <Link to="/admin/login" className="link-accent">
            Login as admin
          </Link>
        </p>
      </form>
    </div>);
}
