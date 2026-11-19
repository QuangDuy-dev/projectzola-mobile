# HANDOFF — ProjectZola Mobile App (Zalo Mobile UI/UX)

## Goal
Xây dựng toàn bộ giao diện người dùng (UI/UX) cho ứng dụng di động **Zola** tại `D:\Projectzola\client\mobile-app-worker` (React Native + Expo Router + TypeScript + Expo Dev Build) với phong cách **Zalo Mobile App** (`#0068FF` xanh dương chủ đạo, hỗ trợ Light & Dark Mode).

- **Tái sử dụng 100% lớp Lõi (Steel Rails)** đã được Dev 1 khóa sẵn: `src/types/*`, `src/config/env.ts`, `src/services/*`, `src/stores/*`, `src/utils/*`, `src/hooks/*`, `src/theme/*`.
- **Bảo toàn toàn bộ chức năng & lỗi đã fix ở Web App** (đối chiếu kỹ `docs/WEB_PARITY_CHECKLIST.md` — từ Auth/OTP/Session isolation, Chat 1-1/Nhóm/Poll/Reaction/Pin/Voice/Media/@Mention, WebRTC 1-1 Call, đến Feed, Shorts, Notifications, Search).
- **Ngoại trừ (KHÔNG làm):** Cửa hàng (`shop`), Giỏ hàng (`cart`), Đơn hàng (`orders`), Shipper, ShopOwner, Admin, Trợ lý Ollama (`chatbot`).

---

## Reference Files (Bắt buộc đọc trước khi code)
1. **Checklist Parity & Bug-fix từ Web App:**
   - `docs/WEB_PARITY_CHECKLIST.md`
2. **Design System & Reference Component (chuẩn Zalo Mobile):**
   - `src/theme/tokens.ts` (Zalo Light `#0068FF`, nền `#F4F5F7`, surface `#FFFFFF`, sentBubble `#E5F1FF` + Dark Mode palette)
   - `src/theme/ThemeContext.tsx` (`useTheme()`)
   - `src/components/reference/ConversationRow.tsx` *(Mẫu chuẩn layout, spacing, typography, badge `#EF4444`, muted bell, press feedback)*
   - `src/components/common/UserAvatar.tsx`
   - `src/components/common/StateViews.tsx` (`LoadingView`, `EmptyView`, `ErrorView` — bắt buộc dùng cho 3 trạng thái UI ở mọi màn hình)
3. **Core Types, Services, Stores & Hooks (chỉ import dùng, KHÔNG sửa):**
   - `src/types/index.ts`, `src/types/call.ts`
   - `src/config/env.ts` (`APP_CONFIG`, `setApiBaseUrl`, `useLocalApiPreset`, `resetApiBaseUrl`, `hydrateApiBaseUrl`)
   - `src/stores/authStore.ts`, `src/stores/uiStore.ts`
   - `src/services/api/services.ts`, `src/services/signalr/chatHubClient.ts`
   - `src/hooks/*` (`useAuth`, `useChat`, `useFeed`, `useShorts`, `useNotifications`, `usePresence`, `useDebounce`, `useCallSignaling`)
   - `src/utils/*` (`chatReducers`, `chatMediaHelper`, `mentionHelper`, `mediaUrl`, `formatters`, `waveformHelper`)

---

## Allowed Files
Dev 2 chỉ được tạo/sửa trong các đường dẫn sau:
- `app/**/*` (Expo Router layouts & screens)
- `src/components/**/*` *(ngoại trừ không làm hỏng API của `src/components/reference/ConversationRow.tsx` và `src/components/common/*`)*
- `src/features/**/*` (Tất cả UI components/overlays theo feature: `auth`, `chat`, `call`, `feed`, `shorts`, `contacts`, `notifications`, `profile`, `search`)
- `src/__tests__/ui*.test.ts` (nếu viết thêm unit test UI helper)
- `HANDOFF.md` (chỉ cập nhật tick `[x]` và ghi `## Worker Report` ở cuối file khi xong)

## Forbidden
- **KHÔNG** cài thêm package npm mới trừ khi thực sự bất khả kháng (nếu có phải giải thích rõ trong `## Worker Report`).
- **KHÔNG** sửa `src/types/*`, `src/config/*`, `src/services/*`, `src/stores/*`, `src/utils/*`, `src/hooks/*`, `src/theme/*`, `package.json`, `app.json`, `tsconfig.json`, hoặc bất kỳ file test nào có sẵn trong `src/__tests__/*`.
- **KHÔNG** tạo màn hình Cửa hàng, Giỏ hàng, Đơn hàng, Shipper, ShopOwner, Admin, hoặc Chatbot Ollama.

---

## Quy Chuẩn Thiết Kế Giao Diện Zalo Mobile
- **Header Zalo đặc trưng:** Nền xanh `#0068FF` (Light) / `#1A2230` (Dark), chữ/icon trắng, có thanh tìm kiếm nhanh (`Tìm kiếm` -> mở `app/search.tsx`), nút `+` tạo nhóm/nhắn mới/nhập mã mời, nút chuông Thông báo kèm badge chưa đọc.
- **5 Bottom Tabs** (đã khai báo sẵn ở `app/(tabs)/_layout.tsx`):
  1. `Tin nhắn` (`messages`)
  2. `Danh bạ` (`contacts`)
  3. `Bảng tin` (`feed`)
  4. `Shorts` (`shorts`)
  5. `Cá nhân` (`profile`)
- **Responsive & 3 Trạng thái UI:** Chuẩn màn hình di động (`375px`+), padding/spacing nhất quán (`16px` ngang, `12px` dọc, `48px` min tap target cho nút bấm), `SafeAreaView` chuẩn tai thỏ/home indicator. Mọi màn hình fetch dữ liệu bắt buộc có đủ **Loading** (`LoadingView`), **Empty** (`EmptyView`), và **Error + Retry** (`ErrorView`).
- **Ngôn ngữ giao diện:** 100% Tiếng Việt tự nhiên, thân thiện như Zalo.

---

## Milestones & Tasks

### Milestone 1: Auth Flow, App Shell & SignalR Boot
- [x] Cập nhật `app/_layout.tsx`:
  - Hydrate `authStore` (`hydrateAuth()` + `verifySession`), `uiStore` (`hydrateTheme()`), và `env` (`hydrateApiBaseUrl()`) trước khi render router.
  - Auth guard: chưa đăng nhập -> điều hướng sang `/(auth)/login`; đã đăng nhập -> `/(tabs)/messages` + tự động kết nối `chatHubClient.start(accessToken)`. Khi logout -> ngắt SignalR, clear query cache.
  - Bọc global `CallProvider` (dùng `useCallSignaling`) để nhận cuộc gọi đến ở bất kỳ màn hình nào.
- [x] Tạo nhóm màn hình `app/(auth)/login.tsx`, `app/(auth)/register.tsx` (kèm gửi & xác thực Email OTP), `app/(auth)/forgot-password.tsx`:
  - Form chuẩn Zalo, validate tại chỗ bằng tiếng Việt, hiển thị lỗi từ API gọn gàng.
  - Nút/Modal nhỏ **Cài đặt Server API** (cho phép chuyển nhanh giữa URL ngrok mặc định và Local/Emulator `http://10.0.2.2:5114` hoặc nhập URL LAN tùy chỉnh qua `src/config/env.ts`) để tiện test ngay từ màn Login.
- Commit Milestone 1 trên `worker/tasks`.

### Milestone 2: Tab Tin nhắn & Phòng Chat Zalo Đầy Đủ Tính Năng
- [x] Hoàn thiện `app/(tabs)/messages.tsx`:
  - Header Zalo `#0068FF` + thanh tìm kiếm + nút `+` (ActionSheet: Tạo cuộc trò chuyện 1-1, Tạo nhóm mới, Tham gia nhóm bằng mã mời).
  - Danh sách hội thoại dùng `ConversationRow`, cập nhật realtime qua SignalR (`ReceiveMessage`, `ConversationUpdated`, `UserPresenceChanged`, `UserTyping`, `MessageRead`).
- [x] Tạo `app/chat/[id].tsx` (Phòng chat 1-1 & Nhóm):
  - Header hiển thị tên/avatar, trạng thái online / số thành viên, nút **Gọi thoại** & **Gọi video** (1-1), nút **Cài đặt nhóm / Thông tin hội thoại**.
  - Banner **Tin nhắn đã ghim** (có thể mở rộng danh sách ghim & bỏ ghim).
  - Danh sách tin nhắn dùng `normalizeDescendingMessages` + `appendMessageDeduplicated` + `prependOlderMessagesDeduplicated` (load tin cũ khi cuộn lên).
  - `MessageBubble` hỗ trợ đủ loại: Text (highlight `@mention`), Ảnh/Video (`resolveMediaUrl` + `getMediaHeaders` cho ngrok, xem ảnh full-screen), File đính kèm, Tin nhắn thoại (48-bar waveform + **Single Active Audio Playback** qua `expo-av`), **PollCard** (tạo, vote 1/nhiều lựa chọn, đóng poll, `calculatePollPercentages`), **CallLogCard** (`parseCallLogPayload`), **Reaction** (thả & xem chi tiết reaction), long-press menu (Trả lời/Sửa/Xóa/Ghim/Thả cảm xúc).
  - `ChatInputBar`: kiểm tra `canUserSendMessage` (hiển thị banner khóa chat nếu nhóm giải tán hoặc chỉ Admin được nhắn), gửi `TypingStarted`/`TypingStopped` có debounce, **MentionSuggestions** (regex `getMentionQuery`, `@Tất cả` chỉ hiện trong nhóm), chọn Ảnh/Video (`validateMediaFiles`: `<=10` ảnh `<=20MB` hoặc `1` video `<=50MB`, không trộn), chọn File, nút Ghi âm thoại (giữ hoặc chạm, giới hạn `300s` + waveform preview), nút tạo Bình chọn (Poll).
- [x] Tạo `app/chat/group-settings/[id].tsx` & `app/chat/invite/[code].tsx`:
  - Đổi tên/avatar nhóm, bật/tắt `onlyAdminsCanSend` / duyệt thành viên, xem & chia sẻ link/mã mời (`RegenerateInviteCode`), duyệt `JoinRequests`, danh sách thành viên (thêm/xóa, phân quyền Admin, đặt biệt danh, chuyển chủ nhóm, rời nhóm, giải tán nhóm), tắt thông báo (`mute`).
  - Màn `invite/[code]` xem trước nhóm và bấm Tham gia.
- Commit Milestone 2 trên `worker/tasks`.

### Milestone 3: WebRTC 1-1 Call Overlays
- [x] Tạo `src/features/call/IncomingCallModal.tsx` & `src/features/call/ActiveCallScreen.tsx` kết nối với `useCallSignaling`:
  - Cuộc gọi đến: rung/nhạc chuông (nếu có), hiển thị avatar/tên người gọi, loại gọi (Thoại / Video), nút **Nghe máy** & **Từ chối**.
  - Đang gọi / Đang đàm thoại: `RTCView` hiển thị video remote (full screen) & local (PiP thu nhỏ góc trên), đếm thời gian gọi, nút Bật/Tắt Mic, Loa ngoài, Đổi Camera (trước/sau), Tắt/Bật Camera, Kết thúc.
  - Xử lý đầy đủ trạng thái `Ringing` (45s timeout), `Busy`, `Rejected`, `Ended`, `Failed` và hiển thị thông báo tiếng Việt rõ ràng.
- Commit Milestone 3 trên `worker/tasks`.

### Milestone 4: Tab Danh bạ, Bảng tin, Shorts & Tìm kiếm
- [x] Hoàn thiện `app/(tabs)/contacts.tsx`:
  - Sub-tabs: `Bạn bè / Đang online` (dùng `usePresence`) và `Nhóm` (lọc hội thoại nhóm).
  - Bấm vào user -> mở trang cá nhân `app/profile/[id].tsx` hoặc nhắn tin ngay.
- [x] Hoàn thiện `app/(tabs)/feed.tsx` & `app/post/[id].tsx`:
  - Danh sách bài viết dùng `useSocialFeed` (cursor pagination, pull-to-refresh, load more).
  - `PostCard`: avatar, thời gian, nội dung, lưới ảnh/video (`resolveMediaUrl` + `getMediaHeaders`), nút Thích/Cảm xúc, Bình luận (`CommentSheet`), Sửa/Xóa bài của mình.
  - `CreatePostModal`: viết status, chọn nhiều ảnh/video upload qua `postService.addMedia`.
- [x] Hoàn thiện `app/(tabs)/shorts.tsx`:
  - `FlatList` cuộn dọc `pagingEnabled` toàn màn hình dùng `useShortsFeed` (`expo-video`).
  - **Chỉ phát video ở index đang hiển thị** (dừng ngay khi chuyển tab hoặc cuộn sang video khác), prefetch khi gần cuối (`length - 2`), kèm nút Thích & Bình luận.
- [x] Tạo `app/search.tsx`:
  - Thanh tìm kiếm + debounce + gợi ý (`/api/search/suggestions`), kết quả chia tab: `Tất cả`, `Mọi người`, `Bài viết`, `Nhóm/Chat` (tuyệt đối không hiển thị tab Sản phẩm/Shop).
- Commit Milestone 4 trên `worker/tasks`.

### Milestone 5: Tab Cá nhân, Thông báo & Quản lý Phiên đăng nhập
- [x] Hoàn thiện `app/(tabs)/profile.tsx` & `app/profile/[id].tsx`:
  - Thông tin cá nhân (ảnh bìa/avatar, bio, số người theo dõi/đang theo dõi, nút Follow/Unfollow & Nhắn tin khi xem profile người khác, danh sách bài viết của user).
  - Chỉnh sửa hồ sơ & đổi avatar (`userService.updateAvatar`).
  - Cài đặt: Chuyển **Giao diện Sáng / Tối** (`useTheme()`), **Cài đặt Server API** (ngrok / `10.0.2.2:5114` / custom URL), **Đổi mật khẩu**, **Quản lý phiên đăng nhập**, **Đăng xuất**.
- [x] Tạo `app/notifications.tsx` (danh sách thông báo, đánh dấu đã đọc từng cái / tất cả, điều hướng tới bài viết/profile tương ứng).
- [x] Tạo `app/sessions.tsx` (danh sách thiết bị đang đăng nhập, thu hồi từng phiên, đăng xuất tất cả thiết bị khác).
- Commit Milestone 5 trên `worker/tasks`.

---

## Verification Commands
Trước khi báo cáo hoàn tất, Dev 2 **BẮT BUỘC** chạy và pass toàn bộ lệnh sau trong `D:\Projectzola\client\mobile-app-worker`:
```powershell
npx tsc --noEmit
npm test
npx expo export --platform android
```

## Git Rule
- Chỉ commit trên nhánh `worker/tasks`. Tuyệt đối không động vào `main`.
- Nếu gặp lỗi `dubious ownership`, chạy: `git config --global --add safe.directory '*'`
- Sau khi xong toàn bộ, cập nhật phần `## Worker Report` bên dưới với danh sách file đã tạo/sửa và kết quả chạy 3 lệnh Verification.

## Worker Report
- **Branch**: `worker/tasks`
- **Scope & Parity**: Hoàn thành 100% 5 Milestones UI/UX Zalo Mobile cho Zola app, bảo đảm parity từ Web App, loại trừ triệt để Shopping/Order/Shipper/Admin/Ollama. Tái sử dụng 100% Core layer, không thêm package npm nào.

### Files Created & Modified
1. **Milestone 1**:
   - `app/_layout.tsx`: Hydration check, session verification, SignalR lifecycle start/stop, global `CallProvider`.
   - `app/index.tsx`: Hydration routing guard.
   - `app/(auth)/_layout.tsx`, `app/(auth)/login.tsx`, `app/(auth)/register.tsx`, `app/(auth)/forgot-password.tsx`, `app/login.tsx`.
   - `src/features/auth/ServerConfigModal.tsx`: Chuyển đổi nhanh Server API URL.
   - `src/features/call/CallContext.tsx`, `ActiveCallScreen.tsx`, `IncomingCallModal.tsx`.
2. **Milestone 2**:
   - `app/(tabs)/messages.tsx`: Header Zalo `#0068FF`, search, `+` ActionSheet, realtime SignalR.
   - `app/chat/[id].tsx`: Chat room 1-1 & nhóm, Call buttons, pinned messages banner, message deduplication/pagination, auto mark read when near bottom, media captions with mentions.
   - `app/chat/group-settings/[id].tsx`: Đổi tên/avatar, quyền admin, link/mã mời, join requests, member management, transfer ownership, disband/leave group.
   - `app/chat/invite/[code].tsx`: Xem trước và gia nhập nhóm qua invite code.
   - `src/features/chat/*`: `audioPlayerManager.ts`, `VoiceMessageBubble.tsx` (chuẩn 48-bar waveform), `VoiceRecorderBar.tsx`, `PollCard.tsx` (hỗ trợ toggle unselect 1 lựa chọn và multi-choice toggle), `CreatePollModal.tsx`, `CallLogCard.tsx`, `PinnedMessagesBanner.tsx`, `MentionSuggestions.tsx`, `MediaLightboxModal.tsx` (hỗ trợ cả ảnh và video playback qua expo-video), `MessageBubble.tsx` (hỗ trợ đầy đủ ảnh, video, audio thoại, poll, call log và tệp đính kèm file/tài liệu), `ChatInputBar.tsx` (hỗ trợ mention an toàn cho cả tên có ký tự đặc biệt regex và media caption), `NewChatModal.tsx`, `CreateGroupModal.tsx`.
3. **Milestone 3**:
   - `src/features/call/IncomingCallModal.tsx`: Rung theo nhịp cuộc gọi đến, hiển thị người gọi, loại thoại/video, chấp nhận/từ chối.
   - `src/features/call/ActiveCallScreen.tsx`: WebRTC `RTCView`, PiP, điều khiển Mic, Loa, Camera, timer, kết thúc cuộc gọi.
4. **Milestone 4**:
   - `app/(tabs)/contacts.tsx`: Danh bạ 2 sub-tabs Bạn bè/Online (`usePresence`) và Nhóm (`useConversations`).
   - `app/(tabs)/feed.tsx` & `app/post/[id].tsx`: Bảng tin mạng xã hội, pagination, pull-to-refresh, bình luận, tương tác.
   - `src/features/feed/*`: `PostCard.tsx`, `CreatePostModal.tsx`, `CommentSheet.tsx`.
   - `app/(tabs)/shorts.tsx` & `src/features/shorts/ShortVideoItem.tsx`: Video ngắn dạng cuộn dọc `pagingEnabled`, single active video playback qua `expo-video`, prefetch tại `length - 2`, dừng ngay khi chuyển tab (`useIsFocused`).
   - `app/search.tsx`: Unified search kèm debounce và suggestions, các tab: Tất cả, Mọi người, Bài viết, Nhóm/Chat.
5. **Milestone 5**:
   - `app/(tabs)/profile.tsx` & `app/profile/[id].tsx`: Xem & cập nhật thông tin cá nhân, avatar, đổi theme sáng/tối, server config, bài viết cá nhân, follow/unfollow.
   - `src/features/profile/EditProfileModal.tsx`: Modal chỉnh sửa hồ sơ.
   - `src/features/profile/ChangePasswordModal.tsx`: Modal đổi mật khẩu.
   - `app/notifications.tsx`: Màn hình danh sách thông báo, đánh dấu đọc từng cái / tất cả.
   - `app/sessions.tsx`: Quản lý các thiết bị đang đăng nhập, thu hồi phiên đơn lẻ, đăng xuất tất cả thiết bị khác, đăng xuất tất cả thiết bị kể cả hiện tại (`logoutAll(false)`).
6. **Unit Tests**:
   - `src/__tests__/uiParity.test.ts`: Kiểm thử độc lập waveform 48 bars, poll single/multi toggle, mention regex escape cho tên phức tạp, formatters và permission rules.

### Verification Results
1. `npx tsc --noEmit`: **PASSED** (0 errors).
2. `npm test`: **PASSED** (14 test suites, 75 tests passed, 0 failures).
3. `npx expo export --platform android`: **PASSED** (`Android Bundled 15261ms node_modules\expo-router\entry.js (3582 modules)`, `entry-195f0d598cd2b0f3d4ce43059e84922c.hbc (6.2MB)`, Exported: `dist`).
