import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { axiosClient } from '@shared/api/axiosClient';
import { createSubmission, fetchMySolvedProblems, fetchSubmissionById } from '@features/submissions/submissionThunks';
import SubmissionStatusTag from '@features/submissions/components/SubmissionStatusTag';
import CodeEditorPanel from '@features/interview-room/components/CodeEditorPanel';
import { formatSubmissionLanguage, getStarterCode, normalizeSubmissionLanguage } from '@shared/constants/submissionLanguage';
const SUBMISSION_POLL_INTERVAL_MS = 1500;
const SUBMISSION_MAX_POLL_DURATION_MS = 10 * 60 * 1000;
function parseProblemId(value) {
    const parsed = Number(value || 0);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        return null;
    }
    return parsed;
}
function isTerminalSubmissionStatus(status) {
    return status === 'PASSED' || status === 'FAILED' || status === 'ERROR';
}
function createInitialLanguageDrafts() {
    return {
        c: getStarterCode('c'),
        cpp: getStarterCode('cpp'),
        python: getStarterCode('python')
    };
}
export default function PracticePage() {
    const dispatch = useAppDispatch();
    const submissionsState = useAppSelector((state) => state.submissions);
    const [searchParams, setSearchParams] = useSearchParams();
    const queryProblemId = useMemo(() => parseProblemId(searchParams.get('problemId')), [searchParams]);
    const queryLanguage = useMemo(() => normalizeSubmissionLanguage(searchParams.get('language')), [searchParams]);
    const [availableProblems, setAvailableProblems] = useState([]);
    const [selectedProblemId, setSelectedProblemId] = useState(queryProblemId);
    const [selectedProblem, setSelectedProblem] = useState(null);
    const [loadingProblems, setLoadingProblems] = useState(false);
    const [loadingProblemDetail, setLoadingProblemDetail] = useState(false);
    const [pageError, setPageError] = useState(null);
    const [language, setLanguage] = useState(queryLanguage);
    const [languageDrafts, setLanguageDrafts] = useState(createInitialLanguageDrafts);
    const [code, setCode] = useState(() => getStarterCode(queryLanguage));
    const solvedSet = useMemo(() => new Set(submissionsState.solvedProblemIds), [submissionsState.solvedProblemIds]);
    const selectedProblemSolved = Boolean(selectedProblemId && solvedSet.has(selectedProblemId));
    const syncSearchParams = useCallback((problemId, nextLanguage) => {
        const nextSearchParams = new URLSearchParams(searchParams);
        if (problemId && problemId > 0) {
            nextSearchParams.set('problemId', String(problemId));
        }
        else {
            nextSearchParams.delete('problemId');
        }
        nextSearchParams.set('language', nextLanguage);
        setSearchParams(nextSearchParams, { replace: true });
    }, [searchParams, setSearchParams]);
    useEffect(() => {
        if (queryProblemId !== selectedProblemId) {
            setSelectedProblemId(queryProblemId);
        }
    }, [queryProblemId, selectedProblemId]);
    useEffect(() => {
        if (queryLanguage === language) {
            return;
        }
        setLanguage(queryLanguage);
        setCode(languageDrafts[queryLanguage] || getStarterCode(queryLanguage));
    }, [language, languageDrafts, queryLanguage]);
    useEffect(() => {
        if (!submissionsState.solvedLoaded && !submissionsState.solvedLoading) {
            dispatch(fetchMySolvedProblems());
        }
    }, [dispatch, submissionsState.solvedLoaded, submissionsState.solvedLoading]);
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
                if (!selectedProblemId && response.data.content.length > 0) {
                    const firstProblemId = response.data.content[0].id;
                    setSelectedProblemId(firstProblemId);
                    syncSearchParams(firstProblemId, language);
                }
            }
            catch {
                if (cancelled) {
                    return;
                }
                setPageError('Unable to load problems for practice');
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
    }, [language, selectedProblemId, syncSearchParams]);
    useEffect(() => {
        if (!selectedProblemId) {
            setSelectedProblem(null);
            return;
        }
        let cancelled = false;
        setLoadingProblemDetail(true);
        const loadProblemDetail = async () => {
            try {
                const response = await axiosClient.get(`/problems/${selectedProblemId}`);
                if (cancelled) {
                    return;
                }
                setSelectedProblem(response.data);
            }
            catch {
                if (cancelled) {
                    return;
                }
                setSelectedProblem(null);
                setPageError('Unable to load selected problem details');
            }
            finally {
                if (!cancelled) {
                    setLoadingProblemDetail(false);
                }
            }
        };
        void loadProblemDetail();
        return () => {
            cancelled = true;
        };
    }, [selectedProblemId]);
    const handleProblemChange = (nextProblemId) => {
        setSelectedProblemId(nextProblemId);
        syncSearchParams(nextProblemId, language);
    };
    const handleLanguageChange = (nextLanguage) => {
        setLanguageDrafts((previousDrafts) => {
            const nextDrafts = {
                ...previousDrafts,
                [language]: code
            };
            setCode(nextDrafts[nextLanguage] || getStarterCode(nextLanguage));
            return nextDrafts;
        });
        setLanguage(nextLanguage);
        syncSearchParams(selectedProblemId, nextLanguage);
    };
    const handleCodeChange = (nextCode) => {
        setCode(nextCode);
        setLanguageDrafts((previousDrafts) => ({
            ...previousDrafts,
            [language]: nextCode
        }));
    };
    const handleSubmit = async () => {
        if (!selectedProblemId) {
            setPageError('Select a problem before submitting');
            return;
        }
        setPageError(null);
        try {
            const created = await dispatch(createSubmission({
                problemId: selectedProblemId,
                language,
                code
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
                setPageError('Submission is still running. Open Submissions page to view final verdict.');
            }
        }
        catch (error) {
            setPageError(typeof error === 'string' ? error : 'Failed to submit code');
        }
    };
    return (<section className="space-y-4">
      <header className="panel p-5">
        <h2 className="text-2xl font-semibold">Practice Without Room</h2>
        <p className="mt-1 text-sm text-slate-400">
          Pick any DSA question and submit directly without creating or joining an interview room.
        </p>
      </header>

      <section className="panel p-4">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
          <label className="text-sm text-slate-300">
            <span className="mb-1 block text-xs text-slate-400">Practice Problem</span>
            <select value={selectedProblemId ?? ''} onChange={(event) => handleProblemChange(Number(event.target.value))} className="input-row w-full text-sm" disabled={loadingProblems || availableProblems.length === 0}>
              {!selectedProblemId && <option value="">Select problem</option>}
              {availableProblems.map((problem) => (<option key={problem.id} value={problem.id}>
                  {problem.title} ({problem.difficulty}){solvedSet.has(problem.id) ? ' • Solved' : ''}
                </option>))}
            </select>
          </label>
          <div className="flex items-end">
            <Link to="/problems" className="btn-secondary px-3 py-2 text-sm">
              Browse All Problems
            </Link>
          </div>
        </div>

        {pageError && <p className="mt-3 text-sm text-rose-400">{pageError}</p>}
        {submissionsState.selectedSubmission && (<div className="mt-3 flex items-center gap-2 text-sm text-slate-300">
            <span>Last submission:</span>
            <SubmissionStatusTag status={submissionsState.selectedSubmission.status}/>
            <span>({formatSubmissionLanguage(submissionsState.selectedSubmission.language)})</span>
          </div>)}
        {submissionsState.selectedSubmission?.feedback && (<p className="mt-1 whitespace-pre-wrap text-xs text-slate-300">{submissionsState.selectedSubmission.feedback}</p>)}
      </section>

      {loadingProblemDetail ? (<div className="panel p-4 text-sm text-slate-400">Loading problem...</div>) : selectedProblem ? (<article className="panel space-y-3 p-4">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-slate-100">{selectedProblem.title}</h3>
            {selectedProblemSolved && (<span className="rounded border border-emerald-700/60 bg-emerald-950/40 px-2 py-1 text-xs font-medium text-emerald-300">
                Solved
              </span>)}
          </div>
          <p className="text-sm text-slate-400">
            {selectedProblem.topic} • {selectedProblem.difficulty} • Time Limit: {selectedProblem.timeLimitMs ?? 2000} ms
          </p>
          <p className="whitespace-pre-wrap text-sm text-slate-200">{selectedProblem.description}</p>
          {selectedProblem.examples && (<div>
              <h4 className="mb-1 text-sm font-semibold text-slate-300">Examples</h4>
              <p className="whitespace-pre-wrap text-sm text-slate-300">{selectedProblem.examples}</p>
            </div>)}
        </article>) : (<div className="panel p-4 text-sm text-slate-500">
          Select a problem to start practicing.
        </div>)}

      <CodeEditorPanel language={language} onLanguageChange={handleLanguageChange} code={code} onCodeChange={handleCodeChange} onSubmit={handleSubmit} isSubmitting={submissionsState.creating} submitDisabled={!selectedProblemId}/>
    </section>);
}
