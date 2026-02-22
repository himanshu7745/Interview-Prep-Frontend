import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { axiosClient } from '@shared/api/axiosClient';
function getErrorMessage(error) {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || error.message;
    }
    return 'Unexpected error while fetching analytics';
}
export const fetchAdminAnalyticsOverview = createAsyncThunk('admin/fetchAdminAnalyticsOverview', async (_, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.get('/admin/analytics/overview');
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
