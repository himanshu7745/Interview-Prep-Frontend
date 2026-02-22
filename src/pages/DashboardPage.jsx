import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { selectCurrentUser } from '@features/auth/selectors';
import { fetchMyAttemptedProblems, fetchMySolvedProblems } from '@features/submissions/submissionThunks';
import { axiosClient } from '@shared/api/axiosClient';
import { SUBMISSION_LANGUAGE_OPTIONS } from '@shared/constants/submissionLanguage';

function normalizeRoomId(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function createRoomId() {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `room-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  return `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const solvedProblemIds = useAppSelector((state) => state.submissions.solvedProblemIds);
  const attemptedProblemIds = useAppSelector((state) => state.submissions.attemptedProblemIds);
  const navigate = useNavigate();

  const [roomIdInput, setRoomIdInput] = useState('');
  const [problemIdInput, setProblemIdInput] = useState('');
  const [language, setLanguage] = useState('cpp');
  const [joinError, setJoinError] = useState(null);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [activeRoomLoading, setActiveRoomLoading] = useState(true);
  const [dashboardProblems, setDashboardProblems] = useState([]);
  const [dashboardProblemsLoading, setDashboardProblemsLoading] = useState(true);
  const [dashboardProblemsError, setDashboardProblemsError] = useState(null);
  const [totalProblems, setTotalProblems] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadActiveRoom = async () => {
      try {
        const response = await axiosClient.get('/rooms/me/active');
        if (cancelled) {
          return;
        }
        const roomId = response.data.active ? response.data.roomId || null : null;
        setActiveRoomId(roomId);
      } catch {
        if (cancelled) {
          return;
        }
        setActiveRoomId(null);
      } finally {
        if (!cancelled) {
          setActiveRoomLoading(false);
        }
      }
    };

    void loadActiveRoom();

    const onFocus = () => {
      void loadActiveRoom();
    };

    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    const refreshProgress = () => {
      dispatch(fetchMySolvedProblems());
      dispatch(fetchMyAttemptedProblems());
    };

    refreshProgress();
    window.addEventListener('focus', refreshProgress);

    return () => {
      window.removeEventListener('focus', refreshProgress);
    };
  }, [dispatch]);

  useEffect(() => {
    let cancelled = false;

    const loadDashboardProblems = async () => {
      setDashboardProblemsLoading(true);
      setDashboardProblemsError(null);
      try {
        const response = await axiosClient.get('/problems', {
          params: { page: 0, size: 8 }
        });
        if (cancelled) {
          return;
        }
        setDashboardProblems(response.data.content);
        setTotalProblems(response.data.totalElements);
      } catch {
        if (cancelled) {
          return;
        }
        setDashboardProblems([]);
        setTotalProblems(0);
        setDashboardProblemsError('Unable to load problem progress right now.');
      } finally {
        if (!cancelled) {
          setDashboardProblemsLoading(false);
        }
      }
    };

    void loadDashboardProblems();

    return () => {
      cancelled = true;
    };
  }, []);

  const solvedSet = useMemo(() => new Set(solvedProblemIds), [solvedProblemIds]);
  const attemptedSet = useMemo(() => new Set(attemptedProblemIds), [attemptedProblemIds]);

  const notAttemptedCount = useMemo(
    () => Math.max(totalProblems - solvedProblemIds.length - attemptedProblemIds.length, 0),
    [attemptedProblemIds.length, solvedProblemIds.length, totalProblems]
  );

  const navigateToRoom = (roomId) => {
    const params = new URLSearchParams();
    const parsedProblemId = Number(problemIdInput);

    if (Number.isInteger(parsedProblemId) && parsedProblemId > 0) {
      params.set('problemId', String(parsedProblemId));
    }
    params.set('language', language);

    navigate(`/room/${roomId}?${params.toString()}`);
  };

  const handleJoinRoom = () => {
    const normalizedRoomId = normalizeRoomId(roomIdInput);
    if (!normalizedRoomId) {
      setJoinError('Please enter a valid room ID.');
      return;
    }

    setJoinError(null);
    navigateToRoom(normalizedRoomId);
  };

  const handleCreateRoom = () => {
    setJoinError(null);
    navigateToRoom(createRoomId());
  };

  return (
    <section className="space-y-5">
      <div className="panel p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-slate-50">Welcome back, {user?.fullName}</h2>
            <p className="mt-1 text-sm muted">Practice solo, join live rooms, and track your interview readiness from one place.</p>
          </div>
          <span className="chip chip-brand">Live Practice Ready</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link to="/problems" className="panel panel-hover p-4">
          <h3 className="font-semibold">Problem Bank</h3>
          <p className="mt-1 text-sm muted">Browse and filter DSA problems.</p>
        </Link>
        <Link to="/practice" className="panel panel-hover p-4">
          <h3 className="font-semibold">Practice Solo</h3>
          <p className="mt-1 text-sm muted">Solve and submit without joining any room.</p>
        </Link>
        <Link to="/submissions" className="panel panel-hover p-4">
          <h3 className="font-semibold">Submissions</h3>
          <p className="mt-1 text-sm muted">Track your coding results and feedback.</p>
        </Link>
        <Link to="/room/demo-room" className="panel panel-hover p-4">
          <h3 className="font-semibold">Collaboration Room</h3>
          <p className="mt-1 text-sm muted">Practice live collaboration in real-time.</p>
        </Link>
      </div>

      <div className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">Your Problem Progress</h3>
            <p className="mt-1 text-sm muted">Status is visible here as Solved, Attempted, or Not Attempted.</p>
          </div>
          <Link to="/problems" className="btn-secondary px-3 py-2 text-sm">
            View All Problems
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="rounded border border-emerald-700/60 bg-emerald-950/40 px-2 py-1 font-medium text-emerald-300">
            Solved: {solvedProblemIds.length}
          </span>
          <span className="rounded border border-amber-700/60 bg-amber-950/40 px-2 py-1 font-medium text-amber-300">
            Attempted: {attemptedProblemIds.length}
          </span>
          <span className="rounded border border-slate-700 bg-slate-800 px-2 py-1 font-medium text-slate-300">
            Not Attempted: {notAttemptedCount}
          </span>
        </div>

        <div className="mt-4 rounded-xl border border-slate-700/70 bg-slate-950/80 p-3">
          <h4 className="text-sm font-semibold text-slate-200">Quick Problem Status</h4>
          {dashboardProblemsLoading ? (
            <p className="mt-2 text-sm text-slate-400">Loading problem statuses...</p>
          ) : dashboardProblemsError ? (
            <p className="mt-2 text-sm text-rose-400">{dashboardProblemsError}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {dashboardProblems.map((problem) => (
                <li
                  key={problem.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-800/90 bg-slate-900/80 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-100">{problem.title}</p>
                    <p className="text-xs text-slate-400">
                      {problem.topic} • {problem.difficulty}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {solvedSet.has(problem.id) ? (
                      <span className="rounded border border-emerald-700/60 bg-emerald-950/40 px-2 py-1 text-xs font-medium text-emerald-300">
                        Solved
                      </span>
                    ) : attemptedSet.has(problem.id) ? (
                      <span className="rounded border border-amber-700/60 bg-amber-950/40 px-2 py-1 text-xs font-medium text-amber-300">
                        Attempted
                      </span>
                    ) : (
                      <span className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-medium text-slate-300">
                        Not Attempted
                      </span>
                    )}
                    <Link to={`/problems/slug/${problem.slug}`} className="text-xs font-semibold text-brand-500 hover:text-brand-400">
                      Open
                    </Link>
                  </div>
                </li>
              ))}
              {dashboardProblems.length === 0 && <li className="text-sm text-slate-500">No problems available.</li>}
            </ul>
          )}
        </div>
      </div>

      <div className="panel p-4">
        <h3 className="font-semibold">Join Specific Room</h3>
        <p className="mt-1 text-sm muted">Enter an existing room ID or create a fresh room instantly.</p>

        <div className="mt-4 grid gap-3 lg:grid-cols-[2fr_1fr_1fr_auto_auto]">
          <input
            value={roomIdInput}
            onChange={(event) => setRoomIdInput(event.target.value)}
            placeholder="Room ID (e.g., room-abc123)"
            className="input-row text-sm"
          />
          <input
            value={problemIdInput}
            onChange={(event) => setProblemIdInput(event.target.value)}
            placeholder="Problem ID (optional)"
            className="input-row text-sm"
          />
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="input-row text-sm"
          >
            {SUBMISSION_LANGUAGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="button" onClick={handleJoinRoom} className="btn-primary px-3 py-2 text-sm">
            Join Room
          </button>
          <button type="button" onClick={handleCreateRoom} className="btn-secondary px-3 py-2 text-sm">
            Create New Room
          </button>
        </div>

        {joinError && <p className="mt-2 text-sm text-rose-400">{joinError}</p>}

        <div className="mt-4 rounded-xl border border-slate-700/70 bg-slate-950/85 p-3">
          <h4 className="text-sm font-semibold text-slate-200">Room Presence</h4>
          <p className="mt-1 text-sm text-slate-400">
            {activeRoomLoading
              ? 'Checking active room status...'
              : activeRoomId
                ? `You are currently active in room ${activeRoomId}.`
                : 'You are not in any room right now.'}
          </p>
          {activeRoomId && (
            <button type="button" onClick={() => navigateToRoom(activeRoomId)} className="btn-secondary mt-2 px-3 py-2 text-sm">
              Rejoin Active Room
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
