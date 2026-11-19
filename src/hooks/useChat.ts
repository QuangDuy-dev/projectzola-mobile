import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatService } from '../services/api/services';
import { chatHubClient } from '../services/signalr/chatHubClient';
import { useAuthStore } from '../stores/authStore';
import type {
  ConversationDto,
  MessageDto,
  PagedResult,
  SendMessageRequest,
  TypingEventDto,
} from '../types';
import {
  appendMessageDeduplicated,
  applyGroupDisbanded,
  applyGroupMemberRemoved,
  applyPinUpdate,
  applyPollUpdate,
  applyReactionUpdate,
  deleteMessageInPlace,
  normalizeDescendingMessages,
  prependOlderMessagesDeduplicated,
  updateMessageInPlace,
} from '../utils/chatReducers';

export function useConversations() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [isConnected, setIsConnected] = useState(chatHubClient.isConnected());

  const conversationsQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: () => chatService.getConversations({ page: 1, pageSize: 50 }),
    enabled: isAuthenticated,
    // When SignalR is connected, fallback polling is 20s; otherwise 15s
    refetchInterval: isConnected ? 20000 : 15000,
  });

  const createConversationMutation = useMutation({
    mutationFn: (participantId: string) => chatService.getOrCreateConversation(participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  // Subscribe to SignalR events to update conversation list in real-time
  useEffect(() => {
    if (!isAuthenticated) return;

    void chatHubClient.start();

    const unsubscribe = chatHubClient.subscribe({
      onConnectionStatusChanged: (connected) => {
        setIsConnected(connected);
      },
      onReceiveMessage: (msg) => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        queryClient.invalidateQueries({ queryKey: ['messages', msg.conversationId] });
      },
      onConversationUpdated: (updatedConv) => {
        queryClient.setQueryData(
          ['conversations'],
          (old: PagedResult<ConversationDto> | undefined) => {
            if (!old?.items) return old;
            return {
              ...old,
              items: old.items.map((c) =>
                c.id.toLowerCase() === updatedConv.id.toLowerCase() ? updatedConv : c
              ),
            };
          }
        );
        queryClient.setQueryData(['conversation', updatedConv.id], updatedConv);
      },
      onGroupUpdated: (eventData) => {
        if (eventData.conversation) {
          queryClient.setQueryData(
            ['conversations'],
            (old: PagedResult<ConversationDto> | undefined) => {
              if (!old?.items) return old;
              return {
                ...old,
                items: old.items.map((c) =>
                  c.id.toLowerCase() === eventData.conversation!.id.toLowerCase()
                    ? eventData.conversation!
                    : c
                ),
              };
            }
          );
          queryClient.setQueryData(
            ['conversation', eventData.conversation.id],
            eventData.conversation
          );
        } else {
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      },
      onGroupMemberAdded: (eventData) => {
        if (eventData.conversation) {
          queryClient.setQueryData(
            ['conversations'],
            (old: PagedResult<ConversationDto> | undefined) => {
              if (!old?.items) return old;
              return {
                ...old,
                items: old.items.map((c) =>
                  c.id.toLowerCase() === eventData.conversation!.id.toLowerCase()
                    ? eventData.conversation!
                    : c
                ),
              };
            }
          );
          queryClient.setQueryData(
            ['conversation', eventData.conversation.id],
            eventData.conversation
          );
        } else {
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      },
      onGroupMemberRemoved: (eventData) => {
        queryClient.setQueryData(
          ['conversations'],
          (old: PagedResult<ConversationDto> | undefined) => {
            if (!old?.items) return old;
            return {
              ...old,
              items: old.items.map((c) =>
                c.id.toLowerCase() === eventData.conversationId.toLowerCase()
                  ? applyGroupMemberRemoved(c, eventData)
                  : c
              ),
            };
          }
        );
        queryClient.setQueryData(
          ['conversation', eventData.conversationId],
          (old: ConversationDto | undefined) => {
            if (!old) return old;
            return applyGroupMemberRemoved(old, eventData);
          }
        );
      },
      onGroupDisbanded: (eventData) => {
        queryClient.setQueryData(
          ['conversations'],
          (old: PagedResult<ConversationDto> | undefined) => {
            if (!old?.items) return old;
            return {
              ...old,
              items: old.items.map((c) =>
                c.id.toLowerCase() === eventData.conversationId.toLowerCase()
                  ? applyGroupDisbanded(c, eventData)
                  : c
              ),
            };
          }
        );
        queryClient.setQueryData(
          ['conversation', eventData.conversationId],
          (old: ConversationDto | undefined) => {
            if (!old) return old;
            return applyGroupDisbanded(old, eventData);
          }
        );
      },
    });

    return unsubscribe;
  }, [isAuthenticated, queryClient]);

  return {
    conversations: conversationsQuery.data?.items ?? [],
    isLoading: conversationsQuery.isLoading,
    error: conversationsQuery.error as Error | null,
    refetch: conversationsQuery.refetch,
    createConversation: createConversationMutation.mutateAsync,
  };
}

export function useConversationMessages(conversationId?: string) {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [loadedPages, setLoadedPages] = useState(1);
  const [typingUsers, setTypingUsers] = useState<Record<string, TypingEventDto>>({});

  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSentAtRef = useRef<number>(0);
  const remoteTypingTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Reset pagination and typing state when conversation changes
  useEffect(() => {
    setLoadedPages(1);
    setTypingUsers({});
  }, [conversationId]);

  const messagesQuery = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: async () => {
      if (!conversationId) throw new Error('No conversation ID');
      const res = await chatService.getMessages(conversationId, { page: 1, pageSize: 50 });
      // Backend returns descending (newest first). Reverse to chronological order.
      return {
        ...res,
        items: normalizeDescendingMessages(res.items),
        page: 1,
      };
    },
    enabled: !!conversationId,
    refetchInterval: chatHubClient.isConnected() ? 20000 : 15000,
  });

  const sendMessageMutation = useMutation({
    mutationFn: (data: SendMessageRequest) =>
      conversationId
        ? chatService.sendMessage(conversationId, data)
        : Promise.reject(new Error('No conversation')),
    onSuccess: (newMsg) => {
      queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
        if (!old) {
          return {
            items: [newMsg],
            totalCount: 1,
            page: 1,
            pageSize: 50,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          };
        }
        const nextItems = appendMessageDeduplicated(old.items, newMsg);
        if (nextItems === old.items) return old;
        return {
          ...old,
          items: nextItems,
          totalCount: (old.totalCount ?? old.items.length) + (nextItems.length > old.items.length ? 1 : 0),
        };
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (messageId: string) =>
      conversationId
        ? chatService.deleteMessage(conversationId, messageId)
        : Promise.reject(new Error('No conversation')),
    onSuccess: (deleted) => {
      queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
        if (!old) return old;
        return {
          ...old,
          items: deleteMessageInPlace(old.items, deleted.messageId),
        };
      });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (messageId: string) =>
      conversationId
        ? chatService.markRead(conversationId, { messageId })
        : Promise.reject(new Error('No conversation')),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const loadOlderMessages = async () => {
    if (!conversationId || isLoadingOlder) return;
    const currentData = queryClient.getQueryData<PagedResult<MessageDto>>([
      'messages',
      conversationId,
    ]);
    if (!currentData) return;

    const nextPage = (currentData.page ?? loadedPages) + 1;
    if (currentData.totalPages && nextPage > currentData.totalPages) {
      return;
    }

    setIsLoadingOlder(true);
    try {
      const res = await chatService.getMessages(conversationId, { page: nextPage, pageSize: 50 });
      if (res.items && res.items.length > 0) {
        queryClient.setQueryData(
          ['messages', conversationId],
          (old: PagedResult<MessageDto> | undefined) => {
            if (!old) {
              return {
                ...res,
                items: normalizeDescendingMessages(res.items),
                page: nextPage,
              };
            }
            return {
              ...old,
              items: prependOlderMessagesDeduplicated(old.items, res.items),
              page: nextPage,
              totalPages: res.totalPages,
              totalCount: res.totalCount,
            };
          }
        );
        setLoadedPages(nextPage);
      }
    } finally {
      setIsLoadingOlder(false);
    }
  };

  const stopTyping = useCallback(() => {
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
    if (conversationId) {
      void chatHubClient.typingStopped(conversationId);
    }
  }, [conversationId]);

  const notifyTyping = useCallback(() => {
    if (!conversationId) return;
    const now = Date.now();
    if (now - lastTypingSentAtRef.current >= 400) {
      lastTypingSentAtRef.current = now;
      void chatHubClient.typingStarted(conversationId);
    }
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
    }
    typingStopTimerRef.current = setTimeout(() => {
      void chatHubClient.typingStopped(conversationId);
      typingStopTimerRef.current = null;
    }, 2500);
  }, [conversationId]);

  // Join SignalR group and listen for real-time messages & events
  useEffect(() => {
    if (!conversationId) return;

    void chatHubClient.joinConversation(conversationId);

    const appendSystemMessage = (systemMessage?: MessageDto | null) => {
      if (!systemMessage) return;
      queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
        if (!old?.items) return old;
        const nextItems = appendMessageDeduplicated(old.items, systemMessage);
        if (nextItems === old.items) return old;
        return {
          ...old,
          items: nextItems,
          totalCount: (old.totalCount ?? old.items.length) + (nextItems.length > old.items.length ? 1 : 0),
        };
      });
    };

    const unsubscribe = chatHubClient.subscribe({
      onReceiveMessage: (msg) => {
        if (msg.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
            if (!old) {
              return {
                items: [msg],
                totalCount: 1,
                page: 1,
                pageSize: 50,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false,
              };
            }
            const nextItems = appendMessageDeduplicated(old.items, msg);
            if (nextItems === old.items) return old;
            return {
              ...old,
              items: nextItems,
              totalCount: (old.totalCount ?? old.items.length) + (nextItems.length > old.items.length ? 1 : 0),
            };
          });
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      },
      onMessageUpdated: (updated) => {
        if (updated.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
            if (!old) return old;
            return {
              ...old,
              items: updateMessageInPlace(old.items, updated),
            };
          });
        }
      },
      onMessageDeleted: (deleted) => {
        if (deleted.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
            if (!old) return old;
            return {
              ...old,
              items: deleteMessageInPlace(old.items, deleted.messageId),
            };
          });
        }
      },
      onMessageReactionUpdated: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
            if (!old?.items) return old;
            return {
              ...old,
              items: applyReactionUpdate(old.items, eventData),
            };
          });
        }
      },
      onMessagePinned: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
            if (!old?.items) return old;
            return {
              ...old,
              items: applyPinUpdate(old.items, eventData),
            };
          });
          queryClient.invalidateQueries({ queryKey: ['pinned-messages', conversationId] });
        }
      },
      onMessageUnpinned: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
            if (!old?.items) return old;
            return {
              ...old,
              items: applyPinUpdate(old.items, eventData),
            };
          });
          queryClient.invalidateQueries({ queryKey: ['pinned-messages', conversationId] });
        }
      },
      onPollUpdated: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          queryClient.setQueryData(['messages', conversationId], (old: PagedResult<MessageDto> | undefined) => {
            if (!old?.items) return old;
            return {
              ...old,
              items: applyPollUpdate(old.items, eventData),
            };
          });
        }
      },
      onUserTyping: (eventData) => {
        if (eventData.conversationId.toLowerCase() !== conversationId.toLowerCase()) return;
        if (currentUserId && eventData.userId.toLowerCase() === currentUserId.toLowerCase()) return;

        const uid = eventData.userId.toLowerCase();
        if (remoteTypingTimersRef.current[uid]) {
          clearTimeout(remoteTypingTimersRef.current[uid]);
          delete remoteTypingTimersRef.current[uid];
        }

        if (eventData.isTyping) {
          setTypingUsers((prev) => ({ ...prev, [uid]: eventData }));
          remoteTypingTimersRef.current[uid] = setTimeout(() => {
            setTypingUsers((prev) => {
              const next = { ...prev };
              delete next[uid];
              return next;
            });
          }, 3500);
        } else {
          setTypingUsers((prev) => {
            const next = { ...prev };
            delete next[uid];
            return next;
          });
        }
      },
      onGroupUpdated: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          appendSystemMessage(eventData.systemMessage);
        }
      },
      onGroupMemberAdded: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          appendSystemMessage(eventData.systemMessage);
        }
      },
      onGroupMemberRemoved: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          appendSystemMessage(eventData.systemMessage);
        }
      },
      onGroupDisbanded: (eventData) => {
        if (eventData.conversationId.toLowerCase() === conversationId.toLowerCase()) {
          appendSystemMessage(eventData.systemMessage);
        }
      },
    });

    return () => {
      unsubscribe();
      stopTyping();
      for (const timer of Object.values(remoteTypingTimersRef.current)) {
        clearTimeout(timer);
      }
      remoteTypingTimersRef.current = {};
    };
  }, [conversationId, currentUserId, queryClient, stopTyping]);

  const hasOlderMessages = messagesQuery.data
    ? (messagesQuery.data.page ?? 1) < (messagesQuery.data.totalPages ?? 1)
    : false;

  return {
    messages: messagesQuery.data?.items ?? [],
    isLoading: messagesQuery.isLoading,
    error: messagesQuery.error as Error | null,
    sendMessage: sendMessageMutation.mutateAsync,
    isSending: sendMessageMutation.isPending,
    deleteMessage: deleteMessageMutation.mutateAsync,
    markRead: markReadMutation.mutateAsync,
    loadOlderMessages,
    hasOlderMessages,
    isLoadingOlder,
    typingUsers: Object.values(typingUsers),
    notifyTyping,
    stopTyping,
  };
}

export function usePinnedMessages(conversationId?: string) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['pinned-messages', conversationId],
    queryFn: () => (conversationId ? chatService.getPinnedMessages(conversationId) : Promise.resolve([])),
    enabled: !!conversationId,
    staleTime: 60000,
  });

  const pinMessage = async (messageId: string) => {
    if (!conversationId) return;
    await chatService.pinMessage(conversationId, messageId);
    queryClient.invalidateQueries({ queryKey: ['pinned-messages', conversationId] });
    queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
  };

  const unpinMessage = async (messageId: string) => {
    if (!conversationId) return;
    await chatService.unpinMessage(conversationId, messageId);
    queryClient.invalidateQueries({ queryKey: ['pinned-messages', conversationId] });
    queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
  };

  return {
    pinnedMessages: query.data ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
    pinMessage,
    unpinMessage,
  };
}

export function useConversationDetails(conversationId?: string) {
  const query = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: () =>
      conversationId
        ? chatService.getConversation(conversationId)
        : Promise.reject(new Error('No conversation ID')),
    enabled: !!conversationId,
  });

  return {
    conversation: query.data,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
