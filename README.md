# 📱 Zola Mobile App (React Native + Expo Dev Build)

Ứng dụng di động **Zola** được xây dựng trên nền tảng **React Native** kết hợp **Expo SDK 58 (New Architecture)**, **Expo Router**, **WebRTC** và **SignalR Realtime**. Giao diện ứng dụng được thiết kế bám sát trải nghiệm quen thuộc của **Zalo Mobile App** (`#0068FF` xanh Zalo, hỗ trợ cả giao diện Sáng & Tối).

Toàn bộ các tính năng cốt lõi và các lỗi frontend đã được tối ưu hóa đồng bộ với phiên bản Web App (loại trừ các chức năng thương mại điện tử: giỏ hàng, cửa hàng, shipper, admin và chatbot Ollama).

---

## 🌟 Tính Năng Nổi Bật

1. **Nhắn Tin & Trò Chuyện (Chuẩn Zalo):**
   * Trò chuyện 1-1 và Nhóm chat realtime qua **SignalR**.
   * Tin nhắn văn bản, gắn thẻ `@mention` (gợi ý thông minh, `@Tất cả` trong nhóm).
   * Gửi nhiều ảnh (tối đa 10 ảnh), video, tệp tài liệu đính kèm.
   * Ghi âm tin nhắn thoại với sóng âm trực quan 48 vạch waveform (`expo-audio`), giới hạn 300s, cơ chế dừng phát đơn luồng.
   * Thả cảm xúc (Reactions) và xem chi tiết người thả cảm xúc trên từng tin nhắn.
   * Ghim / Bỏ ghim tin nhắn quan trọng, thanh banner tin nhắn đã ghim đầu cuộc trò chuyện.
   * Tạo cuộc bình chọn (Poll) trong nhóm, bỏ phiếu một/nhiều lựa chọn, khóa bình chọn, tính % tự động.
   * Quản lý nhóm toàn diện: đổi tên/avatar, phân quyền Phó nhóm/Admin, đặt biệt danh, duyệt thành viên, tạo link/mã mời QR, chuyển quyền Trưởng nhóm, giải tán nhóm.
2. **Gọi Thoại & Video 1-1 (WebRTC P2P):**
   * Đàm thoại thoại & video trực tiếp qua **react-native-webrtc**.
   * Báo chuông gọi đến, chấp nhận/từ chối, đếm thời gian gọi.
   * Khung hình PiP (Picture-in-Picture) xem camera bản thân và video toàn màn hình đối phương.
   * Điều khiển Bật/Tắt Mic, Loa ngoài, Đổi Camera trước/sau, Tắt Camera.
   * Tự động ghi log lịch sử cuộc gọi trong khung chat.
3. **Danh Bạ & Trực Tuyến:**
   * Danh sách bạn bè, hiển thị chấm xanh realtime khi bạn bè Online/Offline (`usePresence`).
   * Danh sách các nhóm chat đang tham gia.
4. **Bảng Tin (Nhật Ký) & Video Ngắn (Shorts):**
   * Bảng tin mạng xã hội: đăng status kèm ảnh/video, bày tỏ cảm xúc, bình luận bài viết (phân trang Cursor).
   * Tab **Shorts**: Lướt video ngắn cuộn dọc toàn màn hình dạng TikTok/Reels, tự động phát video tại vị trí đang xem và dừng ngay khi cuộn qua video khác (`expo-video`).
5. **Tìm Kiếm Hợp Nhất & Thông Báo:**
   * Tìm kiếm theo thời gian thực (debounce) có gợi ý: tìm Người dùng, Bài viết, Hội thoại.
   * Danh sách thông báo tương tác, đếm số chưa đọc, đánh dấu đã đọc.
6. **Hồ Sơ & Quản Lý Phiên Đăng Nhập:**
   * Xem hồ sơ cá nhân và người khác, theo dõi (Follow/Unfollow).
   * Đổi ảnh đại diện, cập nhật tiểu sử, đổi mật khẩu.
   * **Quản lý thiết bị đăng nhập:** Xem danh sách thiết bị đang online, thu hồi từng phiên hoặc đăng xuất toàn bộ thiết bị khác.
   * Chuyển đổi giao diện Sáng (Light Mode) / Tối (Dark Mode).
   * **Cài đặt Server API:** Cho phép đổi nhanh URL Backend (ngrok, localhost `10.0.2.2:5114`, hoặc IP LAN) ngay trên ứng dụng.

---

## ⚡ Các Phím Tắt Tự Động Hóa 1-Click (Batch Scripts)

Tương tự như `deploy-ui.bat` bên thư mục Web App, thư mục `mobile-app` đã được tích hợp sẵn 2 file script `.bat` cực kỳ tiện lợi để bạn và đồng đội chỉ cần **nhấp đúp chuột (Double click)** là chạy ngay:

### 1. `deploy-ui.bat` (Cập nhật giao diện & Đẩy code lên nhánh riêng để tạo Pull Request)
* **Thao tác**: Nhấp đúp vào [deploy-ui.bat](file:///D:/Projectzola/client/mobile-app/deploy-ui.bat)
* **Quy tắc bảo vệ nhánh `main`**:
  * Nhánh `main` đã được thiết lập **GitHub Branch Protection** an toàn tuyệt đối: Người ngoài không thể push đè hoặc sửa đổi trực tiếp vào `main`.
  * Chỉ duy nhất bạn (chủ sở hữu repo `QuangDuy-dev`) mới có quyền duyệt và gộp (merge) code vào `main`.
* **Quy trình tự động**:
  1. Tự động kiểm tra lỗi TypeScript (`npm run build`) và chạy toàn bộ Unit Tests (`npm test`).
  2. Hỏi bạn có muốn đóng gói luôn file APK Release và cài vào điện thoại cắm cáp USB không.
  3. **Tự động tách nhánh an toàn**: Nếu đang ở `main`, script sẽ yêu cầu nhập tên nhánh (ví dụ: `dev-an`, `feature-login`, hoặc Enter để tự tạo `feature/ui-<thời-gian>`) và chuyển sang nhánh mới.
  4. Nhập ghi chú commit và đẩy code lên nhánh riêng trên GitHub.
  5. Tự động cung cấp đường link và hỏi mở trình duyệt để tạo ngay **Pull Request (PR)** gửi cho Duy kiểm duyệt!

### 2. `build-apk.bat` (Đóng gói APK Release 1-Click)
* **Thao tác**: Nhấp đúp vào [build-apk.bat](file:///D:/Projectzola/client/mobile-app/build-apk.bat)
* **Quy trình tự động**:
  1. Kiểm tra cú pháp TypeScript.
  2. Tự động cấu hình `local.properties` cho Android SDK nếu máy bạn chưa tạo.
  3. Chạy `gradlew assembleRelease` để tạo file `android/app/build/outputs/apk/release/app-release.apk`.
  4. Tự động quét thiết bị qua `adb` và hỏi cài đặt trực tiếp vào điện thoại Android.

---

* **Node.js**: Phiên bản `>= 20.x` (khuyên dùng Node 22 LTS hoặc Node 24).
* **NPM**: Đi kèm Node.
* **Java SDK (JDK)**: JDK 17 hoặc JDK 21 (khuyên dùng OpenJDK hoặc JDK đi kèm Android Studio).
* **Android Studio**:
  * Android SDK Platform 34, 35 hoặc 36.
  * Android SDK Build-Tools `35.0.0` hoặc `36.0.0`.
  * **NDK (Side by side)**: Phiên bản `27.1.12297006` (hoặc `30.0.x`).
  * **CMake**: Phiên bản `3.22.1` trở lên.

---

## ⚠️ BƯỚC BẮT BUỘC CHO WINDOWS (Tránh Lỗi Biên Dịch C++ / CMake)

React Native New Architecture (Fabric) và các thư viện native như `react-native-reanimated` khi biên dịch mã C++ trên Windows sẽ sinh ra đường dẫn sâu vượt quá giới hạn 260 ký tự (`MAX_PATH`) mặc định của Windows.

👉 **Trước khi build lần đầu tiên trên Windows, bạn CHỈ CẦN làm 1 bước duy nhất (10 giây):**
1. Nhấn phím **Windows**, gõ **PowerShell**, nhấp chuột phải chọn **Run as administrator** (Chạy với quyền Quản trị viên).
2. Dán và chạy lệnh sau:
   ```powershell
   New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
   ```
3. Đóng cửa sổ Administrator và mở lại terminal bình thường để bắt đầu dự án.

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy

### Bước 1: Cài đặt Dependencies
Dự án đã có sẵn cấu hình `.npmrc` tự động xử lý tương thích React 19:
```bash
npm install
```

### Bước 2: Cấu Hình SDK Android (`local.properties`)
Mở file `android/local.properties` (nếu chưa có, tạo mới file này) và trỏ đường dẫn tới thư mục Android SDK trên máy của bạn:
```properties
sdk.dir=C\:\\Users\\<Ten_User_Cua_Ban>\\AppData\\Local\\Android\\Sdk
```
*(Hoặc bạn có thể thêm biến môi trường Windows `ANDROID_HOME = C:\Users\<Ten_User_Cua_Ban>\AppData\Local\Android\Sdk`)*.

### Bước 3: Cấu Hình Biến Môi Trường (`.env`)
File `.env` mặc định đã có sẵn URL ngrok đang hoạt động và URL máy ảo Android:
```env
EXPO_PUBLIC_API_BASE_URL=https://provincially-dialytic-stefany.ngrok-free.dev
EXPO_PUBLIC_LOCAL_API_URL=http://10.0.2.2:5114
```

---

## 📱 Cách Chạy Ứng Dụng (Demo / Development)

### Cách 1: Chạy trực tiếp trên Điện thoại thật (Cắm cáp USB)
1. Bật **Tùy chọn nhà phát triển (Developer Options)** và **Gỡ lỗi USB (USB Debugging)** trên điện thoại Android.
2. Cắm cáp USB nối điện thoại với máy tính, chấp nhận thông báo xác nhận kết nối trên màn hình điện thoại.
3. Chạy lệnh:
   ```bash
   npx expo run:android
   ```
   *Lệnh này sẽ tự động biên dịch native module, cài đặt app lên điện thoại và khởi động Metro Bundler với tính năng **Fast Refresh** (sửa code là màn hình điện thoại đổi ngay).*

### Cách 2: Chạy trên Máy Ảo Android (Android Emulator)
1. Mở **Android Studio** → Vào **Device Manager** → Bấm **Play** để khởi động một máy ảo Android.
2. Chạy lệnh:
   ```bash
   npx expo run:android
   ```

### Các lần chạy tiếp theo (khi đã cài app native trên máy)
Bạn chỉ cần khởi động Metro Bundler cực nhanh bằng lệnh:
```bash
npx expo start --dev-client
```

---

## 📦 Cách Đóng Gói File APK Release (Cài Độc Lập Mọi Máy)

Để xuất ra file `.apk` hoàn chỉnh có thể gửi qua Zalo/Drive và cài đặt lên bất kỳ máy Android nào mà không cần kết nối máy tính:

```powershell
cd android
.\gradlew assembleRelease
```

* **Vị trí file APK sau khi đóng gói thành công:**
  ```text
  android/app/build/outputs/apk/release/app-release.apk
  ```
* File APK đã được nhúng sẵn toàn bộ JavaScript Bundle, Icons, engine WebRTC và âm thanh/video để chạy độc lập.

---

## 🧪 Kiểm Thử Tự Động (Unit Tests)

Dự án bao gồm 14 bộ kiểm thử logic tự động (Vitest) cho Auth Refresh Single-Flight, Session Isolation, SignalR Reconnect, Chat Reducers, Mention Parsing, Poll Voting, Call Signaling:
```bash
npm test
```
Kiểm tra tính toàn vẹn TypeScript:
```bash
npm run typecheck
```

---

## 📚 Tài Liệu Kỹ Thuật Chi Tiết Cho Lập Trình Viên

* **[Đặc tả Toàn bộ REST API & SignalR Realtime Hub (docs/BACKEND_API_SPEC.md)](docs/BACKEND_API_SPEC.md)**: Danh mục chi tiết 100% các endpoint, request body, response format, các phương thức SignalR và hướng dẫn Mock dữ liệu khi không chạy server backend.
* **[Checklist Parity Tính Năng (docs/WEB_PARITY_CHECKLIST.md)](docs/WEB_PARITY_CHECKLIST.md)**: Danh sách kiểm kê các quy chuẩn và lỗi frontend đã được phòng tránh từ phiên bản Web App.

---

## 📂 Cấu Trúc Thư Mục Dự Án

```text
mobile-app/
├── android/                   # Native Android Project (Gradle, NDK, C++ CMake, Manifest)
├── app/                       # Expo Router Navigation
│   ├── (auth)/                # Màn hình Đăng nhập, Đăng ký (OTP), Quên mật khẩu
│   ├── (tabs)/                # 5 Bottom Tabs: Tin nhắn, Danh bạ, Bảng tin, Shorts, Cá nhân
│   ├── chat/[id].tsx          # Phòng chat 1-1 & Nhóm đầy đủ tính năng
│   ├── chat/group-settings/   # Cài đặt nhóm, duyệt thành viên, phân quyền
│   ├── chat/invite/           # Màn hình xem trước & tham gia nhóm qua mã mời
│   ├── search.tsx             # Tìm kiếm hợp nhất
│   ├── notifications.tsx      # Danh sách thông báo
│   ├── sessions.tsx           # Quản lý thiết bị đăng nhập
│   └── _layout.tsx            # Root Layout, Auth Guard, Call Provider
├── src/
│   ├── components/            # UI Components dùng chung & Reference Components
│   ├── config/                # Cấu hình môi trường & bộ chuyển đổi API URL động
│   ├── features/              # UI & Logic theo từng phân hệ (Auth, Chat, Call, Feed, Shorts, Profile)
│   ├── hooks/                 # Custom React Hooks (useChat, useAuth, useFeed, useCallSignaling,...)
│   ├── services/              # API Client (Axios + Token Refresh Queue) & SignalR Client
│   ├── stores/                # Zustand Global Stores (authStore, uiStore)
│   ├── theme/                 # Zalo Design System Tokens (Light & Dark Mode)
│   ├── types/                 # Toàn bộ TypeScript DTOs & Interfaces
│   ├── utils/                 # Reducers, Waveform, Mention, Media URL Helpers
│   └── __tests__/             # Bộ kiểm thử tự động (14 Test Suites, 75 Tests)
├── docs/                      # Tài liệu đặc tả API & Hướng dẫn kỹ thuật
├── package.json
└── app.json                   # Cấu hình Expo, Plugins, Permissions (Microphone, Camera)
```
