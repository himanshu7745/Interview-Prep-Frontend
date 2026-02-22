export default function ParticipantsPanel({ participants, currentUserAccountId }) {
    const isCurrentUserPresent = Boolean(currentUserAccountId && participants.some((participant) => participant.senderUserId === currentUserAccountId));
    return (<section className="panel p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Participants</h3>
      <p className="mb-3 text-xs text-slate-500">
        {isCurrentUserPresent ? 'You are currently in this room.' : 'You are not currently in this room.'}
      </p>
      <ul className="space-y-2 text-sm">
        {participants.map((participant) => (<li key={participant.userId} className="surface-soft px-3 py-2">
            {participant.username}
          </li>))}
        {participants.length === 0 && <li className="text-slate-500">No participants connected.</li>}
      </ul>
    </section>);
}
