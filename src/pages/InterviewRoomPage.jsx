import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { axiosClient } from '@shared/api/axiosClient';
import { selectAccessToken, selectCurrentUser } from '@features/auth/selectors';
import { createSubmission, fetchSubmissionById } from '@features/submissions/submissionThunks';
import SubmissionStatusTag from '@features/submissions/components/SubmissionStatusTag';
import { addRoomMessage, clearRoomState, popSignalMessage, setParticipants, setRoomConnectionStatus, setRoomContext, setRoomError, setRoomLanguage, setSharedCode } from '@features/interview-room/roomSlice';
import { roomSocketClient } from '@features/interview-room/socket/roomSocketClient';
import ChatPanel from '@features/interview-room/components/ChatPanel';
import CodeEditorPanel from '@features/interview-room/components/CodeEditorPanel';
import ParticipantsPanel from '@features/interview-room/components/ParticipantsPanel';
import VideoCallPanel from '@features/interview-room/components/VideoCallPanel';
import RoomFullModal from '@features/interview-room/components/RoomFullModal';
import { formatSubmissionLanguage, normalizeSubmissionLanguage } from '@shared/constants/submissionLanguage';
const BROADCAST_DELAY_MS = 350;
const SUBMISSION_POLL_INTERVAL_MS = 1500;
const SUBMISSION_MAX_POLL_DURATION_MS = 10 * 60 * 1000;
const ROOM_QUESTION_REFRESH_INTERVAL_MS = 7000;
function createRoomPeerId() {
    if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
        return globalThis.crypto.randomUUID();
    }
    return `peer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
function createRoomId() {
    if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
        return `room-${globalThis.crypto.randomUUID().slice(0, 8)}`;
    }
    return `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
function isRoomFullError(message) {
    return Boolean(message && message.toLowerCase().includes('room is full'));
}
function isTerminalSubmissionStatus(status) {
    return status === 'PASSED' || status === 'FAILED' || status === 'ERROR';
}
function parseProblemId(value) {
    const parsed = Number(value || 0);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        return null;
    }
    return parsed;
}
function extractActiveRoomFromError(message) {
    if (!message) {
        return null;
    }
    const match = message.match(/already active in room ([a-z0-9-_]+)/i);
    return match?.[1] || null;
}
export default function InterviewRoomPage() {
    const { roomId = 'default-room' } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const user = useAppSelector(selectCurrentUser);
    const accessToken = useAppSelector(selectAccessToken);
    const roomState = useAppSelector((state) => state.room);
    const submissionsState = useAppSelector((state) => state.submissions);
    const [dismissedRoomFullModal, setDismissedRoomFullModal] = useState(false);
    const [availableProblems, setAvailableProblems] = useState([]);
    const [loadingProblems, setLoadingProblems] = useState(false);
    const [loadingRoomQuestion, setLoadingRoomQuestion] = useState(false);
    const [roomQuestionError, setRoomQuestionError] = useState(null);
    const [roomQuestion, setRoomQuestion] = useState(null);
    const [assigningRoomQuestion, setAssigningRoomQuestion] = useState(false);
    const broadcastTimer = useRef(null);
    const roomPeerIdRef = useRef(createRoomPeerId());
    const roomPeerId = roomPeerIdRef.current;
    const queryProblemId = useMemo(() => parseProblemId(searchParams.get('problemId')), [searchParams]);
    const language = useMemo(() => normalizeSubmissionLanguage(searchParams.get('language')), [searchParams]);
    const [roomProblemId, setRoomProblemId] = useState(queryProblemId);
    const showRoomFullModal = useMemo(() => isRoomFullError(roomState.error) && !dismissedRoomFullModal, [dismissedRoomFullModal, roomState.error]);
    const activeRoomFromError = useMemo(() => extractActiveRoomFromError(roomState.error), [roomState.error]);
    const currentUserAccountId = user ? String(user.id) : '';
    const isCurrentUserInRoom = useMemo(() => Boolean(currentUserAccountId && roomState.participants.some((participant) => participant.senderUserId === currentUserAccountId)), [currentUserAccountId, roomState.participants]);
    useEffect(() => {
        if (queryProblemId !== roomProblemId) {
            setRoomProblemId(queryProblemId);
        }
    }, [queryProblemId, roomProblemId]);
    useEffect(() => {
        dispatch(setRoomLanguage(language));
    }, [dispatch, language]);
    useEffect(() => {
        if (!isRoomFullError(roomState.error)) {
            setDismissedRoomFullModal(false);
        }
    }, [roomState.error]);
    useEffect(() => {
        let cancelled = false;
        setLoadingProblems(true);
        const loadProblems = async () => {
            try {
                const response = await axiosClient.get('/problems', {
                    params: {
                        page: 0,
                        size: 100
                    }
                });
                if (cancelled) {
                    return;
                }
                setAvailableProblems(response.data.content);
            }
            catch {
                if (cancelled) {
                    return;
                }
                setRoomQuestionError('Unable to load available problems for this room');
            }
            finally {
                if (!cancelled) {
                    setLoadingProblems(false);
                }
            }
        };
        void loadProblems();
        return () => {
            cancelled = true;
        };
    }, []);
    const syncRoomSearchParams = useCallback((nextProblemId, nextLanguage) => {
        const nextSearchParams = new URLSearchParams(searchParams);
        if (nextProblemId && nextProblemId > 0) {
            nextSearchParams.set('problemId', String(nextProblemId));
        }
        else {
            nextSearchParams.delete('problemId');
        }
        nextSearchParams.set('language', nextLanguage);
        setSearchParams(nextSearchParams, { replace: true });
    }, [searchParams, setSearchParams]);
    const applyRoomQuestion = useCallback((question) => {
        setRoomQuestion(question);
        if (question.assigned && question.problemId && question.problemId !== roomProblemId) {
            setRoomProblemId(question.problemId);
            syncRoomSearchParams(question.problemId, roomState.language);
        }
    }, [roomProblemId, roomState.language, syncRoomSearchParams]);
    const loadRoomQuestion = useCallback(async (showLoading) => {
        if (showLoading) {
            setLoadingRoomQuestion(true);
        }
        try {
            const response = await axiosClient.get(`/rooms/${roomId}/question`);
            setRoomQuestionError(null);
            applyRoomQuestion(response.data);
        }
        catch {
            setRoomQuestionError('Unable to load room question');
        }
        finally {
            if (showLoading) {
                setLoadingRoomQuestion(false);
            }
        }
    }, [applyRoomQuestion, roomId]);
    const handleRoomProblemChange = useCallback(async (nextProblemId) => {
        if (!Number.isInteger(nextProblemId) || nextProblemId <= 0) {
            return;
        }
        setAssigningRoomQuestion(true);
        try {
            const response = await axiosClient.put(`/rooms/${roomId}/question`, {
                problemId: nextProblemId
            });
            setRoomQuestionError(null);
            const assignedQuestion = response.data;
            setRoomQuestion(assignedQuestion);
            setRoomProblemId(assignedQuestion.problemId ?? nextProblemId);
            syncRoomSearchParams(assignedQuestion.problemId ?? nextProblemId, roomState.language);
        }
        catch {
            setRoomQuestionError('Unable to assign room question. Join this room first, or use an admin account.');
        }
        finally {
            setAssigningRoomQuestion(false);
        }
    }, [roomId, roomState.language, syncRoomSearchParams]);
    useEffect(() => {
        if (!roomId || !user) {
            return;
        }
        void loadRoomQuestion(true);
        const interval = window.setInterval(() => {
            void loadRoomQuestion(false);
        }, ROOM_QUESTION_REFRESH_INTERVAL_MS);
        return () => {
            window.clearInterval(interval);
        };
    }, [loadRoomQuestion, roomId, user]);
    useEffect(() => {
        if (!roomId || !user) {
            return;
        }
        let cancelled = false;
        dispatch(setRoomContext({ roomId, language }));
        const initializeRoom = async () => {
            try {
                const activeRoomResponse = await axiosClient.get('/rooms/me/active');
                if (cancelled) {
                    return;
                }
                const activeRoomId = activeRoomResponse.data.active ? activeRoomResponse.data.roomId : null;
                if (activeRoomId && activeRoomId !== roomId) {
                    dispatch(setRoomError(`You are already active in room ${activeRoomId}. Leave it before joining another room.`));
                    return;
                }
                const response = await axiosClient.get(`/rooms/${roomId}/state`);
                if (cancelled) {
                    return;
                }
                dispatch(setParticipants(response.data.participants));
                const isAlreadyInRoom = response.data.participants.some((participant) => participant.senderUserId === String(user.id));
                const isRoomFull = response.data.participantCount >= 2 && !isAlreadyInRoom;
                if (isRoomFull) {
                    dispatch(setRoomError('Room is full. Maximum 2 participants are allowed.'));
                    return;
                }
            }
            catch {
                if (cancelled) {
                    return;
                }
                dispatch(setRoomError('Unable to verify room state. Please retry.'));
                return;
            }
            if (cancelled) {
                return;
            }
            roomSocketClient.connect({
                roomId,
                senderId: roomPeerId,
                senderName: user.fullName,
                senderUserId: String(user.id),
                accessToken,
                onConnect: () => dispatch(setRoomConnectionStatus('connected')),
                onDisconnect: () => dispatch(setRoomConnectionStatus('disconnected')),
                onError: (message) => dispatch(setRoomError(message)),
                onEvent: (message) => dispatch(addRoomMessage(message)),
                onState: (state) => dispatch(setParticipants(state.participants))
            });
        };
        void initializeRoom();
        return () => {
            cancelled = true;
            if (broadcastTimer.current) {
                window.clearTimeout(broadcastTimer.current);
            }
            roomSocketClient.disconnect(roomPeerId, user.fullName, String(user.id));
            dispatch(clearRoomState());
        };
    }, [accessToken, dispatch, language, roomId, roomPeerId, user]);
    const handleSendChat = (message) => {
        if (!user) {
            return;
        }
        roomSocketClient.sendChat(roomId, roomPeerId, user.fullName, String(user.id), message);
    };
    const handleCodeChange = (code) => {
        dispatch(setSharedCode(code));
        if (!user) {
            return;
        }
        if (broadcastTimer.current) {
            window.clearTimeout(broadcastTimer.current);
        }
        broadcastTimer.current = window.setTimeout(() => {
            roomSocketClient.sendCode(roomId, roomPeerId, user.fullName, String(user.id), code);
        }, BROADCAST_DELAY_MS);
    };
    const handleSubmit = async () => {
        if (!roomProblemId) {
            dispatch(setRoomError('Select a room question before submitting'));
            return;
        }
        try {
            const created = await dispatch(createSubmission({
                problemId: roomProblemId,
                language: roomState.language,
                code: roomState.sharedCode
            })).unwrap();
            const deadline = Date.now() + SUBMISSION_MAX_POLL_DURATION_MS;
            let latestStatus = created.status;
            while (Date.now() < deadline) {
                const latest = await dispatch(fetchSubmissionById(created.id)).unwrap();
                latestStatus = latest.status;
                if (isTerminalSubmissionStatus(latest.status)) {
                    return;
                }
                await new Promise((resolve) => window.setTimeout(resolve, SUBMISSION_POLL_INTERVAL_MS));
            }
            if (!isTerminalSubmissionStatus(latestStatus)) {
                dispatch(setRoomError('Submission is still running. Judging can take longer for many test cases; open My Submissions to see final verdict.'));
            }
        }
        catch (error) {
            dispatch(setRoomError(typeof error === 'string' ? error : 'Failed to submit code'));
        }
    };
    const handleLanguageChange = (nextLanguage) => {
        dispatch(setRoomLanguage(nextLanguage));
        syncRoomSearchParams(roomProblemId, nextLanguage);
    };
    const handleSendSignal = useCallback((payload) => {
        if (!user) {
            return;
        }
        roomSocketClient.sendSignal(roomId, roomPeerId, user.fullName, String(user.id), payload.targetSenderId, payload.signalType, payload.signalPayload);
    }, [roomId, roomPeerId, user]);
    const handleSignalHandled = useCallback(() => {
        dispatch(popSignalMessage());
    }, [dispatch]);
    const handleCreateNewRoom = useCallback(() => {
        const newRoomId = createRoomId();
        const nextParams = new URLSearchParams();
        if (roomProblemId && roomProblemId > 0) {
            nextParams.set('problemId', String(roomProblemId));
        }
        nextParams.set('language', roomState.language);
        navigate(`/room/${newRoomId}?${nextParams.toString()}`);
    }, [navigate, roomProblemId, roomState.language]);
    const handleOpenActiveRoom = useCallback(() => {
        if (!activeRoomFromError) {
            return;
        }
        const nextParams = new URLSearchParams();
        if (roomProblemId && roomProblemId > 0) {
            nextParams.set('problemId', String(roomProblemId));
        }
        nextParams.set('language', roomState.language);
        navigate(`/room/${activeRoomFromError}?${nextParams.toString()}`);
    }, [activeRoomFromError, navigate, roomProblemId, roomState.language]);
    return (<section className="space-y-4">
      <RoomFullModal open={showRoomFullModal} roomId={roomId} onClose={() => setDismissedRoomFullModal(true)} onCreateRoom={handleCreateNewRoom}/>

      <header className="panel p-4">
        <h2 className="text-xl font-semibold">Interview Room: {roomId}</h2>
        <p className="mt-1 text-sm text-slate-400">
          Status: {roomState.connectionStatus} {roomState.error ? `• ${roomState.error}` : ''}
        </p>
        <p className="mt-1 text-sm text-slate-400">Presence: {isCurrentUserInRoom ? 'In room' : 'Not in room'}</p>
        <p className="mt-1 text-sm text-slate-400">Submission language: {formatSubmissionLanguage(roomState.language)}</p>
        <div className="mt-3 grid gap-3 md:grid-cols-[2fr_auto]">
          <label className="text-sm text-slate-300">
            <span className="mb-1 block text-xs text-slate-400">Room Practice Question</span>
            <select value={roomProblemId ?? ''} onChange={(event) => void handleRoomProblemChange(Number(event.target.value))} className="input-row w-full text-sm" disabled={loadingProblems || loadingRoomQuestion || assigningRoomQuestion || availableProblems.length === 0}>
              {!roomProblemId && <option value="">Select a problem for this room</option>}
              {availableProblems.map((problem) => (<option key={problem.id} value={problem.id}>
                  {problem.title} ({problem.difficulty})
                </option>))}
            </select>
          </label>
          <div className="flex items-end">
            <button type="button" onClick={() => void loadRoomQuestion(true)} className="btn-secondary px-3 py-2 text-xs" disabled={loadingRoomQuestion}>
              {loadingRoomQuestion ? 'Refreshing...' : 'Refresh Room Question'}
            </button>
          </div>
        </div>
        {roomQuestion?.assigned && roomQuestion.problemTitle && (<p className="mt-2 text-xs text-slate-400">
            Current room question: <span className="text-slate-200">{roomQuestion.problemTitle}</span>
            {roomQuestion.assignedByName ? ` • assigned by ${roomQuestion.assignedByName}` : ''}
          </p>)}
        {roomQuestionError && <p className="mt-1 text-xs text-rose-400">{roomQuestionError}</p>}
        {activeRoomFromError && (<button type="button" onClick={handleOpenActiveRoom} className="btn-secondary mt-2 px-3 py-1 text-xs">
            Open Active Room
          </button>)}
        {submissionsState.selectedSubmission && (<div className="mt-1 flex items-center gap-2 text-sm text-slate-300">
            <span>Last submission:</span>
            <SubmissionStatusTag status={submissionsState.selectedSubmission.status}/>
            <span>({formatSubmissionLanguage(submissionsState.selectedSubmission.language)})</span>
          </div>)}
        {submissionsState.selectedSubmission?.feedback && (<p className="mt-1 whitespace-pre-wrap text-xs text-slate-300">{submissionsState.selectedSubmission.feedback}</p>)}
      </header>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <CodeEditorPanel language={roomState.language} onLanguageChange={handleLanguageChange} code={roomState.sharedCode} onCodeChange={handleCodeChange} onSubmit={handleSubmit} isSubmitting={submissionsState.creating} submitDisabled={!roomProblemId}/>
        <ParticipantsPanel participants={roomState.participants} currentUserAccountId={currentUserAccountId}/>
      </div>

      <VideoCallPanel roomId={roomId} currentUserId={roomPeerId} currentUserName={user?.fullName || ''} participants={roomState.participants} incomingSignal={roomState.signalQueue[0] || null} onSignalHandled={handleSignalHandled} onSendSignal={handleSendSignal}/>

      <ChatPanel messages={roomState.messages} currentUserId={roomPeerId} onSend={handleSendChat}/>
    </section>);
}
