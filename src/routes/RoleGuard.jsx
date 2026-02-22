import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '@shared/hooks/redux';
import { selectCurrentUser } from '@features/auth/selectors';
export default function RoleGuard({ allowedRoles }) {
    const user = useAppSelector(selectCurrentUser);
    if (!user || !allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace/>;
    }
    return <Outlet />;
}
