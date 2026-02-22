import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { axiosClient } from '@shared/api/axiosClient';
function errorMessage(error) {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || error.message;
    }
    return 'Unexpected error. Please retry.';
}
export const login = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.post('/auth/login', payload);
        return data;
    }
    catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});
export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.post('/auth/register', payload);
        return data;
    }
    catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});
export const bootstrapSession = createAsyncThunk('auth/bootstrapSession', async (_, { getState, rejectWithValue }) => {
    const refreshToken = getState().auth.refreshToken;
    if (!refreshToken) {
        return rejectWithValue('No refresh token');
    }
    try {
        const payload = { refreshToken };
        const { data } = await axiosClient.post('/auth/refresh', payload);
        return data;
    }
    catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});
export const logout = createAsyncThunk('auth/logout', async (_, { getState }) => {
    const refreshToken = getState().auth.refreshToken;
    if (!refreshToken) {
        return;
    }
    const payload = { refreshToken };
    await axiosClient.post('/auth/logout', payload);
});
