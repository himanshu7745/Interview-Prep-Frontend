import { useEffect, useMemo, useRef, useState } from 'react';
const WEBRTC_CONFIG = {
    iceServers: [
        {
            urls: ['stun:stun.l.google.com:19302']
        }
    ]
};
export default function VideoCallPanel({ roomId, currentUserId, currentUserName, participants, incomingSignal, onSignalHandled, onSendSignal }) {
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const localStreamRef = useRef(null);
    const remoteStreamRef = useRef(null);
    const peerConnectionRef = useRef(null);
    const remotePeerIdRef = useRef(null);
    const remotePeerNameRef = useRef(null);
    const processingSignalRef = useRef(false);
    const pendingIceCandidatesRef = useRef([]);
    const [error, setError] = useState(null);
    const [callStatus, setCallStatus] = useState('Idle');
    const [isJoining, setIsJoining] = useState(false);
    const [audioEnabled, setAudioEnabled] = useState(true);
    const [videoEnabled, setVideoEnabled] = useState(true);
    const hasOtherParticipants = useMemo(() => participants.some((participant) => participant.userId !== currentUserId), [participants, currentUserId]);
    useEffect(() => {
        return () => {
            void stopCall(false);
            stopLocalStream();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    useEffect(() => {
        if (!incomingSignal || processingSignalRef.current) {
            return;
        }
        processingSignalRef.current = true;
        const processSignal = async () => {
            try {
                await handleIncomingSignal(incomingSignal);
            }
            finally {
                onSignalHandled();
                processingSignalRef.current = false;
            }
        };
        void processSignal();
    }, [incomingSignal, onSignalHandled]);
    useEffect(() => {
        if (!remotePeerIdRef.current) {
            return;
        }
        const peerStillInRoom = participants.some((participant) => participant.userId === remotePeerIdRef.current);
        if (peerStillInRoom) {
            return;
        }
        void stopCall(false);
        setCallStatus('Peer left the room');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [participants]);
    const setLocalVideo = (stream) => {
        if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
            if (stream) {
                void localVideoRef.current.play().catch(() => {
                    // Browser autoplay policies may block until user interaction.
                });
            }
        }
    };
    const setRemoteVideo = (stream) => {
        if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = stream;
            if (stream) {
                void remoteVideoRef.current.play().catch(() => {
                    // Browser autoplay policies may block until user interaction.
                });
            }
        }
    };
    const stopLocalStream = () => {
        if (!localStreamRef.current) {
            return;
        }
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
        setLocalVideo(null);
    };
    const clearRemoteStream = () => {
        if (remoteStreamRef.current) {
            remoteStreamRef.current.getTracks().forEach((track) => track.stop());
        }
        remoteStreamRef.current = null;
        setRemoteVideo(null);
    };
    const closePeerConnection = () => {
        if (!peerConnectionRef.current) {
            return;
        }
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
    };
    const ensureLocalStream = async () => {
        if (localStreamRef.current) {
            return localStreamRef.current;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        localStreamRef.current = stream;
        setLocalVideo(stream);
        setAudioEnabled(true);
        setVideoEnabled(true);
        return stream;
    };
    const ensurePeerConnection = async (remoteUserId) => {
        if (peerConnectionRef.current) {
            if (remoteUserId) {
                remotePeerIdRef.current = remoteUserId;
            }
            return peerConnectionRef.current;
        }
        const pc = new RTCPeerConnection(WEBRTC_CONFIG);
        peerConnectionRef.current = pc;
        if (remoteUserId) {
            remotePeerIdRef.current = remoteUserId;
        }
        pc.onicecandidate = (event) => {
            if (!event.candidate) {
                return;
            }
            onSendSignal({
                targetSenderId: remotePeerIdRef.current || undefined,
                signalType: 'ice',
                signalPayload: JSON.stringify(event.candidate.toJSON())
            });
        };
        pc.ontrack = (event) => {
            const [stream] = event.streams;
            if (stream) {
                remoteStreamRef.current = stream;
                setRemoteVideo(stream);
            }
            else {
                const fallbackStream = remoteStreamRef.current || new MediaStream();
                fallbackStream.addTrack(event.track);
                remoteStreamRef.current = fallbackStream;
                setRemoteVideo(fallbackStream);
            }
            setCallStatus(`Connected to ${remotePeerNameRef.current || 'peer'}`);
        };
        pc.onconnectionstatechange = () => {
            if (!pc.connectionState) {
                return;
            }
            if (pc.connectionState === 'connected') {
                setCallStatus(`Connected to ${remotePeerNameRef.current || 'peer'}`);
            }
            else if (pc.connectionState === 'connecting') {
                setCallStatus('Connecting...');
            }
            else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
                setCallStatus('Call ended');
            }
        };
        const localStream = await ensureLocalStream();
        localStream.getTracks().forEach((track) => {
            pc.addTrack(track, localStream);
        });
        return pc;
    };
    const queueIceCandidate = (candidate) => {
        pendingIceCandidatesRef.current.push(candidate);
        if (pendingIceCandidatesRef.current.length > 200) {
            pendingIceCandidatesRef.current.shift();
        }
    };
    const flushPendingIceCandidates = async (pc) => {
        if (!pc.remoteDescription || pendingIceCandidatesRef.current.length === 0) {
            return;
        }
        const pendingCandidates = [...pendingIceCandidatesRef.current];
        pendingIceCandidatesRef.current = [];
        for (const candidate of pendingCandidates) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
    };
    const createAndSendOffer = async (remoteUserId) => {
        const pc = await ensurePeerConnection(remoteUserId);
        if (pc.signalingState !== 'stable') {
            return;
        }
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        onSendSignal({
            targetSenderId: remoteUserId,
            signalType: 'offer',
            signalPayload: JSON.stringify(offer)
        });
        setCallStatus(remoteUserId ? 'Offer sent' : 'Broadcasting call offer');
    };
    const startCall = async () => {
        if (!currentUserId || !currentUserName) {
            setError('Missing user context for starting the call');
            return;
        }
        if (!hasOtherParticipants) {
            setError('No other participant is available in this room yet');
            return;
        }
        setError(null);
        setIsJoining(true);
        setCallStatus('Preparing media...');
        try {
            await ensureLocalStream();
            onSendSignal({
                targetSenderId: undefined,
                signalType: 'ready',
                signalPayload: JSON.stringify({ roomId })
            });
            await createAndSendOffer(undefined);
        }
        catch {
            setError('Unable to access camera/microphone. Please allow media permissions.');
            setCallStatus('Media blocked');
        }
        finally {
            setIsJoining(false);
        }
    };
    const stopCall = async (notifyPeer) => {
        if (notifyPeer && remotePeerIdRef.current) {
            onSendSignal({
                targetSenderId: remotePeerIdRef.current,
                signalType: 'leave',
                signalPayload: JSON.stringify({ roomId })
            });
        }
        closePeerConnection();
        clearRemoteStream();
        stopLocalStream();
        pendingIceCandidatesRef.current = [];
        remotePeerIdRef.current = null;
        remotePeerNameRef.current = null;
        setCallStatus('Idle');
    };
    const handleIncomingSignal = async (signalMessage) => {
        if (signalMessage.type !== 'SIGNAL') {
            return;
        }
        if (!signalMessage.signalType || !signalMessage.signalPayload) {
            return;
        }
        if (signalMessage.senderId === currentUserId) {
            return;
        }
        if (signalMessage.targetSenderId && signalMessage.targetSenderId !== currentUserId) {
            return;
        }
        const senderId = signalMessage.senderId;
        const senderName = signalMessage.senderName;
        remotePeerIdRef.current = senderId;
        remotePeerNameRef.current = senderName;
        setError(null);
        try {
            if (signalMessage.signalType === 'ready') {
                if (!localStreamRef.current || !peerConnectionRef.current) {
                    setCallStatus(`${senderName} is ready to connect`);
                    return;
                }
                if (peerConnectionRef.current.signalingState === 'stable') {
                    await createAndSendOffer(senderId);
                }
                return;
            }
            if (signalMessage.signalType === 'offer') {
                const offer = JSON.parse(signalMessage.signalPayload);
                const pc = await ensurePeerConnection(senderId);
                if (pc.signalingState !== 'stable') {
                    const polite = currentUserId.localeCompare(senderId) > 0;
                    if (!polite) {
                        setCallStatus('Ignoring colliding offer');
                        return;
                    }
                    await pc.setLocalDescription({ type: 'rollback' });
                }
                await pc.setRemoteDescription(new RTCSessionDescription(offer));
                await flushPendingIceCandidates(pc);
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                onSendSignal({
                    targetSenderId: senderId,
                    signalType: 'answer',
                    signalPayload: JSON.stringify(answer)
                });
                setCallStatus('Answer sent');
                return;
            }
            if (signalMessage.signalType === 'answer') {
                const answer = JSON.parse(signalMessage.signalPayload);
                if (!peerConnectionRef.current) {
                    return;
                }
                if (peerConnectionRef.current.signalingState !== 'have-local-offer') {
                    return;
                }
                await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
                await flushPendingIceCandidates(peerConnectionRef.current);
                setCallStatus('Call connecting...');
                return;
            }
            if (signalMessage.signalType === 'ice') {
                const candidate = JSON.parse(signalMessage.signalPayload);
                if (!peerConnectionRef.current || !peerConnectionRef.current.remoteDescription) {
                    queueIceCandidate(candidate);
                    return;
                }
                await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
                return;
            }
            if (signalMessage.signalType === 'leave') {
                await stopCall(false);
                setCallStatus(`${senderName} left the call`);
            }
        }
        catch {
            setError(`Failed to process ${signalMessage.signalType} signal`);
        }
    };
    const toggleAudio = () => {
        if (!localStreamRef.current) {
            return;
        }
        const nextEnabled = !audioEnabled;
        localStreamRef.current.getAudioTracks().forEach((track) => {
            track.enabled = nextEnabled;
        });
        setAudioEnabled(nextEnabled);
    };
    const toggleVideo = () => {
        if (!localStreamRef.current) {
            return;
        }
        const nextEnabled = !videoEnabled;
        localStreamRef.current.getVideoTracks().forEach((track) => {
            track.enabled = nextEnabled;
        });
        setVideoEnabled(nextEnabled);
    };
    return (<section className="panel space-y-3 p-4">
      <header>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Live Interview Call</h3>
        <p className="mt-1 text-xs text-slate-500">{callStatus}</p>
        {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
      </header>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs text-slate-400">You ({currentUserName || 'Unknown'})</p>
          <video ref={localVideoRef} autoPlay muted playsInline className="h-44 w-full rounded-xl border border-slate-800 bg-slate-950 object-cover"/>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-slate-400">
            Peer {remotePeerNameRef.current ? `(${remotePeerNameRef.current})` : ''}
          </p>
          <video ref={remoteVideoRef} autoPlay playsInline className="h-44 w-full rounded-xl border border-slate-800 bg-slate-950 object-cover"/>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={startCall} disabled={isJoining} className="btn-primary px-3 py-2 text-sm disabled:opacity-50">
          {isJoining ? 'Starting...' : 'Start Call'}
        </button>
        <button type="button" onClick={() => void stopCall(true)} className="btn-danger px-3 py-2 text-sm">
          End Call
        </button>
        <button type="button" onClick={toggleAudio} disabled={!localStreamRef.current} className="btn-secondary px-3 py-2 text-sm disabled:opacity-50">
          {audioEnabled ? 'Mute Mic' : 'Unmute Mic'}
        </button>
        <button type="button" onClick={toggleVideo} disabled={!localStreamRef.current} className="btn-secondary px-3 py-2 text-sm disabled:opacity-50">
          {videoEnabled ? 'Turn Camera Off' : 'Turn Camera On'}
        </button>
      </div>
    </section>);
}
