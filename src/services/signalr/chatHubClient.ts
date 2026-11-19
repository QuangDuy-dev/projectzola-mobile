import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import { APP_CONFIG } from '../../config/env';
import { useAuthStore } from '../../stores/authStore';
import type {
  CallAnswerDto,
  CallEndedDto,
  CallIceCandidateDto,
  CallOfferDto,
  CallSessionDto,
  ConversationDto,
  GroupEventDto,
  MessageDeletedDto,
  MessageDeliveryDto,
  MessageDto,
  MessagePinEventDto,
  MessageReactionEventDto,
  MessageReadDto,
  NotificationCountDto,
  NotificationDto,
  NotificationReadEventDto,
  PollUpdatedEventDto,
  SendRtcAnswerRequest,
  SendRtcIceCandidateRequest,
  SendRtcOfferRequest,
  StartCallRequest,
  TypingEventDto,
  UserPresenceDto,
} from '../../types';

export type SignalREventListeners = {
  onReceiveMessage?: (message: MessageDto) => void;
  onMessageUpdated?: (message: MessageDto) => void;
  onMessageDeleted?: (eventData: MessageDeletedDto) => void;
  onUserTyping?: (eventData: TypingEventDto) => void;
  onMessageDelivered?: (eventData: MessageDeliveryDto) => void;
  onMessageRead?: (eventData: MessageReadDto) => void;
  onUserPresenceChanged?: (eventData: UserPresenceDto) => void;
  onConversationUpdated?: (conversation: ConversationDto) => void;
  onGroupUpdated?: (eventData: GroupEventDto) => void;
  onGroupMemberAdded?: (eventData: GroupEventDto) => void;
  onGroupMemberRemoved?: (eventData: GroupEventDto) => void;
  onGroupDisbanded?: (eventData: GroupEventDto) => void;
  onMessageReactionUpdated?: (eventData: MessageReactionEventDto) => void;
  onMessagePinned?: (eventData: MessagePinEventDto) => void;
  onMessageUnpinned?: (eventData: MessagePinEventDto) => void;
  onPollUpdated?: (eventData: PollUpdatedEventDto) => void;
  onJoinRequestUpdated?: (eventData: GroupEventDto) => void;
  onNotificationReceived?: (notification: NotificationDto) => void;
  onNotificationRead?: (eventData: NotificationReadEventDto) => void;
  onNotificationCountChanged?: (eventData: NotificationCountDto) => void;
  onConnectionStatusChanged?: (isConnected: boolean) => void;

  // WebRTC 1-1 Call events
  onReceiveCallOffer?: (eventData: CallOfferDto) => void;
  onReceiveCallAnswer?: (eventData: CallAnswerDto) => void;
  onReceiveIceCandidate?: (eventData: CallIceCandidateDto) => void;
  onCallRinging?: (eventData: CallSessionDto) => void;
  onCallAccepted?: (eventData: CallSessionDto) => void;
  onCallRejected?: (eventData: CallEndedDto) => void;
  onCallEnded?: (eventData: CallEndedDto) => void;
  onCallBusy?: (eventData: CallSessionDto) => void;
};

class ChatHubManager {
  private connection: HubConnection | null = null;
  private connectionUrl: string | null = null;
  private listeners: Set<SignalREventListeners> = new Set();
  private isConnecting = false;
  private activeConversationId: string | null = null;

  public subscribe(listener: SignalREventListeners): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getConnectionState(): HubConnectionState {
    return this.connection?.state ?? HubConnectionState.Disconnected;
  }

  public isConnected(): boolean {
    return this.connection?.state === HubConnectionState.Connected;
  }

  public async start(): Promise<void> {
    const token = useAuthStore.getState().accessToken;
    if (!token) return;

    const targetUrl = APP_CONFIG.signalrChatUrl;
    if (this.connection && this.connectionUrl !== targetUrl) {
      await this.stop();
    }

    if (this.connection && this.connection.state === HubConnectionState.Connected) {
      if (this.activeConversationId) {
        try {
          await this.connection.invoke('JoinConversation', this.activeConversationId);
        } catch {
          // Ignore join failure on already-connected check
        }
      }
      return;
    }

    if (this.isConnecting) return;
    this.isConnecting = true;

    try {
      if (!this.connection) {
        this.connectionUrl = targetUrl;
        this.connection = new HubConnectionBuilder()
          .withUrl(targetUrl, {
            accessTokenFactory: () => useAuthStore.getState().accessToken || '',
            headers: {
              'ngrok-skip-browser-warning': 'true',
            },
          })
          .withAutomaticReconnect([0, 1000, 2000, 5000, 10000])
          .configureLogging(LogLevel.Warning)
          .build();

        this.registerHandlers(this.connection);
      }

      if (this.connection.state === HubConnectionState.Disconnected) {
        await this.connection.start();
        this.notifyConnection(true);

        if (this.activeConversationId) {
          try {
            await this.connection.invoke('JoinConversation', this.activeConversationId);
          } catch (e) {
            console.warn('SignalR: Join conversation after start failed:', e);
          }
        }
      }
    } catch (err) {
      console.warn('SignalR ChatHub connection failed:', err);
      this.notifyConnection(false);
    } finally {
      this.isConnecting = false;
    }
  }

  public async stop(): Promise<void> {
    const connection = this.connection;
    this.connection = null;
    this.connectionUrl = null;
    this.isConnecting = false;
    this.activeConversationId = null;
    if (connection) {
      try {
        await connection.stop();
      } catch (err) {
        console.warn('Error stopping SignalR connection:', err);
      } finally {
        if (!this.connection) this.notifyConnection(false);
      }
    }
  }

  private registerHandlers(conn: HubConnection): void {
    conn.onclose(() => this.notifyConnection(false));
    conn.onreconnecting(() => this.notifyConnection(false));
    conn.onreconnected(async () => {
      this.notifyConnection(true);
      if (this.activeConversationId) {
        try {
          await conn.invoke('JoinConversation', this.activeConversationId);
        } catch (e) {
          console.warn('SignalR: Rejoin conversation on reconnect failed:', e);
        }
      }
    });

    conn.on('ReceiveMessage', (message: MessageDto) => {
      this.listeners.forEach((l) => l.onReceiveMessage?.(message));
    });

    conn.on('MessageUpdated', (message: MessageDto) => {
      this.listeners.forEach((l) => l.onMessageUpdated?.(message));
    });

    conn.on('MessageDeleted', (eventData: MessageDeletedDto) => {
      this.listeners.forEach((l) => l.onMessageDeleted?.(eventData));
    });

    conn.on('UserTyping', (eventData: TypingEventDto) => {
      this.listeners.forEach((l) => l.onUserTyping?.(eventData));
    });

    conn.on('MessageDelivered', (eventData: MessageDeliveryDto) => {
      this.listeners.forEach((l) => l.onMessageDelivered?.(eventData));
    });

    conn.on('MessageRead', (eventData: MessageReadDto) => {
      this.listeners.forEach((l) => l.onMessageRead?.(eventData));
    });

    conn.on('UserPresenceChanged', (eventData: UserPresenceDto) => {
      this.listeners.forEach((l) => l.onUserPresenceChanged?.(eventData));
    });

    conn.on('ConversationUpdated', (conversation: ConversationDto) => {
      this.listeners.forEach((l) => l.onConversationUpdated?.(conversation));
    });

    conn.on('GroupUpdated', (eventData: GroupEventDto) => {
      this.listeners.forEach((l) => l.onGroupUpdated?.(eventData));
    });

    conn.on('GroupMemberAdded', (eventData: GroupEventDto) => {
      this.listeners.forEach((l) => l.onGroupMemberAdded?.(eventData));
    });

    conn.on('GroupMemberRemoved', (eventData: GroupEventDto) => {
      this.listeners.forEach((l) => l.onGroupMemberRemoved?.(eventData));
    });

    conn.on('GroupDisbanded', (eventData: GroupEventDto) => {
      this.listeners.forEach((l) => l.onGroupDisbanded?.(eventData));
    });

    conn.on('MessageReactionUpdated', (eventData: MessageReactionEventDto) => {
      this.listeners.forEach((l) => l.onMessageReactionUpdated?.(eventData));
    });

    conn.on('MessagePinned', (eventData: MessagePinEventDto) => {
      this.listeners.forEach((l) => l.onMessagePinned?.(eventData));
    });

    conn.on('MessageUnpinned', (eventData: MessagePinEventDto) => {
      this.listeners.forEach((l) => l.onMessageUnpinned?.(eventData));
    });

    conn.on('PollUpdated', (eventData: PollUpdatedEventDto) => {
      this.listeners.forEach((l) => l.onPollUpdated?.(eventData));
    });

    conn.on('JoinRequestUpdated', (eventData: GroupEventDto) => {
      this.listeners.forEach((l) => l.onJoinRequestUpdated?.(eventData));
    });

    conn.on('NotificationReceived', (notification: NotificationDto) => {
      this.listeners.forEach((l) => l.onNotificationReceived?.(notification));
    });

    conn.on('NotificationRead', (eventData: NotificationReadEventDto) => {
      this.listeners.forEach((l) => l.onNotificationRead?.(eventData));
    });

    conn.on('NotificationCountChanged', (eventData: NotificationCountDto) => {
      this.listeners.forEach((l) => l.onNotificationCountChanged?.(eventData));
    });

    // WebRTC 1-1 Call Event Handlers
    conn.on('ReceiveCallOffer', (eventData: CallOfferDto) => {
      this.listeners.forEach((l) => l.onReceiveCallOffer?.(eventData));
    });

    conn.on('ReceiveCallAnswer', (eventData: CallAnswerDto) => {
      this.listeners.forEach((l) => l.onReceiveCallAnswer?.(eventData));
    });

    conn.on('ReceiveIceCandidate', (eventData: CallIceCandidateDto) => {
      this.listeners.forEach((l) => l.onReceiveIceCandidate?.(eventData));
    });

    conn.on('CallRinging', (eventData: CallSessionDto) => {
      this.listeners.forEach((l) => l.onCallRinging?.(eventData));
    });

    conn.on('CallAccepted', (eventData: CallSessionDto) => {
      this.listeners.forEach((l) => l.onCallAccepted?.(eventData));
    });

    conn.on('CallRejected', (eventData: CallEndedDto) => {
      this.listeners.forEach((l) => l.onCallRejected?.(eventData));
    });

    conn.on('CallEnded', (eventData: CallEndedDto) => {
      this.listeners.forEach((l) => l.onCallEnded?.(eventData));
    });

    conn.on('CallBusy', (eventData: CallSessionDto) => {
      this.listeners.forEach((l) => l.onCallBusy?.(eventData));
    });
  }

  private notifyConnection(isConnected: boolean): void {
    this.listeners.forEach((l) => l.onConnectionStatusChanged?.(isConnected));
  }

  public async joinConversation(conversationId: string): Promise<void> {
    this.activeConversationId = conversationId;
    if (!this.isConnected()) {
      await this.start();
    }
    if (this.isConnected()) {
      try {
        await this.connection!.invoke('JoinConversation', conversationId);
      } catch (err) {
        console.warn('SignalR: joinConversation error:', err);
      }
    }
  }

  public async typingStarted(conversationId: string): Promise<void> {
    if (this.isConnected()) {
      await this.connection!.invoke('TypingStarted', conversationId);
    }
  }

  public async typingStopped(conversationId: string): Promise<void> {
    if (this.isConnected()) {
      await this.connection!.invoke('TypingStopped', conversationId);
    }
  }

  // WebRTC 1-1 Invocations
  public async startCall(request: StartCallRequest): Promise<CallSessionDto> {
    if (!this.isConnected()) {
      await this.start();
    }
    if (!this.isConnected()) {
      throw new Error('Không thể kết nối đến máy chủ thời gian thực.');
    }
    return await this.connection!.invoke('StartCall', request);
  }

  public async acceptCall(callSessionId: string): Promise<CallSessionDto> {
    if (!this.isConnected()) {
      await this.start();
    }
    if (!this.isConnected()) {
      throw new Error('Không thể kết nối đến máy chủ thời gian thực.');
    }
    return await this.connection!.invoke('AcceptCall', callSessionId);
  }

  public async rejectCall(callSessionId: string): Promise<void> {
    if (this.isConnected()) {
      await this.connection!.invoke('RejectCall', callSessionId);
    }
  }

  public async endCall(callSessionId: string, reason = 'UserHangup'): Promise<void> {
    if (this.isConnected()) {
      await this.connection!.invoke('EndCall', callSessionId, reason);
    }
  }

  public async sendRtcOffer(request: SendRtcOfferRequest): Promise<void> {
    if (this.isConnected()) {
      await this.connection!.invoke('SendRtcOffer', request);
    }
  }

  public async sendRtcAnswer(request: SendRtcAnswerRequest): Promise<void> {
    if (this.isConnected()) {
      await this.connection!.invoke('SendRtcAnswer', request);
    }
  }

  public async sendRtcIceCandidate(request: SendRtcIceCandidateRequest): Promise<void> {
    if (this.isConnected()) {
      await this.connection!.invoke('SendRtcIceCandidate', request);
    }
  }
}

export const chatHubClient = new ChatHubManager();
