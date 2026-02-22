import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { axiosClient } from '@shared/api/axiosClient';
function getErrorMessage(error) {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || error.message;
    }
    return 'Unexpected submission error';
}
export const createSubmission = createAsyncThunk('submissions/createSubmission', async (payload, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.post('/submissions', payload);
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const fetchMySubmissions = createAsyncThunk('submissions/fetchMySubmissions', async (query, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.get('/submissions/me', {
            params: {
                page: query?.page ?? 0,
                size: query?.size ?? 10
            }
        });
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const fetchSubmissionById = createAsyncThunk('submissions/fetchSubmissionById', async (id, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.get(`/submissions/${id}`);
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const fetchMySolvedProblems = createAsyncThunk('submissions/fetchMySolvedProblems', async (_, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.get('/submissions/me/solved-problems');
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const fetchMyAttemptedProblems = createAsyncThunk('submissions/fetchMyAttemptedProblems', async (_, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.get('/submissions/me/attempted-problems');
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
export const fetchProblemLeaderboard = createAsyncThunk('submissions/fetchProblemLeaderboard', async ({ problemId, limit }, { rejectWithValue }) => {
    try {
        const { data } = await axiosClient.get(`/submissions/leaderboard/problems/${problemId}`, {
            params: {
                limit: limit ?? 10
            }
        });
        return data;
    }
    catch (error) {
        return rejectWithValue(getErrorMessage(error));
    }
});
