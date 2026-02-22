import { Link } from 'react-router-dom';
export default function NotFoundPage() {
    return (<div className="grid min-h-[60vh] place-items-center">
      <div className="panel max-w-md p-6 text-center">
        <h2 className="text-2xl font-semibold">Page Not Found</h2>
        <p className="mt-2 text-slate-400">The page you requested does not exist.</p>
        <Link to="/" className="btn-primary mt-4 inline-block px-4 py-2 text-sm">
          Go to Dashboard
        </Link>
      </div>
    </div>);
}
