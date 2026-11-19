# Web-to-Mobile Parity Checklist (`WEB_PARITY_CHECKLIST.md`)

Audit of `D:\Projectzola\client\web app\src` and `src\__tests__` (excluding shopping, cart, orders, shipper, shop-owner, admin, and Ollama chatbot). Every bug fix, edge-case guard, and functional requirement below **MUST** be preserved in `D:\Projectzola\client\mobile-app`.

---

## 1. Auth & Session Isolation

- **Single-Flight Token Refresh Queue (`apiClient.ts`, `authRefresh.test.ts`):**
  - Keep a module-level `refreshPromise: Promise<string> | null` so concurrent `401` responses share **one** `POST /api/auth/refresh` call and replay all queued requests with the new `Bearer` token.
  - Capture `tokenAtStart` before starting refresh; in `catch`, only call `clearAuth()` if `useAuthStore.getState().accessToken === tokenAtStart` (prevents wiping a newer login).
  - Never trigger refresh for `/auth/login`, `/auth/register`, or `/auth/refresh` (`isAuthEndpoint`).
  - Set `originalRequest._retry = true` before retrying; if the retried request also returns `401`, call `clearAuth()` (prevents infinite refresh loops).
  - **Mobile note:** `withCredentials: true` + cookie-based refresh on web may require explicit refresh-token storage in `expo-secure-store` or verified cookie jar behavior on React Native.
- **Cross-Session Isolation (`authStore.ts`, `sessionIsolation.test.ts`, `authStore.test.ts`):**
  - On `401`, check `matchesActiveSession = Boolean(currentToken && (!requestAuth || requestAuth === \`Bearer ${currentToken}\`))`. If a pending request from Account A fails with `401` after Account B logged in, **ignore** it and do NOT clear Account B's session.
  - `verifySession(token, user)` on app boot (`getMe()`): only update user if `current.token === token && current.user?.id === user.id`. Never restore a logged-out session or overwrite with a mismatched user ID.
  - On `login` / `register`: call `setAuth(accessToken, user)` and `queryClient.clear()`.
- **FormData & Error Normalization (`apiClient.ts`):**
  - Request interceptor must delete `Content-Type` / `content-type` when `config.data` is `FormData` so Axios/RN sets `multipart/form-data; boundary=...` automatically.
  - Always attach `'ngrok-skip-browser-warning': 'true'` on API requests.
  - Normalize backend `ApiResponse<T>` and ASP.NET `ValidationProblemDetails` (`errors` array or dictionary) into `Error & { statusCode?: number; errors?: string[] }`.
- **Logout Cleanup (`useAuth.ts`, `App.tsx`):**
  - Fire `authService.logout().catch(() => undefined)`, then synchronously `clearAuth()`, `chatHubClient.stop()`, `queryClient.clear()`, and navigate to Login.
  - Clear `expo-secure-store` / `AsyncStorage` auth key on `clearAuth()`.
- **Active Sessions List & Revoke (`services.ts`, `ActiveSessionsPanel.tsx`, `activeSessionsUi.test.ts`):**
  - `GET /api/auth/sessions` -> `UserSessionDto[]` (`id`, `deviceInfo`, `ipAddress`, `createdAt`, `lastUsedAt`, `expiresAt`, `isCurrent`).
  - `DELETE /api/auth/sessions/{sessionId}` to revoke a single session.
  - `POST /api/auth/logout-all` with `{ keepCurrentSession: false }` -> then run `logout()` cleanup.

---

## 2. Chat & Group Rules

- **Message Ordering & Pagination (`useChat.ts`, `chatOrdering.test.ts`):**
  - Backend `GET /api/conversations/{id}/messages` returns **descending** (newest first). Normalize page 1 by reversing (`[...res.items].reverse()`) for chronological display (oldest at top, newest at bottom), or use inverted `FlatList` consistently.
  - When loading older messages (`page + 1` up to `totalPages`), reverse the older batch, deduplicate against existing IDs (case-insensitive `.toLowerCase()`), and prepend (`[...filteredNewOlder, ...old.items]`) while preserving scroll position.
  - Append new/realtime messages to the end only if `id` does not already exist (case-insensitive).
  - Update edited messages in place without altering order; on delete/revoke, set `isDeleted: true` and `content: 'Tin nhắn đã bị thu hồi'`.
- **Optimistic `clientMessageId` / `tempId` Deduplication:**
  - `SendMessageRequest`, `sendMediaMessage`, and `sendVoiceMessage` support `clientMessageId`. Generate a UUID `clientMessageId` per send and deduplicate incoming SignalR `ReceiveMessage` against both `id` and `clientMessageId` so optimistic messages never duplicate.
- **Unread Counts & Auto `markRead` (`ChatPage.tsx`, `useChat.ts`):**
  - When a new message arrives in the active conversation from another user (`senderId !== currentUserId`) and the user is near the bottom, call `POST /api/conversations/{id}/read` with `{ messageId }` and invalidate `['conversations']`.
  - If user is scrolled up viewing history, show a "new messages below" pill instead of auto-scrolling.
- **Chat Target Resolution (`chatInputResolution.test.ts`, `services.ts`):**
  - `getOrCreateConversation(input)`: detect GUID regex vs `@username` / `username` (strip leading `@`), and detect self-chat (`isSelf`) to guard against messaging oneself.
- **Mute, Pin/Unpin, Reactions (`chatReducers.ts`, `chatReducers.test.ts`):**
  - **Mute:** `PUT /api/conversations/{id}/mute` (`mutedUntil`); show mute indicator when `mutedUntil && new Date(mutedUntil) > new Date()`.
  - **Pin/Unpin:** `GET /pinned-messages`, `POST/DELETE /messages/{id}/pin`; apply `MessagePinned` / `MessageUnpinned` in-place via `applyPinUpdate` and invalidate `['pinned-messages', conversationId]`.
  - **Reactions:** `POST /messages/{id}/reactions`; apply `MessageReactionUpdated` in-place via `applyReactionUpdate` (case-insensitive `messageId`).
- **Group Permissions & Lifecycle (`chatReducers.ts`, `chatGroupRules.test.ts`):**
  - `canUserSendMessage(conv, userId)`: block sending if `conv.isDisbanded` (`reason: 'disbanded'`) OR if `conv.type === 'Group' && conv.onlyAdminsCanSend` and user role is not `Owner` or `Admin` (`reason: 'admin_only'`).
  - Handle SignalR `GroupUpdated`, `GroupMemberAdded`, `GroupMemberRemoved`, `GroupDisbanded`: update conversation cache (`applyGroupMemberRemoved`, `applyGroupDisbanded`, or replace with `eventData.conversation`) and append `eventData.systemMessage` if present and not duplicated.
- **Polls (`chatReducers.ts`, `chatPoll.test.ts`, `services.ts`):**
  - `POST /conversations/{id}/polls`, `POST /polls/{pollId}/vote`, `POST /polls/{pollId}/close`, `GET /polls/{pollId}`.
  - Apply `PollUpdated` via `applyPollUpdate` matching either `messageId` or `poll.id`.
  - Percentages: guard against `totalVotes === 0` (return `0%`, no `NaN`). Support single-choice toggle (click same option unselects) and multi-choice toggle.
- **Mentions (`mentionHelper.ts`, `chatMentions.test.ts`):**
  - Trigger only on `(?:^|\s)@([^\s@]*)$` before cursor (ignores emails like `test@example.com`).
  - In Group chats, include `@Tất cả` (`id: 'ALL'`, `isAll: true`) when query matches `tất cả`, `all`, or empty string; exclude `@Tất cả` in Direct chats.
  - Send `mentionedUserIds` + `mentionAll: true` in text/media message payloads.
- **Voice Recording & Single Active Audio Playback (`useVoiceRecorder.ts`, `audioPlayerManager.ts`, `waveformHelper.ts`, `chatVoice.test.ts`):**
  - Max recording duration: **300s (5 minutes)** with auto-stop.
  - Normalize amplitude samples to **48** bars (`normalizeWaveform(..., 48)` with min floor `0.08` and max `1.0`) serialized as `waveformJson`; format duration `mm:ss`.
  - Upload via `POST /messages/voice` (`FormData` field `audio` with smart extension `.m4a` / `.ogg` / `.wav` / `.mp3` / `.webm`, `durationSeconds`, `waveformJson`, `replyToMessageId`, `clientMessageId`).
  - **Single Active Audio Playback:** Maintain a global audio manager (`audioPlayerManager`) so starting playback on one `VoiceMessageBubble` automatically pauses any other playing voice message.
- **Media Upload Validation (`chatMediaHelper.ts`, `chatMedia.test.ts`, `chatMediaUpload.test.ts`):**
  - Never mix images and videos in one send.
  - Images: max **10** files, each `<= 20MB`.
  - Video: max **1** file, `<= 50MB`.
  - Upload via `POST /messages/media` with `FormData` (`files` repeated, `mentionedUserIds` repeated, `content`, `replyToMessageId`, `clientMessageId`, `mentionAll`) and progress callback. Handle HTTP `415` cleanly.
- **Join-by-Invite & Join Requests (`JoinByInvitePage.tsx`, `services.ts`):**
  - `GET /api/conversations/invite/{code}` -> `GroupInvitePreviewDto` (`isAlreadyMember`, `hasPendingRequest`, `requireJoinApproval`, `memberCount`).
  - `POST /api/conversations/invite/{code}/join` -> if `eventType === 'JoinRequestCreated'`, show pending approval state; otherwise navigate to the group chat.
  - Admin review: `GET /conversations/{id}/join-requests` and `POST /conversations/{id}/join-requests/{requestId}/review`, plus `JoinRequestUpdated` SignalR event.

---

## 3. SignalR & Presence

- **Connection & Reconnect (`chatHubClient.ts`):**
  - Connect to `${apiBaseUrl}/hubs/chat` with `accessTokenFactory: () => useAuthStore.getState().accessToken || ''`, header `'ngrok-skip-browser-warning': 'true'`, and `.withAutomaticReconnect([0, 1000, 2000, 5000, 10000])`.
  - Guard against duplicate concurrent `start()` calls with `isConnecting`.
  - On `onreconnected` (and after `start()`), automatically re-invoke `JoinConversation(activeConversationId)` if a conversation is currently open.
  - Fallback polling intervals when `useConversations` / `useConversationMessages` are active: `20000ms` when SignalR connected, `15000ms` when disconnected.
- **Presence Sync (`usePresence.ts`, `chatPresence.test.ts`):**
  - Fetch initial `GET /api/presence/online-friends` (`staleTime: 30000`, `refetchInterval: 60000`) and support `POST /api/presence/batch`.
  - Subscribe to `UserPresenceChanged` (`userId`, `isOnline`, `timestamp`) and merge realtime overrides over initial list using **lowercased** `userId` keys.
- **Typing Indicator & Debounce (`chatHubClient.ts`, `APP_CONFIG`):**
  - `chatHubClient` exposes `typingStarted(conversationId)`, `typingStopped(conversationId)`, and `onUserTyping(TypingEventDto)`.
  - Note: Web `ChatPage.tsx` did not wire `typingStarted`/`typingStopped` yet — on mobile, debounce `TypingStarted` (e.g., 300ms–500ms) and emit `TypingStopped` after inactivity (2–3s) or on message send/blur, and auto-expire remote `UserTyping` indicators after a short timeout.

---

## 4. WebRTC 1-1 Call

- **ICE Configuration (`rtcConfig.ts`, `callFeature.test.ts`):**
  - Fetch dynamic TURN/STUN config from `GET /api/calls/ice-servers` in parallel with `startLocalMedia`; fall back to default Google/Cloudflare STUN servers (`stun.l.google.com:19302`, `stun1.l.google.com:19302`, `stun2.l.google.com:19302`, `stun.cloudflare.com:3478`) with `iceCandidatePoolSize: 10`, `bundlePolicy: 'max-bundle'`, `rtcpMuxPolicy: 'require'`.
- **Media & Track Handling (`useWebRTC.ts`, `CallContext.tsx`):**
  - `startLocalMedia(type)` stops any prior local stream first; if full constraints fail (camera/AEC rejected), fall back to basic audio-only constraints.
  - On `acceptCall()`, wait ~80ms on mobile/Android before claiming mic so ringtone audio session releases cleanly before AEC/VoIP mode engages.
  - `pc.ontrack`: prefer `event.streams[0]` directly; fall back to accumulating tracks in a `MediaStream` if `event.streams` is empty.
- **Offer / Answer / ICE Candidate Buffering (`useWebRTC.ts`, `CallContext.tsx`):**
  - **Pending Offer:** Callee may receive `ReceiveCallOffer` *before* `acceptCall()` initializes `RTCPeerConnection`. Store it in `pendingRemoteOfferRef` and process `createAnswer(pendingRemoteOfferRef.current)` right after `initPeerConnection` + `acceptCall` in `acceptCall()`.
  - **ICE Candidate Queue:** In `addIceCandidate`, if `!pcRef.current || !pcRef.current.remoteDescription`, push candidate to `queuedIceCandidatesRef`. Flush all queued candidates immediately after `setRemoteDescription` in both `createAnswer` and `setRemoteAnswer`.
- **Call Lifecycle & Cleanup (`CallContext.tsx`):**
  - States: `IDLE` -> `CALLING_OUTGOING` / `RINGING_INCOMING` -> `CONNECTING` -> `CONNECTED` -> `ENDED` -> `IDLE` (after 1000–1500ms).
  - Handle `Busy` (`status === 'Busy' || status === 5`) from `startCall` or `CallBusy` event: stop ringtone, play end tone, transition `ENDED` -> `IDLE`.
  - Outgoing **45s** no-answer timeout (`endCall('NoAnswerTimeout')`); clear timeout on `CallAccepted` or cleanup.
  - On `connectionState === 'failed'`, call `endCall('ConnectionLost')`.
  - On `CallRejected` / `CallEnded` / `endCall` / `rejectCall`: stop ringtone, clear intervals/timeouts, stop all local/screen tracks, close `RTCPeerConnection`, clear `queuedIceCandidatesRef` and `pendingRemoteOfferRef`, reset mute/video/duration states.
- **Call Log Message in Chat (`CallLogMessageBubble.tsx`, `callFeature.test.ts`):**
  - Parse `message.content` as JSON `CallLogPayload` (`callSessionId`, `callType`, `status`, `durationSeconds`, `durationFormatted`, `callerId`, `calleeId`, `text`, `reason`) with plain-text fallback if not JSON.
  - Detect missed/rejected/busy (`status` in `['Missed', 'Rejected', 'Busy', 'Failed']` or text containing `'nhỡ'`, `'từ chối'`, `'bận'`).
  - Support one-tap callback (`startCall`) with the same `Voice`/`Video` type.

---

## 5. Feed, Shorts & Media URLs

- **Cursor Pagination (`useFeed.ts`, `useShorts.ts`):**
  - Both Social Feed (`GET /api/feed/social`) and Shorts (`GET /api/feed/videos`) use `useInfiniteQuery` with `initialPageParam: null` and `getNextPageParam: (lastPage) => (lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined)`.
  - Create Post: `postService.create({ content })` then upload each file sequentially via `postService.addMedia(post.id, file)`.
- **Shorts Video Autoplay / Pause & Preload (`ShortsFeedPage.tsx`):**
  - Only the active index (`idx === currentIndex`) plays; all other videos pause and reset `currentTime = 0` (on mobile `FlatList` / `PagerView`, use `viewabilityConfig` + `onViewableItemsChanged` to pause off-screen videos and release decoders).
  - Preload window: only preload `Math.abs(idx - currentIndex) <= 1`.
  - Prefetch next page when `currentIndex >= videos.length - 2 && hasNextPage && !isFetchingNextPage`.
  - Preserve global mute toggle state across swipes.
- **Media URL Resolution & Ngrok Header (`mediaUrl.ts`, `mediaBlob.ts`, `mediaUrl.test.ts`):**
  - `resolveMediaUrl(path)`: return `null` for empty/whitespace; preserve `http://`, `https://`, `blob:`, `data:`, `file://`; replace Windows backslashes `\` with `/`; prepend `apiBaseUrl` (without trailing slash) to relative `/media/...` or `media/...` paths.
  - Any ngrok URL (`isNgrokUrl`) requires `'ngrok-skip-browser-warning': 'true'` header on image/video/audio fetches (on React Native: pass `headers: { 'ngrok-skip-browser-warning': 'true' }` to `expo-image` / `expo-video` / `expo-av` sources or `apiClient`).

---

## 6. `[OFFLOAD_TO_DEV2]` UI Screens & Components for Zalo Mobile UI

All core networking, auth/refresh/session-isolation, SignalR, WebRTC state machine, and pure reducers/helpers belong to Core; the following Zalo Mobile UI screens and reusable components should be offloaded to **Dev 2 (`[OFFLOAD_TO_DEV2]`)**:

1. **Auth Screens:**
   - `LoginScreen` (username/password, validation, error banner)
   - `RegisterScreen` (username, email, displayName, password, OTP send/verify flow)
   - `ForgotPasswordScreen` (OTP + reset password)
2. **Chat & Group Screens/Components:**
   - `ConversationsListScreen` (Zalo-style tabs/search, unread badge, mute icon, online dot, last message preview)
   - `ChatRoomScreen` (message list, load-older pull/button, "new messages below" pill, typing indicator, reply preview bar, disbanded/admin-only input lock)
   - `MessageBubble` + `MediaGrid` + `MediaLightboxModal` (text, deleted/revoked state, reply quote, jump-to-replied-message)
   - `VoiceMessageBubble` & `VoiceRecorderBar` (48-bar waveform, `mm:ss` timer, single-active-audio integration)
   - `AttachmentPicker` & `CameraCaptureSheet` (10 images / 1 video validation UI + upload progress bar + retry)
   - `MentionSuggestionsPopup` (`@` member list + `@Tất cả` for groups)
   - `MessageReactionsRow` & `PinnedMessagesBar`
   - `PollBubble` & `CreatePollModal` (single/multi choice, percentage bars, close poll)
   - `NewChatModal` & `CreateGroupModal`
   - `GroupInfoScreen` / `GroupInfoSheet` (settings, `onlyAdminsCanSend`, avatar upload, member roles, nickname, transfer ownership, leave/disband, invite link copy/reset, join requests review list)
   - `JoinByInviteScreen` (deep-link `/invite/:code` preview, already-member / pending-approval / join states)
3. **Call UI Overlays:**
   - `IncomingCallModal` (caller avatar/name, Voice/Video badge, Accept/Reject)
   - `ActiveCallScreen` & `MinimizedCallPiP` (remote/local `RTCView`, mute, speaker/camera toggle, duration timer, hangup)
   - `CallLogMessageBubble` (missed/rejected/ended status + 1-tap callback)
4. **Feed, Shorts, Search, Notifications & Profile:**
   - `SocialFeedScreen` + `PostCard` + `CreatePostModal` + `PostCommentsSheet` (cursor infinite scroll, Like/Dislike)
   - `ShortsFeedScreen` (vertical 9:16 pager, autoplay/pause on viewability, mute toggle, Like/Dislike, author tap)
   - `SearchScreen` (unified search + debounced suggestions)
   - `NotificationsScreen` (list, unread badge, mark read / mark all read)
   - `ProfileScreen` & `EditProfileModal` & `ChangePasswordModal`
   - `ActiveSessionsScreen` (`ActiveSessionsPanel` parity: current device badge, IP/device/lastUsedAt, revoke single session, logout all devices)
5. **Common UI Primitives:**
   - `UserAvatar` (with online presence dot), `LoadingState`, `EmptyState`, `ErrorState`, `SafeImage`, `SafeVideo` (passing `ngrok-skip-browser-warning` header).
