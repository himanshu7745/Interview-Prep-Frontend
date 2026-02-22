import { configureStore } from '@reduxjs/toolkit';
import rootReducer from './rootReducer';
import { listenerMiddleware } from './listenerMiddleware';
export const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listenerMiddleware.middleware)
});
