import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import AppLayout from '@layouts/AppLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleGuard from './RoleGuard';
import { bootstrapSession } from '@features/auth/authThunks';
import { selectAccessToken, selectRefreshToken } from '@features/auth/selectors';
import LoginPage from '@pages/LoginPage';
import AdminLoginPage from '@pages/AdminLoginPage';
import RegisterPage from '@pages/RegisterPage';
import DashboardPage from '@pages/DashboardPage';
import ProblemsPage from '@pages/ProblemsPage';
import ProblemDetailPage from '@pages/ProblemDetailPage';
import PracticePage from '@pages/PracticePage';
import SubmissionsPage from '@pages/SubmissionsPage';
import InterviewRoomPage from '@pages/InterviewRoomPage';
import AdminProblemsPage from '@pages/AdminProblemsPage';
import NotFoundPage from '@pages/NotFoundPage';
export default function AppRouter() {
    const dispatch = useAppDispatch();
    const accessToken = useAppSelector(selectAccessToken);
    const refreshToken = useAppSelector(selectRefreshToken);
    useEffect(() => {
        if (!accessToken && refreshToken) {
            dispatch(bootstrapSession());
        }
    }, [accessToken, dispatch, refreshToken]);
    return (<Routes>
      <Route path="/login" element={<LoginPage />}/>
      <Route path="/admin/login" element={<AdminLoginPage />}/>
      <Route path="/register" element={<RegisterPage />}/>

      <Route path="/" element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />}/>
          <Route path="problems" element={<ProblemsPage />}/>
          <Route path="problems/slug/:slug" element={<ProblemDetailPage />}/>
          <Route path="practice" element={<PracticePage />}/>
          <Route path="submissions" element={<SubmissionsPage />}/>
          <Route path="room/:roomId" element={<InterviewRoomPage />}/>

          <Route element={<RoleGuard allowedRoles={['ADMIN']}/>}>
            <Route path="admin/problems" element={<AdminProblemsPage />}/>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />}/>
    </Routes>);
}
