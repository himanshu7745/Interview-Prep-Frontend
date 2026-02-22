import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '@shared/hooks/redux';
import { selectIsAuthenticated, selectIsBootstrapping } from '@features/auth/selectors';
export default function ProtectedRoute() {
    const location = useLocation();
    const isAuthenticated = useAppSelector(selectIsAuthenticated);
    const isBootstrapping = useAppSelector(selectIsBootstrapping);
    if (isBootstrapping) {
        return <div className="grid h-screen place-items-center text-slate-300">Restoring session...</div>;
    }
    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }}/>;
    }
    return <Outlet />;
}
