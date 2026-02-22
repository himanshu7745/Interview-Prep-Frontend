import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { bootstrapSession, login, logout, register } from '@features/auth/authThunks';
import { clearPersistedAuth, persistAuth } from '@features/auth/authStorage';
import { logoutLocal, tokensUpdated } from '@features/auth/authSlice';
export const listenerMiddleware = createListenerMiddleware();
listenerMiddleware.startListening({
    matcher: isAnyOf(login.fulfilled, register.fulfilled, bootstrapSession.fulfilled, tokensUpdated),
    effect: (_, api) => {
        const state = api.getState();
        persistAuth(state.auth.user, state.auth.refreshToken);
    }
});
listenerMiddleware.startListening({
    matcher: isAnyOf(logout.fulfilled, logout.rejected, logoutLocal, bootstrapSession.rejected),
    effect: () => {
        clearPersistedAuth();
    }
});
