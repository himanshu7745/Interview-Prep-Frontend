import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '@shared/hooks/redux';
import { fetchMySubmissions } from '@features/submissions/submissionThunks';
import { formatSubmissionLanguage } from '@shared/constants/submissionLanguage';
import SubmissionStatusTag from '@features/submissions/components/SubmissionStatusTag';

export default function SubmissionsPage() {
  const dispatch = useAppDispatch();
  const submissions = useAppSelector((state) => state.submissions.items);
  const loading = useAppSelector((state) => state.submissions.loading);

  useEffect(() => {
    dispatch(fetchMySubmissions({ page: 0, size: 20 }));
  }, [dispatch]);

  return (
    <section className="space-y-5">
      <div className="panel p-5">
        <h2 className="text-2xl font-semibold text-slate-50">My Submissions</h2>
        <p className="mt-1 text-sm muted">Track verdicts, runtime and score history for every attempt.</p>
      </div>

      <div className="panel overflow-hidden">
        {loading ? (
          <div className="p-5 text-sm text-slate-400">Loading submissions...</div>
        ) : (
          <ul className="space-y-2 p-2">
            {submissions.map((submission) => (
              <li key={submission.id} className="surface-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-slate-100">{submission.problemTitle}</h3>
                    {submission.status === 'PASSED' && (
                      <span className="rounded border border-emerald-700/60 bg-emerald-950/40 px-2 py-1 text-xs font-medium text-emerald-300">
                        Solved
                      </span>
                    )}
                  </div>
                  <SubmissionStatusTag status={submission.status} />
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {formatSubmissionLanguage(submission.language)} • Score: {submission.score ?? 'N/A'} • Runtime:{' '}
                  {submission.runtimeMs ?? 'N/A'} ms
                </p>
              </li>
            ))}
            {submissions.length === 0 && <li className="p-4 text-sm text-slate-500">No submissions yet.</li>}
          </ul>
        )}
      </div>
    </section>
  );
}
