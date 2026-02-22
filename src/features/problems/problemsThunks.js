import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { axiosClient } from '@shared/api/axiosClient';
function getErrorMessage(error) {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || error.message;
    }
    return 'Unexpected error while fetching problems';
}
export const fetchProblems = createAsyncThunk('problems/fetchProblems', async (query, { rejectWithValue }) => {
    try {
        const params = {
            page: query?.page ?? 0,
            size: query?.size ?? 10,
            difficulty: query?.difficulty,
            topic: query?.topic || undefined
        };
        const { data } = await axiosClient.get('/problems', { params });
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const fetchProblemBySlug = createAsyncThunk('problems/fetchProblemBySlug', async (slug, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.get(`/problems/slug/${slug}`);
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const createProblem = createAsyncThunk('problems/createProblem', async (payload, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.post('/problems', payload);
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const updateProblem = createAsyncThunk('problems/updateProblem', async ({ id, payload }, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.put(`/problems/${id}`, payload);
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const deleteProblem = createAsyncThunk('problems/deleteProblem', async (id, { rejectWithValue }) => {
    try {
        await axiosClient.delete(`/problems/${id}`);
        return id;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
