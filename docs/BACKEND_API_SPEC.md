# Đặc Tả Kỹ Thuật API & SignalR Realtime Backend (ProjectZola)

Tài liệu này cung cấp toàn bộ danh mục RESTful API và SignalR Realtime Hub của hệ thống Backend (`MySocialApp` - ASP.NET Core .NET 10). Dành cho lập trình viên phát triển giao diện Mobile App ngay cả khi không có môi trường Backend đang chạy trên máy (dễ dàng mock dữ liệu, test state hoặc tích hợp).

---

## 1. Cấu Hình Chung & Chuẩn Trao Đổi Dữ Liệu

### 1.1. Base URL
- **Môi trường ngrok/Production:** `https://provincially-dialytic-stefany.ngrok-free.dev`
- **Môi trường máy ảo Android (Emulator):** `http://10.0.2.2:5114`
- **Môi trường điện thoại thật qua mạng LAN:** `http://<IP-May-Tinh>:5114`

### 1.2. Headers Bắt Buộc
- Với mọi request thông thường:
  ```http
  Content-Type: application/json
  Authorization: Bearer <accessToken>
  ngrok-skip-browser-warning: true
  ```
- Với upload file (ảnh, video, audio thoại):
  - **Không** tự set header `Content-Type`, để HTTP client tự động sinh `multipart/form-data; boundary=...`.

### 1.3. Chuẩn Phản Hồi Chung (Envelope)
Mọi REST API đều trả về cấu trúc đồng nhất:
```typescript
interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: string[];
}
```

Phân trang truyền thống (`PagedResult<T>`):
```typescript
interface PagedResult<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
```

Phân trang Cursor (Bảng tin & Shorts):
```typescript
interface CursorPagedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
```

---

## 2. Nhóm API Xác Thực (Authentication & Sessions)

| Method | Endpoint | Mô tả | Request Body / Query | Response `data` |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | Đăng nhập bằng username/email & mật khẩu | `{ identifier, password }` | `AuthResponse` (gồm `accessToken`, `refreshToken`, `sessionId`, `user`) |
| `POST` | `/api/auth/send-otp` | Gửi mã OTP xác thực qua email | `{ email, type: 'Register' \| 'ForgotPassword' }` | `{ success: boolean, message: string }` |
| `POST` | `/api/auth/verify-otp` | Xác thực mã OTP 6 số | `{ email, code, type }` | `{ isValid: boolean, token?: string }` |
| `POST` | `/api/auth/register` | Đăng ký tài khoản mới kèm mã OTP | `{ username, email, password, displayName, otpCode }` | `AuthResponse` |
| `POST` | `/api/auth/refresh` | Cấp mới accessToken khi hết hạn | `{ refreshToken?: string }` (hoặc qua cookie) | `AuthResponse` |
| `POST` | `/api/auth/logout` | Đăng xuất phiên hiện tại | `{ refreshToken?: string }` | `null` |
| `POST` | `/api/auth/logout-all` | Đăng xuất tất cả các thiết bị | `null` | `null` |
| `GET` | `/api/auth/sessions` | Lấy danh sách các thiết bị đang đăng nhập | Không có | `UserSessionDto[]` (gồm `id`, `deviceInfo`, `ipAddress`, `lastActiveAt`, `isCurrent`) |
| `DELETE` | `/api/auth/sessions/{id}` | Thu hồi 1 phiên đăng nhập cụ thể | Query: `sessionId: Guid` | `null` |
| `POST` | `/api/auth/forgot-password/reset` | Đặt lại mật khẩu bằng OTP | `{ email, otpCode, newPassword }` | `null` |
| `POST` | `/api/auth/change-password` | Đổi mật khẩu tài khoản đang đăng nhập | `{ currentPassword, newPassword }` | `null` |
| `GET` | `/api/auth/me` | Lấy thông tin user hiện tại | Không có | `UserInfoDto` |

---

## 3. Nhóm API Người Dùng & Quan Hệ Xã Hội (Users)

| Method | Endpoint | Mô tả | Request Body / Query | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/users/{id}` | Lấy thông tin chi tiết user theo ID | `id: Guid` | `UserDto` |
| `GET` | `/api/users/{id}/profile` | Xem hồ sơ công khai của user | `id: Guid` | `PublicUserProfileDto` (gồm bio, số follower, following, bài viết, isFollowing) |
| `GET` | `/api/users/by-username/{username}` | Tìm hồ sơ theo username | `username: string` | `PublicUserProfileDto` |
| `GET` | `/api/users/search` | Tìm kiếm người dùng | `?q=...` | `PublicUserProfileDto[]` |
| `PUT` | `/api/users/me` | Cập nhật hồ sơ cá nhân | `{ displayName, bio, phoneNumber }` | `UserDto` |
| `POST` | `/api/users/me/avatar` | Đổi ảnh đại diện | `FormData` (`file: File`) | `UserDto` (chứa `avatarUrl` mới) |
| `POST` | `/api/users/{id}/follow` | Theo dõi một người dùng | `id: Guid` | `null` |
| `DELETE` | `/api/users/{id}/follow` | Bỏ theo dõi | `id: Guid` | `null` |
| `GET` | `/api/users/{id}/followers` | Danh sách người theo dõi | `?pageNumber=1&pageSize=20` | `PagedResult<UserDto>` |
| `GET` | `/api/users/{id}/following` | Danh sách đang theo dõi | `?pageNumber=1&pageSize=20` | `PagedResult<UserDto>` |
| `GET` | `/api/users/{id}/posts` | Lấy các bài viết của người dùng | `?pageNumber=1&pageSize=10` | `PagedResult<PostDto>` |

---

## 4. Nhóm API Hội Thoại & Nhắn Tin (Conversations & Chat)

### 4.1. Hội thoại & Tin nhắn
| Method | Endpoint | Mô tả | Request / Query | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/conversations` | Danh sách cuộc trò chuyện | `?pageNumber=1&pageSize=30` | `PagedResult<ConversationDto>` |
| `POST` | `/api/conversations` | Mở hoặc tạo chat 1-1 với user | `{ targetUserId: Guid }` | `ConversationDto` |
| `GET` | `/api/conversations/{id}` | Lấy chi tiết cuộc trò chuyện | `id: Guid` | `ConversationDto` |
| `GET` | `/api/conversations/{id}/messages` | Lấy lịch sử tin nhắn (thứ tự giảm dần theo thời gian) | `?pageNumber=1&pageSize=30` | `PagedResult<MessageDto>` *(Frontend đảo ngược lại để hiển thị)* |
| `POST` | `/api/conversations/{id}/messages` | Gửi tin nhắn văn bản | `{ content, clientMessageId?, replyToMessageId? }` | `MessageDto` |
| `POST` | `/api/conversations/{id}/messages/media` | Gửi tin nhắn ảnh / video đính kèm | `FormData`: `files` (tối đa 10 ảnh hoặc 1 video), `caption?` | `MessageDto` |
| `POST` | `/api/conversations/{id}/messages/voice` | Gửi tin nhắn ghi âm thoại | `FormData`: `file`, `durationSeconds`, `waveformJson?` | `MessageDto` |
| `PUT` | `/api/conversations/{id}/messages/{messageId}` | Sửa tin nhắn đã gửi | `{ content }` | `MessageDto` |
| `DELETE` | `/api/conversations/{id}/messages/{messageId}` | Xóa / Thu hồi tin nhắn | `messageId: Guid` | `MessageDeletedDto` |
| `POST` | `/api/conversations/{id}/read` | Đánh dấu đã đọc tin nhắn | `{ messageId: Guid }` | `MessageReadDto` |
| `PUT` | `/api/conversations/{id}/mute` | Tắt / Bật thông báo cuộc trò chuyện | `{ durationMinutes?: number }` (null = mở lại) | `DateTime?` (thời điểm hết hạn mute) |

### 4.2. Tin nhắn đã ghim, Reaction & Bình chọn (Polls)
| Method | Endpoint | Mô tả | Request Body | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/conversations/{id}/pinned-messages` | Lấy danh sách tin nhắn đã ghim | Không có | `MessageDto[]` |
| `POST` | `/api/conversations/{id}/messages/{messageId}/pin` | Ghim 1 tin nhắn | Không có | `MessagePinEventDto` |
| `DELETE` | `/api/conversations/{id}/messages/{messageId}/pin` | Bỏ ghim tin nhắn | Không có | `MessagePinEventDto` |
| `POST` | `/api/conversations/{id}/messages/{messageId}/reactions` | Thả / Đổi reaction tin nhắn | `{ emoji: string }` (ví dụ `👍`, `❤️`, `😆`) | `MessageReactionEventDto` |
| `POST` | `/api/conversations/{id}/polls` | Tạo cuộc bình chọn mới | `{ question, options: string[], isMultipleChoice: boolean, closesAt?: string }` | `MessageDto` |
| `POST` | `/api/conversations/{id}/polls/{pollId}/vote` | Bỏ phiếu bình chọn | `{ optionIds: Guid[] }` | `PollUpdatedEventDto` |
| `POST` | `/api/conversations/{id}/polls/{pollId}/close` | Khóa bình chọn | Không có | `PollUpdatedEventDto` |
| `GET` | `/api/conversations/{id}/polls/{pollId}` | Lấy chi tiết và số phiếu bình chọn | Không có | `ChatPollDto` |

### 4.3. Quản lý Nhóm Chat (Group Management)
| Method | Endpoint | Mô tả | Request Body | Response `data` |
|---|---|---|---|---|
| `POST` | `/api/conversations/groups` | Tạo nhóm chat mới | `{ name, memberUserIds: Guid[], avatarFile? }` | `ConversationDto` |
| `PUT` | `/api/conversations/{id}/group` | Cập nhật cài đặt nhóm | `{ name?, onlyAdminsCanSend?, isApprovalRequired? }` | `GroupEventDto` |
| `POST` | `/api/conversations/{id}/avatar` | Đổi ảnh đại diện nhóm | `FormData`: `file` | `GroupEventDto` |
| `POST` | `/api/conversations/{id}/members` | Thêm thành viên vào nhóm | `{ userIds: Guid[] }` | `GroupEventDto` |
| `DELETE` | `/api/conversations/{id}/members/{userId}` | Xóa thành viên khỏi nhóm | `userId: Guid` | `GroupEventDto` |
| `PUT` | `/api/conversations/{id}/members/{userId}/role` | Phân quyền (Member/Admin) | `{ role: 'Admin' \| 'Member' }` | `GroupEventDto` |
| `PUT` | `/api/conversations/{id}/members/{userId}/nickname` | Đặt biệt danh cho thành viên | `{ nickname: string }` | `GroupEventDto` |
| `POST` | `/api/conversations/{id}/transfer-owner` | Chuyển quyền Trưởng nhóm | `{ newOwnerUserId: Guid }` | `GroupEventDto` |
| `POST` | `/api/conversations/{id}/leave` | Rời khỏi nhóm | Không có | `GroupEventDto` |
| `DELETE` | `/api/conversations/{id}/disband` | Giải tán nhóm (chỉ Trưởng nhóm) | Không có | `GroupEventDto` |
| `POST` | `/api/conversations/{id}/invite-link/reset` | Đổi mã mời tham gia nhóm mới | Không có | `{ inviteCode: string, inviteUrl: string }` |
| `GET` | `/api/conversations/invite/{code}` | Xem trước thông tin nhóm qua mã mời | `code: string` | `GroupInvitePreviewDto` |
| `POST` | `/api/conversations/invite/{code}/join` | Tham gia nhóm qua mã mời | `code: string` | `GroupEventDto` |
| `GET` | `/api/conversations/{id}/join-requests` | Lấy danh sách xin vào nhóm | Không có | `GroupJoinRequestDto[]` |
| `POST` | `/api/conversations/{id}/join-requests/{requestId}/review` | Duyệt / Từ chối yêu cầu vào nhóm | `{ isApproved: boolean }` | `GroupEventDto` |

---

## 5. Nhóm API Bảng Tin (Social Feed) & Video Ngắn (Shorts)

| Method | Endpoint | Mô tả | Request / Query | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/feed` | Lấy bảng tin nhật ký (Cursor Pagination) | `?cursor=...&limit=10` | `CursorPagedResult<FeedPostDto>` |
| `GET` | `/api/feed/videos` | Lấy danh sách video Shorts | `?cursor=...&limit=10` | `CursorPagedResult<FeedPostDto>` |
| `POST` | `/api/posts` | Đăng bài viết mới | `{ content, visibility?: 'Public' \| 'Friends' }` | `PostDto` |
| `PUT` | `/api/posts/{id}` | Sửa bài viết | `{ content }` | `PostDto` |
| `DELETE` | `/api/posts/{id}` | Xóa bài viết | `id: Guid` | `null` |
| `POST` | `/api/posts/{id}/media` | Tải ảnh / video lên bài viết | `FormData`: `file` | `PostMediaDto` |
| `DELETE` | `/api/posts/{id}/media/{mediaId}` | Xóa file đính kèm bài viết | `mediaId: Guid` | `null` |
| `POST` | `/api/posts/{id}/reaction` | Thả / Đổi reaction bài viết | `{ type: 'Like' \| 'Love' \| 'Haha' \| 'Wow' \| 'Sad' \| 'Angry' }` | `{ reactionCount: number, userReaction: string }` |
| `DELETE` | `/api/posts/{id}/reaction` | Bỏ reaction bài viết | `id: Guid` | `null` |
| `GET` | `/api/posts/{postId}/comments` | Lấy bình luận của bài viết | `?pageNumber=1&pageSize=20` | `PagedResult<CommentDto>` |
| `POST` | `/api/posts/{postId}/comments` | Thêm bình luận | `{ content, replyToCommentId? }` | `CommentDto` |
| `PUT` | `/api/comments/{id}` | Sửa bình luận | `{ content }` | `CommentDto` |
| `DELETE` | `/api/comments/{id}` | Xóa bình luận | `id: Guid` | `null` |

---

## 6. Nhóm API Thông Báo, Trực Tuyến & Tìm Kiếm

| Method | Endpoint | Mô tả | Request / Query | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/notifications` | Danh sách thông báo | `?pageNumber=1&pageSize=20` | `PagedResult<NotificationDto>` |
| `GET` | `/api/notifications/unread-count` | Số lượng thông báo chưa đọc | Không có | `{ unreadCount: number }` |
| `POST` | `/api/notifications/{id}/read` | Đánh dấu 1 thông báo đã đọc | `id: Guid` | `NotificationDto` |
| `POST` | `/api/notifications/read-all` | Đánh dấu tất cả thông báo đã đọc | Không có | `null` |
| `GET` | `/api/presence/online-friends` | Danh sách bạn bè đang online | Không có | `OnlineFriendDto[]` (gồm `userId`, `isOnline`, `lastSeenAt`) |
| `POST` | `/api/presence/batch` | Kiểm tra trạng thái online theo danh sách ID | `{ userIds: Guid[] }` | `UserPresenceStatusDto[]` |
| `GET` | `/api/search` | Tìm kiếm hợp nhất | `?q=...&type=all\|users\|posts\|conversations` | `UnifiedSearchResponse` |
| `GET` | `/api/search/suggestions` | Gợi ý tìm kiếm nhanh | `?q=...` | `{ queries: string[], users: PublicUserProfileDto[] }` |
| `GET` | `/api/calls/ice-servers` | Lấy cấu hình STUN/TURN server cho WebRTC | Không có | `RTCIceServerConfigDto` |

---

## 7. Đặc Tả SignalR Realtime Hub (`/hubs/chat`)

### 7.1. Kết nối Hub
- **URL:** `${apiBaseUrl}/hubs/chat?access_token=${accessToken}`
- **Giao thức:** WebSockets / Long Polling (tự động fallback).
- **Tự động kết nối lại:** cấu hình quãng lặp `[0, 1000, 2000, 5000, 10000]` ms.

### 7.2. Phương thức Client Gọi lên Server (`hub.invoke(...)`)
| Phương thức | Tham số | Mô tả |
|---|---|---|
| `SendMessage` | `(conversationId: Guid, request: SendMessageRequest)` | Gửi tin nhắn realtime |
| `TypingStarted` | `(conversationId: Guid)` | Báo đang gõ tin nhắn |
| `TypingStopped` | `(conversationId: Guid)` | Báo dừng gõ tin nhắn |
| `MarkDelivered` | `(conversationId: Guid, messageId: Guid)` | Báo tin nhắn đã nhận tới máy |
| `MarkRead` | `(conversationId: Guid, request: MarkReadRequest)` | Báo đã đọc tin nhắn |
| `EditMessage` | `(messageId: Guid, request: EditMessageRequest)` | Sửa tin nhắn realtime |
| `DeleteMessage` | `(messageId: Guid)` | Xóa tin nhắn realtime |
| `JoinConversation` | `(conversationId: Guid)` | Gia nhập phòng chat SignalR |
| `LeaveConversation` | `(conversationId: Guid)` | Rời phòng chat SignalR |
| `StartCall` | `(request: StartCallRequest)` | Bắt đầu gọi 1-1 (Voice/Video) |
| `AcceptCall` | `(callSessionId: Guid)` | Đồng ý cuộc gọi đến |
| `RejectCall` | `(callSessionId: Guid)` | Từ chối cuộc gọi đến |
| `EndCall` | `(callSessionId: Guid, reason?: string)` | Kết thúc cuộc gọi |
| `SendRtcOffer` | `(request: SendRtcOfferRequest)` | Gửi WebRTC SDP Offer |
| `SendRtcAnswer` | `(request: SendRtcAnswerRequest)` | Gửi WebRTC SDP Answer |
| `SendRtcIceCandidate`| `(request: SendRtcIceCandidateRequest)` | Gửi WebRTC ICE Candidate |

### 7.3. Sự kiện Server Đẩy về Client (`hub.on(...)`)
| Tên Sự Kiện | Kiểu Dữ Liệu Nhận Được | Mô tả |
|---|---|---|
| `ReceiveMessage` | `MessageDto` | Nhận tin nhắn mới (Text, Media, Voice, Poll, CallLog) |
| `MessageUpdated` | `MessageDto` | Tin nhắn bị sửa nội dung |
| `MessageDeleted` | `MessageDeletedDto` | Tin nhắn bị xóa / thu hồi |
| `UserTyping` | `TypingEventDto` | Đối phương đang gõ (`isTyping: true/false`) |
| `MessageDelivered` | `MessageDeliveryDto` | Tin nhắn đã nhận tới người bên kia |
| `MessageRead` | `MessageReadDto` | Tin nhắn đã được đọc |
| `UserPresenceChanged` | `UserPresenceDto` | Người dùng vừa Online hoặc Offline |
| `ConversationUpdated`| `ConversationDto` | Cập nhật thông tin hội thoại |
| `GroupUpdated` | `GroupEventDto` | Đổi tên/avatar/cài đặt nhóm |
| `GroupMemberAdded` | `GroupEventDto` | Có thành viên mới vào nhóm |
| `GroupMemberRemoved`| `GroupEventDto` | Thành viên bị xóa hoặc rời nhóm |
| `GroupDisbanded` | `GroupEventDto` | Nhóm bị giải tán |
| `MessageReactionUpdated`| `MessageReactionEventDto` | Có người thả hoặc đổi reaction |
| `MessagePinned` | `MessagePinEventDto` | Có tin nhắn vừa được ghim |
| `MessageUnpinned` | `MessagePinEventDto` | Tin nhắn vừa bị gỡ ghim |
| `PollUpdated` | `PollUpdatedEventDto` | Bình chọn có lượt vote mới hoặc bị khóa |
| `JoinRequestUpdated`| `GroupEventDto` | Có yêu cầu xin vào nhóm mới / đã duyệt |
| `NotificationReceived`| `NotificationDto` | Nhận thông báo mới realtime |
| `NotificationRead` | `NotificationReadEventDto` | Thông báo đã đọc |
| `NotificationCountChanged`| `NotificationCountDto` | Cập nhật số thông báo chưa đọc |
| `CallRinging` | `CallSessionDto` | Chuông reo cuộc gọi đi / đến |
| `CallAccepted` | `CallSessionDto` | Cuộc gọi được đối phương nhấc máy |
| `CallRejected` | `CallEndedDto` | Cuộc gọi bị từ chối |
| `CallEnded` | `CallEndedDto` | Cuộc gọi đã kết thúc |
| `CallBusy` | `CallSessionDto` | Người nhận đang bận cuộc gọi khác |
| `ReceiveCallOffer` | `CallOfferDto` | Nhận WebRTC SDP Offer từ người gọi |
| `ReceiveCallAnswer` | `CallAnswerDto` | Nhận WebRTC SDP Answer từ người nhận |
| `ReceiveIceCandidate`| `CallIceCandidateDto` | Nhận ICE Candidate để thiết lập luồng P2P |

---

## 8. Hướng Dẫn Phát Triển Giao Diện Khi Không Có Backend (Mock Guide)

Lập trình viên giao diện hoàn toàn có thể test hoặc demo tính năng mà không cần khởi động máy chủ C# .NET:

1. **Mock Service Trực Tiếp:**
   Trong `src/services/api/services.ts`, các hàm API đều trả về `Promise<T>`. Bạn có thể tạo file mock `src/services/api/mockServices.ts` trả về dữ liệu mẫu có sẵn để gán vào `services.ts`.
2. **Kiểm Thử Logic Bằng Vitest:**
   Toàn bộ logic xử lý tin nhắn, sắp xếp tin, ghim tin, bình chọn, mention, refresh token đều có sẵn bộ test tại `src/__tests__/*`. Chạy `npm test` để kiểm tra độ chính xác mà không cần backend thật.
3. **Chuyển Đổi Server Nhanh Trên App:**
   Tại màn hình Đăng nhập hoặc mục Hồ sơ cá nhân, app đã tích hợp sẵn modal **Cài đặt Server API** cho phép nhập bất kỳ URL mock nào (hoặc chuyển nhanh giữa ngrok và local emulator `http://10.0.2.2:5114`).
