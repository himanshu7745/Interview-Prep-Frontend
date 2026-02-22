export default function RoomFullModal({ open, roomId, onCreateRoom, onClose }) {
    if (!open) {
        return null;
    }
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="panel w-full max-w-md p-5 shadow-2xl">
        <h3 className="text-lg font-semibold text-rose-300">Room Full</h3>
        <p className="mt-2 text-sm text-slate-300">
          Room <span className="font-medium text-slate-100">{roomId}</span> already has 2 participants.
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Create a new room to continue your interview session immediately.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary px-3 py-2 text-sm">
            Close
          </button>
          <button type="button" onClick={onCreateRoom} className="btn-primary px-3 py-2 text-sm font-medium">
            Create New Room
          </button>
        </div>
      </div>
    </div>);
}
