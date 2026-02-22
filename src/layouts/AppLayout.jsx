import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { selectCurrentUser } from '@features/auth/selectors';
import { logout } from '@features/auth/authThunks';

const navClass = ({ isActive }) =>
  `rounded-xl px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-cyan-400/20 text-cyan-100 ring-1 ring-cyan-300/45 shadow-[0_0_0_1px_rgba(34,211,238,0.12)_inset]'
      : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
  }`;

export default function AppLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectCurrentUser);

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  return (
    <div className="glass-shell min-h-screen text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/82 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/15 ring-1 ring-cyan-300/45 shadow-[0_0_20px_rgba(34,211,238,0.18)]">
              <span className="text-sm font-bold text-cyan-200">IP</span>
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-wide text-slate-100 md:text-lg">Interview Prep Platform</h1>
              <p className="text-xs muted">Real-time coding practice and mock interviews</p>
            </div>
          </div>

          <nav className="order-3 flex w-full flex-wrap items-center gap-2 md:order-2 md:w-auto md:flex-nowrap">
            <NavLink to="/" className={navClass} end>
              Dashboard
            </NavLink>
            <NavLink to="/problems" className={navClass}>
              Problems
            </NavLink>
            <NavLink to="/practice" className={navClass}>
              Practice
            </NavLink>
            <NavLink to="/submissions" className={navClass}>
              Submissions
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin/problems" className={navClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="order-2 flex items-center gap-3 md:order-3">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/70 px-3 py-2 md:flex">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-800 text-xs font-semibold text-cyan-300">
                {initials}
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-200">{user?.fullName || 'User'}</p>
                <p className="text-[11px] text-slate-400">{user?.email}</p>
              </div>
            </div>
            <button type="button" className="btn-secondary px-3 py-2 text-xs font-semibold" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-5 md:px-6 md:py-6">
        <Outlet />
      </main>
    </div>
  );
}
