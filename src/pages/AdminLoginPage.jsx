import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { login } from '@features/auth/authThunks';
import { logoutLocal } from '@features/auth/authSlice';
import { selectAuth } from '@features/auth/selectors';
export default function AdminLoginPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const auth = useAppSelector(selectAuth);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [formError, setFormError] = useState(null);
    const from = location.state?.from?.pathname || '/admin/problems';
    const onSubmit = async (event) => {
        event.preventDefault();
        setFormError(null);
        try {
            const response = await dispatch(login({ email, password })).unwrap();
            if (response.user.role !== 'ADMIN') {
                dispatch(logoutLocal());
                setFormError('This account does not have admin access.');
                return;
            }
            navigate(from, { replace: true });
        }
        catch (error) {
            setFormError(typeof error === 'string' ? error : 'Unable to login as admin');
        }
    };
    return (<div className="auth-shell">
      <form onSubmit={onSubmit} className="auth-card space-y-4">
        <div>
          <span className="chip chip-soft">Admin Console</span>
          <h2 className="mt-3 text-2xl font-semibold">Admin Login</h2>
          <p className="mt-1 text-sm muted">Use bootstrap admin credentials to access governance controls.</p>
        </div>
        <input className="field" type="email" placeholder="Admin email" value={email} onChange={(event) => setEmail(event.target.value)} required/>
        <input className="field" type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required/>
        {(formError || auth.error) && <p className="text-sm text-rose-400">{formError || auth.error}</p>}
        <button className="btn-primary w-full px-4 py-2 font-medium disabled:opacity-60" type="submit" disabled={auth.status === 'loading'}>
          {auth.status === 'loading' ? 'Signing in...' : 'Sign In as Admin'}
        </button>
        <p className="text-sm text-slate-400">
          User login?{' '}
          <Link to="/login" className="link-accent">
            Go to user login
          </Link>
        </p>
      </form>
    </div>);
}
