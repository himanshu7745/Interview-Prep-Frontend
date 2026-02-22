import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { register } from '@features/auth/authThunks';
import { selectAuth } from '@features/auth/selectors';
export default function RegisterPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const auth = useAppSelector(selectAuth);
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [formError, setFormError] = useState(null);
    const onSubmit = async (event) => {
        event.preventDefault();
        setFormError(null);
        try {
            await dispatch(register({ fullName, email, password })).unwrap();
            navigate('/', { replace: true });
        }
        catch (error) {
            setFormError(typeof error === 'string' ? error : 'Unable to register');
        }
    };
    return (<div className="auth-shell">
      <form onSubmit={onSubmit} className="auth-card space-y-4">
        <div>
          <span className="chip chip-brand">Create Profile</span>
          <h2 className="mt-3 text-2xl font-semibold">Join The Platform</h2>
          <p className="mt-1 text-sm muted">Set up your account and start practicing.</p>
        </div>
        <input className="field" type="text" placeholder="Full name" value={fullName} onChange={(event) => setFullName(event.target.value)} required/>
        <input className="field" type="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required/>
        <input className="field" type="password" minLength={8} placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required/>
        {(formError || auth.error) && <p className="text-sm text-rose-400">{formError || auth.error}</p>}
        <button className="btn-primary w-full px-4 py-2 font-medium disabled:opacity-60" type="submit" disabled={auth.status === 'loading'}>
          {auth.status === 'loading' ? 'Creating account...' : 'Register'}
        </button>
        <p className="text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="link-accent">
            Login
          </Link>
        </p>
      </form>
    </div>);
}
