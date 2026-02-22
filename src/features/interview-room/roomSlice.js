import { createSlice } from '@reduxjs/toolkit';
import { getStarterCode } from '@shared/constants/submissionLanguage';
const initialState = {
    roomId: null,
    connectionStatus: 'disconnected',
    participants: [],
    messages: [],
    signalQueue: [],
    language: 'cpp',
    languageDrafts: {
        c: getStarterCode('c'),
        cpp: getStarterCode('cpp'),
        python: getStarterCode('python')
    },
    sharedCode: getStarterCode('cpp'),
    error: null
};
const roomSlice = createSlice({
    name: 'room',
    initialState,
    reducers: {
        setRoomContext: (state, action) => {
            const language = action.payload.language || state.language;
            state.roomId = action.payload.roomId;
            state.language = language;
            state.sharedCode = state.languageDrafts[language] || getStarterCode(language);
            state.connectionStatus = 'connecting';
            state.error = null;
        },
        setRoomConnectionStatus: (state, action) => {
            state.connectionStatus = action.payload;
            if (action.payload !== 'error') {
                state.error = null;
            }
        },
        setRoomError: (state, action) => {
            state.error = action.payload;
            state.connectionStatus = 'error';
        },
        setParticipants: (state, action) => {
            state.participants = action.payload;
        },
        addRoomMessage: (state, action) => {
            if (action.payload.type === 'SIGNAL') {
                state.signalQueue.push(action.payload);
                if (state.signalQueue.length > 300) {
                    state.signalQueue.shift();
                }
                return;
            }
            state.messages.push(action.payload);
            if (state.messages.length > 200) {
                state.messages.shift();
            }
            if (action.payload.type === 'CODE' && action.payload.codeSnippet !== undefined) {
                state.sharedCode = action.payload.codeSnippet;
                state.languageDrafts[state.language] = action.payload.codeSnippet;
            }
        },
        setSharedCode: (state, action) => {
            state.sharedCode = action.payload;
            state.languageDrafts[state.language] = action.payload;
        },
        setRoomLanguage: (state, action) => {
            state.language = action.payload;
            state.sharedCode = state.languageDrafts[action.payload] || getStarterCode(action.payload);
        },
        popSignalMessage: (state) => {
            if (state.signalQueue.length > 0) {
                state.signalQueue.shift();
            }
        },
        clearRoomState: () => initialState
    }
});
export const { setRoomContext, setRoomConnectionStatus, setRoomError, setParticipants, addRoomMessage, setSharedCode, setRoomLanguage, popSignalMessage, clearRoomState } = roomSlice.actions;
export const roomReducer = roomSlice.reducer;
