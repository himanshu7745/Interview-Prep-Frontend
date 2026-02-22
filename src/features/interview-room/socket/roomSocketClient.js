import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { env } from '@shared/config/env';
class RoomSocketClient {
    constructor() {
        this.client = null;
        this.subscriptions = [];
        this.currentRoomId = null;
    }
    connect(options) {
        if (this.client?.active) {
            return;
        }
        this.currentRoomId = options.roomId;
        this.client = new Client({
            webSocketFactory: () => new SockJS(env.wsUrl),
            reconnectDelay: 3000,
            heartbeatIncoming: 10000,
            heartbeatOutgoing: 10000,
            connectHeaders: options.accessToken
                ? {
                    Authorization: `Bearer ${options.accessToken}`
                }
                : {},
            debug: () => {
                // Keep silent in production by default
            }
        });
        this.client.onConnect = () => {
            this.subscribeRoomTopics(options.roomId, options.onEvent, options.onState);
            options.onConnect();
            this.sendJoin(options.roomId, options.senderId, options.senderName, options.senderUserId);
        };
        this.client.onStompError = (frame) => {
            options.onError(frame.headers.message || this.parseStompErrorBody(frame.body) || 'WebSocket STOMP error');
        };
        this.client.onWebSocketClose = () => {
            options.onDisconnect();
        };
        this.client.activate();
    }
    disconnect(senderId, senderName, senderUserId) {
        if (!this.client) {
            return;
        }
        if (this.client.connected && this.currentRoomId && senderId && senderName) {
            this.sendLeave(this.currentRoomId, senderId, senderName, senderUserId);
        }
        this.subscriptions.forEach((subscription) => subscription.unsubscribe());
        this.subscriptions = [];
        this.client.deactivate();
        this.client = null;
        this.currentRoomId = null;
    }
    sendJoin(roomId, senderId, senderName, senderUserId) {
        this.publish(`/app/rooms/${roomId}/join`, {
            roomId,
            senderId,
            senderName,
            senderUserId,
            type: 'JOIN'
        });
    }
    sendLeave(roomId, senderId, senderName, senderUserId) {
        this.publish(`/app/rooms/${roomId}/leave`, {
            roomId,
            senderId,
            senderName,
            senderUserId,
            type: 'LEAVE'
        });
    }
    sendChat(roomId, senderId, senderName, senderUserId, message) {
        this.publish(`/app/rooms/${roomId}/chat`, {
            roomId,
            senderId,
            senderName,
            senderUserId,
            type: 'CHAT',
            message
        });
    }
    sendCode(roomId, senderId, senderName, senderUserId, codeSnippet) {
        this.publish(`/app/rooms/${roomId}/code`, {
            roomId,
            senderId,
            senderName,
            senderUserId,
            type: 'CODE',
            codeSnippet
        });
    }
    sendSignal(roomId, senderId, senderName, senderUserId, targetSenderId, signalType, signalPayload) {
        this.publish(`/app/rooms/${roomId}/signal`, {
            roomId,
            senderId,
            senderName,
            senderUserId,
            type: 'SIGNAL',
            targetSenderId,
            signalType,
            signalPayload
        });
    }
    subscribeRoomTopics(roomId, onEvent, onState) {
        if (!this.client) {
            return;
        }
        const eventSub = this.client.subscribe(`/topic/rooms/${roomId}/events`, (frame) => {
            onEvent(this.parsePayload(frame));
        });
        const stateSub = this.client.subscribe(`/topic/rooms/${roomId}/state`, (frame) => {
            onState(this.parsePayload(frame));
        });
        this.subscriptions.push(eventSub, stateSub);
    }
    publish(destination, payload) {
        if (!this.client || !this.client.connected) {
            return;
        }
        this.client.publish({
            destination,
            body: JSON.stringify(payload)
        });
    }
    parsePayload(frame) {
        return JSON.parse(frame.body);
    }
    parseStompErrorBody(body) {
        if (!body) {
            return null;
        }
        try {
            const parsed = JSON.parse(body);
            return typeof parsed.message === 'string' && parsed.message.trim() ? parsed.message : body;
        }
        catch {
            return body;
        }
    }
}
export const roomSocketClient = new RoomSocketClient();
