import { createSlice } from '@reduxjs/toolkit';
import { fetchMyAttemptedProblems, createSubmission, fetchMySolvedProblems, fetchMySubmissions, fetchProblemLeaderboard, fetchSubmissionById } from './submissionThunks';
const initialState = {
    items: [],
    selectedSubmission: null,
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
    loading: false,
    creating: false,
    solvedProblemIds: [],
    solvedLoading: false,
    solvedLoaded: false,
    attemptedProblemIds: [],
    attemptedLoading: false,
    attemptedLoaded: false,
    leaderboard: null,
    leaderboardLoading: false,
    leaderboardError: null,
    error: null
};
function addSolvedProblemId(state, problemId) {
    if (!Number.isInteger(problemId) || problemId <= 0) {
        return;
    }
    if (!state.solvedProblemIds.includes(problemId)) {
        state.solvedProblemIds.push(problemId);
    }
}
function addAttemptedProblemId(state, problemId) {
    if (!Number.isInteger(problemId) || problemId <= 0) {
        return;
    }
    if (state.solvedProblemIds.includes(problemId)) {
        return;
    }
    if (!state.attemptedProblemIds.includes(problemId)) {
        state.attemptedProblemIds.push(problemId);
    }
}
function removeAttemptedProblemId(state, problemId) {
    if (!Number.isInteger(problemId) || problemId <= 0) {
        return;
    }
    state.attemptedProblemIds = state.attemptedProblemIds.filter((id) => id !== problemId);
}
const submissionsSlice = createSlice({
    name: 'submissions',
    initialState,
    reducers: {
        clearProblemLeaderboard: (state) => {
            state.leaderboard = null;
            state.leaderboardError = null;
            state.leaderboardLoading = false;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(createSubmission.pending, (state) => {
            state.creating = true;
            state.error = null;
        })
            .addCase(createSubmission.fulfilled, (state, action) => {
            state.creating = false;
            state.selectedSubmission = action.payload;
            if (action.payload.status === 'PASSED') {
                addSolvedProblemId(state, action.payload.problemId);
                removeAttemptedProblemId(state, action.payload.problemId);
            }
            else {
                addAttemptedProblemId(state, action.payload.problemId);
            }
        })
            .addCase(createSubmission.rejected, (state, action) => {
            state.creating = false;
            state.error = action.payload || 'Unable to create submission';
        })
            .addCase(fetchMySubmissions.pending, (state) => {
            state.loading = true;
            state.error = null;
        })
            .addCase(fetchMySubmissions.fulfilled, (state, action) => {
            state.loading = false;
            state.items = action.payload.content;
            state.page = action.payload.page;
            state.size = action.payload.size;
            state.totalElements = action.payload.totalElements;
            state.totalPages = action.payload.totalPages;
        })
            .addCase(fetchMySubmissions.rejected, (state, action) => {
            state.loading = false;
            state.error = action.payload || 'Unable to fetch submissions';
        })
            .addCase(fetchSubmissionById.fulfilled, (state, action) => {
            state.selectedSubmission = action.payload;
            if (action.payload.status === 'PASSED') {
                addSolvedProblemId(state, action.payload.problemId);
                removeAttemptedProblemId(state, action.payload.problemId);
            }
            else {
                addAttemptedProblemId(state, action.payload.problemId);
            }
        })
            .addCase(fetchMySolvedProblems.pending, (state) => {
            state.solvedLoading = true;
        })
            .addCase(fetchMySolvedProblems.fulfilled, (state, action) => {
            state.solvedLoading = false;
            state.solvedLoaded = true;
            state.solvedProblemIds = action.payload.problemIds;
            state.attemptedProblemIds = state.attemptedProblemIds.filter((problemId) => !state.solvedProblemIds.includes(problemId));
        })
            .addCase(fetchMySolvedProblems.rejected, (state) => {
            state.solvedLoading = false;
        })
            .addCase(fetchMyAttemptedProblems.pending, (state) => {
            state.attemptedLoading = true;
        })
            .addCase(fetchMyAttemptedProblems.fulfilled, (state, action) => {
            state.attemptedLoading = false;
            state.attemptedLoaded = true;
            state.attemptedProblemIds = action.payload.problemIds.filter((problemId) => !state.solvedProblemIds.includes(problemId));
        })
            .addCase(fetchMyAttemptedProblems.rejected, (state) => {
            state.attemptedLoading = false;
        })
            .addCase(fetchProblemLeaderboard.pending, (state) => {
            state.leaderboardLoading = true;
            state.leaderboardError = null;
        })
            .addCase(fetchProblemLeaderboard.fulfilled, (state, action) => {
            state.leaderboardLoading = false;
            state.leaderboard = action.payload;
        })
            .addCase(fetchProblemLeaderboard.rejected, (state, action) => {
            state.leaderboardLoading = false;
            state.leaderboardError = action.payload || 'Unable to load leaderboard';
        });
    }
});
export const { clearProblemLeaderboard } = submissionsSlice.actions;
export const submissionsReducer = submissionsSlice.reducer;
