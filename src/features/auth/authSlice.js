import { createSlice } from '@reduxjs/toolkit';
import { loadPersistedAuth } from './authStorage';
import { bootstrapSession, login, logout, register } from './authThunks';
const persisted = loadPersistedAuth();
const initialState = {
    user: persisted.user,
    accessToken: null,
    refreshToken: persisted.refreshToken,
    status: persisted.refreshToken ? 'idle' : 'unauthenticated',
    bootstrapping: Boolean(persisted.refreshToken),
    isRefreshing: false,
    error: null
};
function applyAuthResponse(state, payload) {
    state.accessToken = payload.accessToken;
    state.refreshToken = payload.refreshToken;
    state.user = payload.user;
    state.status = 'authenticated';
    state.error = null;
}
const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        tokensUpdated: (state, action) => {
            applyAuthResponse(state, action.payload);
            state.isRefreshing = false;
        },
        setRefreshing: (state, action) => {
            state.isRefreshing = action.payload;
        },
        logoutLocal: (state) => {
            state.accessToken = null;
            state.refreshToken = null;
            state.user = null;
            state.status = 'unauthenticated';
            state.bootstrapping = false;
            state.isRefreshing = false;
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(login.pending, (state) => {
            state.status = 'loading';
            state.error = null;
        })
            .addCase(login.fulfilled, (state, action) => {
            applyAuthResponse(state, action.payload);
        })
            .addCase(login.rejected, (state, action) => {
            state.status = 'unauthenticated';
            state.error = action.payload || 'Login failed';
        })
            .addCase(register.pending, (state) => {
            state.status = 'loading';
            state.error = null;
        })
            .addCase(register.fulfilled, (state, action) => {
            applyAuthResponse(state, action.payload);
        })
            .addCase(register.rejected, (state, action) => {
            state.status = 'unauthenticated';
            state.error = action.payload || 'Registration failed';
        })
            .addCase(bootstrapSession.pending, (state) => {
            state.bootstrapping = true;
            state.error = null;
        })
            .addCase(bootstrapSession.fulfilled, (state, action) => {
            applyAuthResponse(state, action.payload);
            state.bootstrapping = false;
        })
            .addCase(bootstrapSession.rejected, (state) => {
            state.bootstrapping = false;
            state.status = 'unauthenticated';
            state.accessToken = null;
            state.refreshToken = null;
            state.user = null;
        })
            .addCase(logout.fulfilled, (state) => {
            state.accessToken = null;
            state.refreshToken = null;
            state.user = null;
            state.status = 'unauthenticated';
            state.error = null;
        })
            .addCase(logout.rejected, (state) => {
            state.accessToken = null;
            state.refreshToken = null;
            state.user = null;
            state.status = 'unauthenticated';
            state.error = null;
        });
    }
});
export const { tokensUpdated, setRefreshing, logoutLocal } = authSlice.actions;
export const authReducer = authSlice.reducer;
