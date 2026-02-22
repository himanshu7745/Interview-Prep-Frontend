import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { fetchProblemBySlug } from '@features/problems/problemsThunks';
import { clearSelectedProblem } from '@features/problems/problemsSlice';
import { fetchMySolvedProblems, fetchProblemLeaderboard } from '@features/submissions/submissionThunks';
import { clearProblemLeaderboard } from '@features/submissions/submissionsSlice';
import { SUBMISSION_LANGUAGE_OPTIONS } from '@shared/constants/submissionLanguage';
export default function ProblemDetailPage() {
    const { slug } = useParams();
    const dispatch = useAppDispatch();
    const problem = useAppSelector((state) => state.problems.selectedProblem);
    const loading = useAppSelector((state) => state.problems.loading);
    const leaderboard = useAppSelector((state) => state.submissions.leaderboard);
    const leaderboardLoading = useAppSelector((state) => state.submissions.leaderboardLoading);
    const leaderboardError = useAppSelector((state) => state.submissions.leaderboardError);
    const solvedProblemIds = useAppSelector((state) => state.submissions.solvedProblemIds);
    const solvedLoaded = useAppSelector((state) => state.submissions.solvedLoaded);
    const solvedLoading = useAppSelector((state) => state.submissions.solvedLoading);
    const [selectedLanguage, setSelectedLanguage] = useState('cpp');
    const isSolved = Boolean(problem?.id && solvedProblemIds.includes(problem.id));
    useEffect(() => {
        if (slug) {
            dispatch(fetchProblemBySlug(slug));
        }
        return () => {
            dispatch(clearSelectedProblem());
            dispatch(clearProblemLeaderboard());
        };
    }, [dispatch, slug]);
    useEffect(() => {
        if (!problem?.id) {
            return;
        }
        dispatch(fetchProblemLeaderboard({ problemId: problem.id, limit: 10 }));
    }, [dispatch, problem?.id]);
    useEffect(() => {
        if (!solvedLoaded && !solvedLoading) {
            dispatch(fetchMySolvedProblems());
        }
    }, [dispatch, solvedLoaded, solvedLoading]);
    if (loading || !problem) {
        return <div className="panel p-5 text-slate-400">Loading problem details...</div>;
    }
    return (<section className="space-y-4">
      <header className="panel p-5">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-semibold">{problem.title}</h2>
          {isSolved && (<span className="rounded border border-emerald-700/60 bg-emerald-950/40 px-2 py-1 text-xs font-medium text-emerald-300">
              Solved
            </span>)}
        </div>
        <p className="mt-2 text-sm text-slate-400">
          {problem.topic} • {problem.difficulty}
        </p>
        <p className="mt-1 text-sm text-slate-400">Time Limit: {problem.timeLimitMs ?? 2000} ms per test case</p>
        <p className="mt-1 text-xs text-slate-500">Your status: {isSolved ? 'Solved' : 'Unsolved'}</p>
      </header>
      <article className="panel whitespace-pre-wrap p-5 text-sm leading-6 text-slate-200">
        {problem.description}
      </article>
      {problem.examples && (<article className="panel whitespace-pre-wrap p-5 text-sm leading-6 text-slate-200">
          <h3 className="mb-2 font-semibold">Examples</h3>
          {problem.examples}
        </article>)}
      <section className="panel p-5">
        <h3 className="text-base font-semibold">Leaderboard</h3>
        {leaderboardLoading ? (<p className="mt-2 text-sm text-slate-400">Loading leaderboard...</p>) : leaderboardError ? (<p className="mt-2 text-sm text-rose-400">{leaderboardError}</p>) : (<>
            <p className="mt-2 text-sm text-slate-300">
              {leaderboard?.totalSolvers ?? 0} users have solved this problem.
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {(leaderboard?.leaderboard || []).map((entry, index) => (<li key={entry.userId} className="surface-soft px-3 py-2">
                  <span className="font-medium text-slate-100">#{index + 1} {entry.fullName}</span>
                  <span className="ml-2 text-slate-400">
                    Accepted: {entry.acceptedSubmissions} • Best score: {entry.bestScore ?? 'N/A'} • Best runtime:{' '}
                    {entry.bestRuntimeMs ?? 'N/A'} ms
                  </span>
                </li>))}
              {(leaderboard?.leaderboard.length || 0) === 0 && (<li className="text-slate-500">No accepted submissions yet.</li>)}
            </ul>
          </>)}
      </section>
      <div className="panel flex flex-wrap items-center gap-3 p-4">
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <span className="text-slate-400">Language</span>
          <select value={selectedLanguage} onChange={(event) => setSelectedLanguage(event.target.value)} className="input-row py-1 text-sm">
            {SUBMISSION_LANGUAGE_OPTIONS.map((option) => (<option key={option.value} value={option.value}>
                {option.label}
              </option>))}
          </select>
        </label>
        <Link to={`/room/${problem.slug}?problemId=${problem.id}&language=${selectedLanguage}`} className="btn-primary px-4 py-2 text-sm font-medium">
          Open Interview Room
        </Link>
        <Link to={`/practice?problemId=${problem.id}&language=${selectedLanguage}`} className="btn-secondary px-4 py-2 text-sm font-medium">
          Practice Without Room
        </Link>
        <Link to="/problems" className="text-sm link-accent">
          Back to Problems
        </Link>
      </div>
    </section>);
}
