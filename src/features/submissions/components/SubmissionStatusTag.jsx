function getStatusAppearance(status) {
    switch (status) {
        case 'PASSED':
            return {
                label: 'Accepted',
                className: 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300'
            };
        case 'FAILED':
            return {
                label: 'Failed',
                className: 'border-rose-700/60 bg-rose-950/40 text-rose-300'
            };
        case 'ERROR':
            return {
                label: 'Error',
                className: 'border-amber-700/60 bg-amber-950/40 text-amber-300'
            };
        case 'RUNNING':
            return {
                label: 'Running',
                className: 'border-sky-700/60 bg-sky-950/40 text-sky-300'
            };
        case 'PENDING':
        default:
            return {
                label: 'Pending',
                className: 'border-slate-700 bg-slate-800 text-slate-200'
            };
    }
}
export default function SubmissionStatusTag({ status }) {
    const appearance = getStatusAppearance(status);
    return (<span className={`inline-flex items-center rounded border px-2 py-1 text-xs font-semibold ${appearance.className}`}>
      {appearance.label}
    </span>);
}
