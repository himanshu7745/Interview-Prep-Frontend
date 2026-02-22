import axios from 'axios';
import { env } from '@shared/config/env';
import { logoutLocal, setRefreshing, tokensUpdated } from '@features/auth/authSlice';
import { selectAccessToken, selectRefreshToken } from '@features/auth/selectors';
import { axiosClient } from './axiosClient';
let refreshInFlight = null;
async function refreshAccessToken(store, refreshToken) {
    if (!refreshInFlight) {
        refreshInFlight = (async () => {
            try {
                store.dispatch(setRefreshing(true));
                const { data } = await axios.post(`${env.apiBaseUrl}/auth/refresh`, { refreshToken }, { timeout: 15000 });
                store.dispatch(tokensUpdated(data));
                return data.accessToken;
            }
            catch {
                store.dispatch(logoutLocal());
                return null;
            }
            finally {
                store.dispatch(setRefreshing(false));
                refreshInFlight = null;
            }
        })();
    }
    return refreshInFlight;
}
function isRefreshableRequest(config) {
    const url = config.url ?? '';
    return !url.includes('/auth/login') && !url.includes('/auth/register') && !url.includes('/auth/refresh');
}
export function setupAxiosInterceptors(store) {
    axiosClient.interceptors.request.use((config) => {
        const token = selectAccessToken(store.getState());
        if (token) {
            config.headers = config.headers ?? {};
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    });
    axiosClient.interceptors.response.use((response) => response, async (error) => {
        const status = error.response?.status;
        const originalConfig = error.config ?? undefined;
        if (!originalConfig || status !== 401 || originalConfig._retry || !isRefreshableRequest(originalConfig)) {
            return Promise.reject(error);
        }
        const refreshToken = selectRefreshToken(store.getState());
        if (!refreshToken) {
            store.dispatch(logoutLocal());
            return Promise.reject(error);
        }
        originalConfig._retry = true;
        const newAccessToken = await refreshAccessToken(store, refreshToken);
        if (!newAccessToken) {
            return Promise.reject(error);
        }
        originalConfig.headers = originalConfig.headers ?? {};
        originalConfig.headers.Authorization = `Bearer ${newAccessToken}`;
        return axiosClient(originalConfig);
    });
}
