import { createSlice } from '@reduxjs/toolkit';
import { fetchAdminAnalyticsOverview } from './adminThunks';
const initialState = {
    overview: null,
    loading: false,
    error: null
};
const adminSlice = createSlice({
    name: 'admin',
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchAdminAnalyticsOverview.pending, (state) => {
            state.loading = true;
            state.error = null;
        })
            .addCase(fetchAdminAnalyticsOverview.fulfilled, (state, action) => {
            state.loading = false;
            state.overview = action.payload;
        })
            .addCase(fetchAdminAnalyticsOverview.rejected, (state, action) => {
            state.loading = false;
            state.error = action.payload || 'Unable to load analytics';
        });
    }
});
export const adminReducer = adminSlice.reducer;
