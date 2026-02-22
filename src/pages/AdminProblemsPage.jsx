import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { selectCurrentUser } from '@features/auth/selectors';
import { axiosClient } from '@shared/api/axiosClient';
import { fetchAdminAnalyticsOverview } from '@features/admin/adminThunks';
import { createProblem, deleteProblem, fetchProblems, updateProblem } from '@features/problems/problemsThunks';
const DIFFICULTY_OPTIONS = ['EASY', 'MEDIUM', 'HARD'];
function normalizeRoomId(value) {
    return value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}
function mapProblemToForm(problem) {
    return {
        title: problem.title,
        description: problem.description,
        difficulty: problem.difficulty,
        topic: problem.topic,
        examples: problem.examples || '',
        constraintsData: problem.constraintsData || '',
        timeLimitMs: problem.timeLimitMs ?? 2000,
        testCases: [{ inputData: '', expectedOutput: '' }]
    };
}
const initialFormState = {
    title: '',
    description: '',
    difficulty: 'EASY',
    topic: '',
    examples: '',
    constraintsData: '',
    timeLimitMs: 2000,
    testCases: [
        {
            inputData: '',
            expectedOutput: ''
        }
    ]
};
export default function AdminProblemsPage() {
    const dispatch = useAppDispatch();
    const currentUser = useAppSelector(selectCurrentUser);
    const analyticsState = useAppSelector((state) => state.admin);
    const problemsState = useAppSelector((state) => state.problems);
    const [form, setForm] = useState(initialFormState);
    const [editingProblemId, setEditingProblemId] = useState(null);
    const [preserveExistingTestCases, setPreserveExistingTestCases] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [deletingProblemId, setDeletingProblemId] = useState(null);
    const [submitError, setSubmitError] = useState(null);
    const [submitSuccess, setSubmitSuccess] = useState(null);
    const [roomIdInput, setRoomIdInput] = useState('');
    const [roomProblemIdInput, setRoomProblemIdInput] = useState(null);
    const [assigningRoomQuestion, setAssigningRoomQuestion] = useState(false);
    const [roomAssignError, setRoomAssignError] = useState(null);
    const [roomAssignSuccess, setRoomAssignSuccess] = useState(null);
    const [users, setUsers] = useState([]);
    const [usersQuery, setUsersQuery] = useState('');
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState(null);
    const [userRoleActionMessage, setUserRoleActionMessage] = useState(null);
    const [updatingRoleUserId, setUpdatingRoleUserId] = useState(null);
    const loadAdminUsers = useCallback(async (query) => {
        setUsersLoading(true);
        setUsersError(null);
        try {
            const response = await axiosClient.get('/admin/users', {
                params: {
                    page: 0,
                    size: 100,
                    query: query.trim() || undefined
                }
            });
            setUsers(response.data.content);
        }
        catch {
            setUsersError('Unable to load users right now.');
        }
        finally {
            setUsersLoading(false);
        }
    }, []);
    useEffect(() => {
        dispatch(fetchAdminAnalyticsOverview());
        dispatch(fetchProblems({ page: 0, size: 100 }));
        void loadAdminUsers('');
    }, [dispatch, loadAdminUsers]);
    const analyticsCards = useMemo(() => {
        if (!analyticsState.overview) {
            return [];
        }
        return [
            { label: 'Total Problems', value: analyticsState.overview.totalProblems },
            { label: 'Total Users', value: analyticsState.overview.totalUsers },
            { label: 'Total Submissions', value: analyticsState.overview.totalSubmissions },
            { label: 'Accepted Submissions', value: analyticsState.overview.totalAcceptedSubmissions },
            { label: 'Acceptance Rate', value: `${analyticsState.overview.acceptanceRatePercent.toFixed(2)}%` },
            { label: 'Live Rooms', value: analyticsState.overview.activeRooms },
            { label: 'Live Participants', value: analyticsState.overview.activeParticipants }
        ];
    }, [analyticsState.overview]);
    const onSubmit = async (event) => {
        event.preventDefault();
        setSubmitError(null);
        setSubmitSuccess(null);
        if (!form.title.trim() || !form.description.trim() || !form.topic.trim()) {
            setSubmitError('Title, description, topic and difficulty are required.');
            return;
        }
        if (!Number.isFinite(form.timeLimitMs) || form.timeLimitMs < 100) {
            setSubmitError('Time limit must be at least 100 ms.');
            return;
        }
        const shouldValidateTestCases = !editingProblemId || !preserveExistingTestCases;
        if (shouldValidateTestCases) {
            if (form.testCases.length === 0) {
                setSubmitError('At least one test case is required.');
                return;
            }
            const hasInvalidTestCase = form.testCases.some((testCase) => !testCase.inputData.trim() || !testCase.expectedOutput.trim());
            if (hasInvalidTestCase) {
                setSubmitError('Each test case must include both input and expected output.');
                return;
            }
        }
        setSubmitting(true);
        try {
            const payload = {
                title: form.title.trim(),
                description: form.description.trim(),
                difficulty: form.difficulty,
                topic: form.topic.trim(),
                examples: form.examples.trim() || undefined,
                constraintsData: form.constraintsData.trim() || undefined,
                timeLimitMs: Math.round(form.timeLimitMs),
                testCases: shouldValidateTestCases
                    ? form.testCases.map((testCase) => ({
                        inputData: testCase.inputData,
                        expectedOutput: testCase.expectedOutput
                    }))
                    : undefined
            };
            const saved = editingProblemId
                ? await dispatch(updateProblem({ id: editingProblemId, payload })).unwrap()
                : await dispatch(createProblem({ ...payload, testCases: payload.testCases || [] })).unwrap();
            setEditingProblemId(null);
            setPreserveExistingTestCases(false);
            setForm(initialFormState);
            setSubmitSuccess(editingProblemId
                ? `Problem updated successfully: ${saved.title} (${saved.slug})`
                : `Problem created successfully: ${saved.title} (${saved.slug})`);
            dispatch(fetchAdminAnalyticsOverview());
            dispatch(fetchProblems({ page: 0, size: 100 }));
        }
        catch (error) {
            setSubmitError(typeof error === 'string' ? error : editingProblemId ? 'Unable to update problem' : 'Unable to create problem');
        }
        finally {
            setSubmitting(false);
        }
    };
    const onStartEditProblem = (problem) => {
        setEditingProblemId(problem.id);
        setPreserveExistingTestCases(true);
        setSubmitError(null);
        setSubmitSuccess(`Editing "${problem.title}". Update fields and submit.`);
        setForm(mapProblemToForm(problem));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const onCancelEditProblem = () => {
        setEditingProblemId(null);
        setPreserveExistingTestCases(false);
        setForm(initialFormState);
        setSubmitError(null);
    };
    const onDeleteProblem = async (problem) => {
        const shouldDelete = window.confirm(`Delete problem "${problem.title}"? This action cannot be undone.`);
        if (!shouldDelete) {
            return;
        }
        setSubmitError(null);
        setSubmitSuccess(null);
        setDeletingProblemId(problem.id);
        try {
            await dispatch(deleteProblem(problem.id)).unwrap();
            if (editingProblemId === problem.id) {
                onCancelEditProblem();
            }
            setSubmitSuccess(`Problem deleted successfully: ${problem.title}`);
            dispatch(fetchAdminAnalyticsOverview());
            dispatch(fetchProblems({ page: 0, size: 100 }));
        }
        catch (error) {
            setSubmitError(typeof error === 'string' ? error : 'Unable to delete problem');
        }
        finally {
            setDeletingProblemId(null);
        }
    };
    const onSearchUsers = async (event) => {
        event.preventDefault();
        setUserRoleActionMessage(null);
        await loadAdminUsers(usersQuery);
    };
    const onUpdateUserRole = async (userId, nextRole) => {
        setUserRoleActionMessage(null);
        setUsersError(null);
        setUpdatingRoleUserId(userId);
        try {
            const response = await axiosClient.put(`/admin/users/${userId}/role`, {
                role: nextRole
            });
            setUsers((prevUsers) => prevUsers.map((user) => (user.id === userId ? response.data : user)));
            const actionLabel = nextRole === 'ADMIN' ? 'promoted to admin' : 'changed to user';
            setUserRoleActionMessage(`${response.data.fullName} was ${actionLabel}.`);
            dispatch(fetchAdminAnalyticsOverview());
        }
        catch {
            setUsersError('Unable to update user role right now.');
        }
        finally {
            setUpdatingRoleUserId(null);
        }
    };
    const onAssignRoomQuestion = async (event) => {
        event.preventDefault();
        setRoomAssignError(null);
        setRoomAssignSuccess(null);
        const normalizedRoomId = normalizeRoomId(roomIdInput);
        if (!normalizedRoomId) {
            setRoomAssignError('Provide a valid room ID.');
            return;
        }
        if (!roomProblemIdInput || roomProblemIdInput <= 0) {
            setRoomAssignError('Select a problem to assign.');
            return;
        }
        setAssigningRoomQuestion(true);
        try {
            const response = await axiosClient.put(`/rooms/${normalizedRoomId}/question`, {
                problemId: roomProblemIdInput
            });
            const assignedTitle = response.data.problemTitle || `#${response.data.problemId}`;
            setRoomAssignSuccess(`Assigned "${assignedTitle}" to room ${normalizedRoomId}.`);
            setRoomIdInput(normalizedRoomId);
        }
        catch {
            setRoomAssignError('Unable to assign room question right now.');
        }
        finally {
            setAssigningRoomQuestion(false);
        }
    };
    return (<section className="space-y-4">
      <header className="panel p-5">
        <h2 className="text-2xl font-semibold">Admin: Problem Management & Analytics</h2>
        <p className="mt-1 text-sm text-slate-400">Create DSA problems and monitor platform metrics in real-time.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <form onSubmit={onSubmit} className="panel space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">{editingProblemId ? 'Update Problem' : 'Create Problem'}</h3>
              {editingProblemId && (<button type="button" onClick={onCancelEditProblem} className="btn-secondary px-3 py-1 text-xs">
                  Cancel Edit
                </button>)}
            </div>

            <input value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} placeholder="Problem title" className="input-row w-full text-sm" required/>
            <textarea value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} placeholder="Problem description" className="input-row min-h-32 w-full text-sm" required/>
            <div className="grid gap-3 md:grid-cols-2">
              <select value={form.difficulty} onChange={(event) => setForm((prev) => ({ ...prev, difficulty: event.target.value }))} className="input-row text-sm">
                {DIFFICULTY_OPTIONS.map((difficulty) => (<option key={difficulty} value={difficulty}>
                    {difficulty}
                  </option>))}
              </select>
              <input value={form.topic} onChange={(event) => setForm((prev) => ({ ...prev, topic: event.target.value }))} placeholder="Topic (array, graph...)" className="input-row text-sm" required/>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Time Limit (ms)</label>
              <input type="number" min={100} step={100} value={form.timeLimitMs} onChange={(event) => setForm((prev) => ({
            ...prev,
            timeLimitMs: Number(event.target.value || 0)
        }))} className="input-row w-full text-sm"/>
            </div>
            <textarea value={form.examples} onChange={(event) => setForm((prev) => ({ ...prev, examples: event.target.value }))} placeholder="Examples (optional)" className="input-row min-h-24 w-full text-sm"/>
            <textarea value={form.constraintsData} onChange={(event) => setForm((prev) => ({ ...prev, constraintsData: event.target.value }))} placeholder="Constraints (optional)" className="input-row min-h-24 w-full text-sm"/>

            {editingProblemId && (<label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={preserveExistingTestCases} onChange={(event) => setPreserveExistingTestCases(event.target.checked)}/>
                Keep existing test cases for this problem
              </label>)}

            {(!editingProblemId || !preserveExistingTestCases) && (<div className="surface-soft space-y-3 p-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-200">Test Cases</h4>
                  <button type="button" onClick={() => setForm((prev) => ({
                ...prev,
                testCases: [...prev.testCases, { inputData: '', expectedOutput: '' }]
            }))} className="btn-secondary px-2 py-1 text-xs">
                    Add Test Case
                  </button>
                </div>

                {form.testCases.map((testCase, index) => (<div key={`test-case-${index}`} className="surface-soft space-y-2 p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Case #{index + 1}</p>
                      {form.testCases.length > 1 && (<button type="button" onClick={() => setForm((prev) => ({
                        ...prev,
                        testCases: prev.testCases.filter((_, caseIndex) => caseIndex !== index)
                    }))} className="btn-secondary border-rose-900 px-2 py-1 text-xs text-rose-300 hover:bg-rose-950/40">
                          Remove
                        </button>)}
                    </div>
                    <textarea value={testCase.inputData} onChange={(event) => setForm((prev) => ({
                    ...prev,
                    testCases: prev.testCases.map((item, caseIndex) => caseIndex === index ? { ...item, inputData: event.target.value } : item)
                }))} placeholder="Input" className="input-row min-h-20 w-full text-sm" required={!editingProblemId || !preserveExistingTestCases}/>
                    <textarea value={testCase.expectedOutput} onChange={(event) => setForm((prev) => ({
                    ...prev,
                    testCases: prev.testCases.map((item, caseIndex) => caseIndex === index ? { ...item, expectedOutput: event.target.value } : item)
                }))} placeholder="Expected output" className="input-row min-h-20 w-full text-sm" required={!editingProblemId || !preserveExistingTestCases}/>
                  </div>))}
              </div>)}

            {submitError && <p className="text-sm text-rose-400">{submitError}</p>}
            {submitSuccess && <p className="text-sm text-emerald-400">{submitSuccess}</p>}
            <div className="flex items-center gap-2">
              <button type="submit" disabled={submitting} className="btn-primary px-4 py-2 text-sm font-medium disabled:opacity-60">
                {submitting ? (editingProblemId ? 'Updating...' : 'Creating...') : editingProblemId ? 'Update Problem' : 'Create Problem'}
              </button>
              {editingProblemId && (<button type="button" onClick={onCancelEditProblem} className="btn-secondary px-4 py-2 text-sm">
                  Reset
                </button>)}
            </div>
          </form>

          <form onSubmit={onAssignRoomQuestion} className="panel space-y-3 p-4">
            <h3 className="text-lg font-semibold">Assign Question To Room</h3>
            <p className="text-xs text-slate-400">
              Admins can set one problem for a specific interview room. Participants in that room will get the same practice question.
            </p>
            <input value={roomIdInput} onChange={(event) => setRoomIdInput(event.target.value)} placeholder="Room ID (e.g., room-abc123)" className="input-row w-full text-sm" required/>
            <select value={roomProblemIdInput ?? ''} onChange={(event) => setRoomProblemIdInput(Number(event.target.value || 0) || null)} className="input-row w-full text-sm" required>
              <option value="">Select problem</option>
              {problemsState.items.map((problem) => (<option key={problem.id} value={problem.id}>
                  {problem.title} ({problem.difficulty})
                </option>))}
            </select>
            {roomAssignError && <p className="text-sm text-rose-400">{roomAssignError}</p>}
            {roomAssignSuccess && <p className="text-sm text-emerald-400">{roomAssignSuccess}</p>}
            <button type="submit" disabled={assigningRoomQuestion} className="btn-primary px-4 py-2 text-sm font-medium disabled:opacity-60">
              {assigningRoomQuestion ? 'Assigning...' : 'Assign To Room'}
            </button>
          </form>
        </div>

        <section className="panel space-y-3 p-4">
          <h3 className="text-lg font-semibold">Analytics Overview</h3>
          {analyticsState.loading && <p className="text-sm text-slate-400">Loading analytics...</p>}
          {analyticsState.error && <p className="text-sm text-rose-400">{analyticsState.error}</p>}
          {!analyticsState.loading && !analyticsState.error && analyticsCards.length > 0 && (<div className="grid grid-cols-2 gap-2">
              {analyticsCards.map((card) => (<div key={card.label} className="kpi-tile">
                  <p className="kpi-label">{card.label}</p>
                  <p className="kpi-value">{card.value}</p>
                </div>))}
            </div>)}

          {analyticsState.overview && (<>
              <div className="surface-soft p-3">
                <h4 className="text-sm font-semibold text-slate-200">Problems by Difficulty</h4>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {analyticsState.overview.problemsByDifficulty.map((item) => (<li key={item.difficulty} className="flex items-center justify-between">
                      <span>{item.difficulty}</span>
                      <span>{item.totalProblems}</span>
                    </li>))}
                  {analyticsState.overview.problemsByDifficulty.length === 0 && (<li className="text-slate-500">No problem analytics available yet.</li>)}
                </ul>
              </div>

              <div className="surface-soft p-3">
                <h4 className="text-sm font-semibold text-slate-200">Top Solved Problems</h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {analyticsState.overview.topSolvedProblems.map((problem) => (<li key={problem.problemId} className="surface-soft px-2 py-2">
                      <Link className="font-medium link-accent" to={`/problems/slug/${problem.slug}`}>
                        {problem.title}
                      </Link>
                      <p className="text-xs text-slate-400">
                        Solvers: {problem.uniqueSolvers} • Accepted submissions: {problem.acceptedSubmissions}
                      </p>
                    </li>))}
                  {analyticsState.overview.topSolvedProblems.length === 0 && (<li className="text-slate-500">No solved problem data yet.</li>)}
                </ul>
              </div>
            </>)}
        </section>
      </div>

      <section className="panel p-4">
        <h3 className="text-lg font-semibold">Recent Problems</h3>
        {problemsState.loading ? (<p className="mt-2 text-sm text-slate-400">Loading problems...</p>) : (<ul className="mt-2 divide-y divide-slate-800">
            {problemsState.items.map((problem) => (<li key={problem.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-100">{problem.title}</p>
                  <p className="text-xs text-slate-400">
                    {problem.difficulty} • {problem.topic}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Link className="link-accent text-sm" to={`/problems/slug/${problem.slug}`}>
                    View
                  </Link>
                  <button type="button" onClick={() => onStartEditProblem(problem)} className="btn-secondary px-2 py-1 text-xs">
                    Edit
                  </button>
                  <button type="button" onClick={() => void onDeleteProblem(problem)} disabled={deletingProblemId === problem.id} className="btn-secondary border-rose-900 px-2 py-1 text-xs text-rose-300 hover:bg-rose-950/40 disabled:opacity-60">
                    {deletingProblemId === problem.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </li>))}
            {problemsState.items.length === 0 && <li className="py-3 text-sm text-slate-500">No problems found.</li>}
          </ul>)}
      </section>

      <section className="panel space-y-3 p-4">
        <h3 className="text-lg font-semibold">Admin Access Management</h3>
        <p className="text-xs text-slate-400">Promote users to admin or revoke admin access for non-critical accounts.</p>

        <form onSubmit={onSearchUsers} className="grid gap-2 md:grid-cols-[1fr_auto_auto]">
          <input value={usersQuery} onChange={(event) => setUsersQuery(event.target.value)} placeholder="Search by name or email" className="input-row w-full text-sm"/>
          <button type="submit" className="btn-secondary px-3 py-2 text-sm" disabled={usersLoading}>
            {usersLoading ? 'Searching...' : 'Search'}
          </button>
          <button type="button" className="btn-secondary px-3 py-2 text-sm" onClick={() => {
            setUsersQuery('');
            void loadAdminUsers('');
        }} disabled={usersLoading}>
            Refresh
          </button>
        </form>

        {usersError && <p className="text-sm text-rose-400">{usersError}</p>}
        {userRoleActionMessage && <p className="text-sm text-emerald-400">{userRoleActionMessage}</p>}

        {usersLoading ? (<p className="text-sm text-slate-400">Loading users...</p>) : (<ul className="divide-y divide-slate-800">
            {users.map((user) => {
                const isCurrentAdmin = currentUser?.id === user.id;
                const isAdmin = user.role === 'ADMIN';
                const nextRole = isAdmin ? 'USER' : 'ADMIN';
                return (<li key={user.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-slate-100">{user.fullName}</p>
                    <p className="text-xs text-slate-400">
                      {user.email} • {user.role}
                    </p>
                  </div>
                  <button type="button" disabled={isCurrentAdmin || updatingRoleUserId === user.id} onClick={() => void onUpdateUserRole(user.id, nextRole)} className="btn-secondary px-3 py-1 text-xs disabled:opacity-50">
                    {isCurrentAdmin
                        ? 'Current Account'
                        : updatingRoleUserId === user.id
                            ? 'Updating...'
                            : isAdmin
                                ? 'Remove Admin'
                                : 'Make Admin'}
                  </button>
                </li>);
            })}
            {users.length === 0 && <li className="py-3 text-sm text-slate-500">No users found.</li>}
          </ul>)}
      </section>
    </section>);
}
