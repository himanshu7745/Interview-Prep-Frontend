import { combineReducers } from '@reduxjs/toolkit';
import { authReducer } from '@features/auth/authSlice';
import { adminReducer } from '@features/admin/adminSlice';
import { problemsReducer } from '@features/problems/problemsSlice';
import { submissionsReducer } from '@features/submissions/submissionsSlice';
import { roomReducer } from '@features/interview-room/roomSlice';
const rootReducer = combineReducers({
    auth: authReducer,
    admin: adminReducer,
    problems: problemsReducer,
    submissions: submissionsReducer,
    room: roomReducer
});
export default rootReducer;
