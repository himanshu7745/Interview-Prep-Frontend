import { createSlice } from '@reduxjs/toolkit';
import { deleteProblem, fetchProblemBySlug, fetchProblems, updateProblem } from './problemsThunks';
const initialState = {
    items: [],
    selectedProblem: null,
    query: {
        page: 0,
        size: 10
    },
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
    loading: false,
    error: null
};
const problemsSlice = createSlice({
    name: 'problems',
    initialState,
    reducers: {
        setProblemQuery: (state, action) => {
            state.query = {
                ...state.query,
                ...action.payload
            };
        },
        clearSelectedProblem: (state) => {
            state.selectedProblem = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchProblems.pending, (state) => {
            state.loading = true;
            state.error = null;
        })
            .addCase(fetchProblems.fulfilled, (state, action) => {
            state.loading = false;
            state.items = action.payload.content;
            state.page = action.payload.page;
            state.size = action.payload.size;
            state.totalElements = action.payload.totalElements;
            state.totalPages = action.payload.totalPages;
        })
            .addCase(fetchProblems.rejected, (state, action) => {
            state.loading = false;
            state.error = action.payload || 'Unable to load problems';
        })
            .addCase(fetchProblemBySlug.pending, (state) => {
            state.loading = true;
            state.error = null;
        })
            .addCase(fetchProblemBySlug.fulfilled, (state, action) => {
            state.loading = false;
            state.selectedProblem = action.payload;
        })
            .addCase(fetchProblemBySlug.rejected, (state, action) => {
            state.loading = false;
            state.error = action.payload || 'Unable to load problem';
        })
            .addCase(updateProblem.fulfilled, (state, action) => {
            state.items = state.items.map((problem) => (problem.id === action.payload.id ? action.payload : problem));
            if (state.selectedProblem?.id === action.payload.id) {
                state.selectedProblem = action.payload;
            }
        })
            .addCase(deleteProblem.fulfilled, (state, action) => {
            state.items = state.items.filter((problem) => problem.id !== action.payload);
            if (state.selectedProblem?.id === action.payload) {
                state.selectedProblem = null;
            }
        });
    }
});
export const { setProblemQuery, clearSelectedProblem } = problemsSlice.actions;
export const problemsReducer = problemsSlice.reducer;
