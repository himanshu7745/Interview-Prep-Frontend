import React from 'react';
export class AppErrorBoundary extends React.Component {
    constructor() {
        super(...arguments);
        this.state = {
            hasError: false,
            errorMessage: ''
        };
    }
    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            errorMessage: error.message
        };
    }
    componentDidCatch(error, errorInfo) {
        console.error('Application crashed:', error, errorInfo);
    }
    render() {
        if (this.state.hasError) {
            return (<div className="grid min-h-screen place-items-center bg-slate-950 p-6 text-slate-100">
          <div className="w-full max-w-xl rounded border border-rose-700/50 bg-slate-900 p-5">
            <h1 className="text-xl font-semibold text-rose-400">Frontend Runtime Error</h1>
            <p className="mt-2 text-sm text-slate-300">
              The app hit an unexpected error. Open browser console for details.
            </p>
            <pre className="mt-3 overflow-x-auto rounded bg-slate-950 p-3 text-xs text-rose-300">
              {this.state.errorMessage}
            </pre>
            <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded bg-rose-700 px-3 py-2 text-sm hover:bg-rose-600">
              Reload App
            </button>
          </div>
        </div>);
        }
        return this.props.children;
    }
}
