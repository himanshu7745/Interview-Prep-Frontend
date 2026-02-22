import Editor from '@monaco-editor/react';
import { SUBMISSION_LANGUAGE_OPTIONS, formatSubmissionLanguage, getMonacoLanguage } from '@shared/constants/submissionLanguage';
export default function CodeEditorPanel({ language, onLanguageChange, code, onCodeChange, onSubmit, isSubmitting, submitDisabled }) {
    return (<section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Code Editor</h3>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="text-slate-400">Language</span>
            <select value={language} onChange={(event) => onLanguageChange(event.target.value)} className="input-row py-1 text-sm text-slate-100">
              {SUBMISSION_LANGUAGE_OPTIONS.map((option) => (<option key={option.value} value={option.value}>
                  {option.label}
                </option>))}
            </select>
          </label>
          <button type="button" onClick={onSubmit} disabled={submitDisabled || isSubmitting} className="btn-primary px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? 'Submitting...' : `Submit ${formatSubmissionLanguage(language)} Code`}
          </button>
        </div>
      </div>
      <Editor height="28rem" language={getMonacoLanguage(language)} value={code} theme="vs-dark" onChange={(value) => onCodeChange(value || '')} options={{
            minimap: { enabled: false },
            fontSize: 14,
            automaticLayout: true,
            wordWrap: 'on'
        }}/>
    </section>);
}
