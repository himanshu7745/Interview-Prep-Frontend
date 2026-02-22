import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { fetchProblems } from '@features/problems/problemsThunks';
import { setProblemQuery } from '@features/problems/problemsSlice';
import { fetchMyAttemptedProblems, fetchMySolvedProblems } from '@features/submissions/submissionThunks';

const DIFFICULTY_OPTIONS = ['EASY', 'MEDIUM', 'HARD'];

function renderStatusBadge(problemId, solvedSet, attemptedSet) {
  if (solvedSet.has(problemId)) {
    return (
      <span className="rounded border border-emerald-700/60 bg-emerald-950/40 px-2 py-1 text-xs font-medium text-emerald-300">
        Solved
      </span>
    );
  }

  if (attemptedSet.has(problemId)) {
    return (
      <span className="rounded border border-amber-700/60 bg-amber-950/40 px-2 py-1 text-xs font-medium text-amber-300">
        Attempted
      </span>
    );
  }

  return (
    <span className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-medium text-slate-300">
      Not Attempted
    </span>
  );
}

export default function ProblemsPage() {
  const dispatch = useAppDispatch();
  const problemsState = useAppSelector((state) => state.problems);
  const solvedProblemIds = useAppSelector((state) => state.submissions.solvedProblemIds);
  const attemptedProblemIds = useAppSelector((state) => state.submissions.attemptedProblemIds);

  const [topicInput, setTopicInput] = useState(problemsState.query.topic ?? '');

  useEffect(() => {
    dispatch(fetchProblems(problemsState.query));
  }, [dispatch, problemsState.query]);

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

  const canPrev = useMemo(() => problemsState.page > 0, [problemsState.page]);
  const canNext = useMemo(
    () => problemsState.page + 1 < problemsState.totalPages,
    [problemsState.page, problemsState.totalPages]
  );

  const solvedSet = useMemo(() => new Set(solvedProblemIds), [solvedProblemIds]);
  const attemptedSet = useMemo(() => new Set(attemptedProblemIds), [attemptedProblemIds]);

  return (
    <section className="space-y-5">
      <div className="panel p-4 md:p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="section-title">Problem Explorer</h2>
          <span className="chip chip-soft">{problemsState.totalElements || 0} total</span>
        </div>
        <p className="section-subtitle">Filter by difficulty and topic, then jump directly into practice.</p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Difficulty</label>
            <select
              className="input-row min-w-36"
              value={problemsState.query.difficulty ?? ''}
              onChange={(event) => {
                dispatch(
                  setProblemQuery({
                    difficulty: event.target.value || undefined,
                    page: 0
                  })
                );
              }}
            >
              <option value="">All</option>
              {DIFFICULTY_OPTIONS.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {difficulty}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Topic</label>
            <input
              className="input-row"
              value={topicInput}
              onChange={(event) => setTopicInput(event.target.value)}
              placeholder="array, graph..."
            />
          </div>

          <button
            type="button"
            className="btn-primary px-3 py-2 text-sm"
            onClick={() => dispatch(setProblemQuery({ topic: topicInput || undefined, page: 0 }))}
          >
            Apply Filters
          </button>
        </div>
      </div>

      <div className="panel overflow-hidden">
        {problemsState.loading ? (
          <div className="p-6 text-sm text-slate-400">Loading problems...</div>
        ) : (
          <ul className="space-y-2 p-2">
            {problemsState.items.map((problem) => (
              <li
                key={problem.id}
                className="surface-soft flex flex-col gap-3 p-4 transition hover:border-cyan-400/35 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-slate-100">{problem.title}</h3>
                    {renderStatusBadge(problem.id, solvedSet, attemptedSet)}
                  </div>
                  <p className="text-xs text-slate-400">
                    {problem.topic} • {problem.difficulty}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link className="btn-secondary px-3 py-1.5 text-xs" to={`/problems/slug/${problem.slug}`}>
                    View
                  </Link>
                  <Link className="btn-primary px-3 py-1.5 text-xs" to={`/practice?problemId=${problem.id}&language=cpp`}>
                    Practice
                  </Link>
                </div>
              </li>
            ))}
            {problemsState.items.length === 0 && <li className="p-4 text-sm text-slate-500">No problems found.</li>}
          </ul>
        )}
      </div>

      <div className="panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm text-slate-400">
        <p>
          Page {problemsState.page + 1} / {Math.max(problemsState.totalPages, 1)}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-secondary px-3 py-1 disabled:opacity-40"
            disabled={!canPrev}
            onClick={() => dispatch(setProblemQuery({ page: problemsState.page - 1 }))}
          >
            Prev
          </button>
          <button
            type="button"
            className="btn-secondary px-3 py-1 disabled:opacity-40"
            disabled={!canNext}
            onClick={() => dispatch(setProblemQuery({ page: problemsState.page + 1 }))}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
