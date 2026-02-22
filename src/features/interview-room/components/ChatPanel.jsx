import { useMemo, useState } from 'react';
export default function ChatPanel({ messages, currentUserId, onSend }) {
    const [message, setMessage] = useState('');
    const chatMessages = useMemo(() => messages.filter((item) => item.type === 'CHAT' || item.type === 'JOIN' || item.type === 'LEAVE'), [messages]);
    const handleSubmit = (event) => {
        event.preventDefault();
        const value = message.trim();
        if (!value) {
            return;
        }
        onSend(value);
        setMessage('');
    };
    return (<section className="panel flex h-[28rem] flex-col overflow-hidden">
      <h3 className="border-b border-slate-800 px-4 py-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Room Chat</h3>
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {chatMessages.map((chat, index) => (<div key={`${chat.senderId}-${chat.timestamp}-${index}`} className={`rounded-xl border px-3 py-2 text-sm ${chat.senderId === currentUserId ? 'border-cyan-500/30 bg-cyan-950/25' : 'border-slate-800 bg-slate-900/90'}`}>
            <p className="text-xs text-slate-400">{chat.senderName}</p>
            <p>{chat.type === 'CHAT' ? chat.message : `${chat.senderName} ${chat.type === 'JOIN' ? 'joined' : 'left'} the room`}</p>
          </div>))}
        {chatMessages.length === 0 && <p className="text-sm text-slate-500">No messages yet.</p>}
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-800 p-3">
        <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Type message..." className="input-row flex-1 text-sm"/>
        <button type="submit" className="btn-primary px-3 py-2 text-sm">
          Send
        </button>
      </form>
    </section>);
}
