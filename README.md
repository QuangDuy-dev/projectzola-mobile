# 📱 Zola Mobile App (React Native + Expo Dev Build)

Ứng dụng di động **Zola** xây dựng trên **React Native + Expo SDK 58 (New Architecture)**, **Expo Router**, **WebRTC** và **SignalR Realtime**, giao diện tối ưu theo trải nghiệm **Zalo Mobile App** (`#0068FF`, hỗ trợ Light/Dark Mode).

- **Backend Cloud (Railway — chạy 24/7):** `https://projectzola-server-production.up.railway.app`
- **Web App Live (Cloudflare Workers):** `https://projectzola-frontend.qduy173.workers.dev`
- **Repo Backend:** [`QuangDuy-dev/projectzola-server`](https://github.com/QuangDuy-dev/projectzola-server)
- **Media & Database:** Neon PostgreSQL + Cloudflare R2 CDN

---

## 🌟 1. Tính Năng Nổi Bật

1. **Nhắn Tin & Trò Chuyện (Chuẩn Zalo):**
   - Chat 1-1 và Nhóm chat realtime qua **SignalR** (`/hubs/chat`).
   - Gắn thẻ `@mention` (gợi ý thông minh, `@Tất cả` trong nhóm).
   - Gửi nhiều ảnh (tối đa 10 ảnh), video, tệp tài liệu (lưu trực tiếp trên Cloudflare R2).
   - Tin nhắn thoại có sóng âm 48 vạch waveform (`expo-audio`, tối đa 300s).
   - Thả cảm xúc (Reactions), ghim tin nhắn, bình chọn (Poll) trong nhóm.
   - Quản lý nhóm toàn diện: đổi tên/avatar, phân quyền Phó nhóm, duyệt thành viên, link/mã mời QR, chuyển quyền Trưởng nhóm, giải tán nhóm.
2. **Gọi Thoại & Video 1-1 (WebRTC P2P):**
   - Đàm thoại thoại & video trực tiếp qua `react-native-webrtc`, PiP camera, bật/tắt Mic, Loa ngoài, đổi Camera, ghi log cuộc gọi.
3. **Danh Bạ & Trạng Thái Trực Tuyến:**
   - Danh sách bạn bè, chấm xanh Online/Offline realtime (`usePresence`), danh sách nhóm chat.
4. **Bảng Tin (Nhật Ký) & Video Ngắn (Shorts):**
   - Đăng bài kèm ảnh/video, cảm xúc, bình luận (phân trang Cursor).
   - Tab **Shorts**: cuộn dọc toàn màn hình dạng TikTok/Reels (`expo-video`).
5. **Tìm Kiếm, Thông Báo & Hồ Sơ:**
   - Tìm kiếm hợp nhất (Người dùng, Bài viết, Hội thoại), thông báo realtime, quản lý thiết bị đăng nhập, Light/Dark Mode, và màn hình **Cài đặt Server API** cho phép đổi nhanh giữa Backend Cloud (Railway) và Backend Local ngay trong app.

---

## 🛠️ 2. Yêu Cầu Hệ Thống

- **Node.js**: `>= 20.x` (khuyên dùng Node 22 LTS hoặc Node 24)
- **Java SDK (JDK)**: JDK 17 hoặc JDK 21
- **Android Studio**:
  - Android SDK Platform 34 / 35 / 36
  - Android SDK Build-Tools `35.0.0` hoặc `36.0.0`
  - **NDK (Side by side)**: `27.1.12297006` (hoặc `30.0.x`)
  - **CMake**: `>= 3.22.1`

### ⚠️ Bước bắt buộc trên Windows (Tránh lỗi C++ / CMake `MAX_PATH`)
Trước khi build lần đầu trên Windows, mở **PowerShell (Run as Administrator)** và chạy đúng 1 lệnh:
```powershell
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
```

---

## 🚀 3. Cài Đặt & Chạy Nhanh Cho Đồng Đội

### Bước 1: Clone repo & cài thư viện
```bash
git clone https://github.com/QuangDuy-dev/projectzola-mobile.git
cd projectzola-mobile
npm install
```

### Bước 2: Cấu hình SDK Android (`android/local.properties`)
Tạo (hoặc sửa) file `android/local.properties`:
```properties
sdk.dir=C\:\\Users\\<Ten_User_Cua_Ban>\\AppData\\Local\\Android\\Sdk
```

### Bước 3: Chọn chế độ kết nối Backend (`.env`)
Copy từ `.env.example` thành `.env`:
```powershell
# Windows PowerShell
Copy-Item .env.example .env
```
```bash
# macOS / Linux
cp .env.example .env
```

- **Cách 1 — Chỉ làm Mobile UI (Khuyên dùng, KHÔNG cần cài .NET hay Database):**
  Giữ nguyên cấu hình mặc định trỏ thẳng lên Backend Production trên **Railway** (hoạt động 24/7):
  ```env
  EXPO_PUBLIC_API_BASE_URL=https://projectzola-server-production.up.railway.app
  EXPO_PUBLIC_LOCAL_API_URL=http://10.0.2.2:5114
  ```
  > *Lưu ý:* Backend Railway đang bật **Serverless** để tiết kiệm chi phí 0đ — nếu lâu không có người dùng, request đầu tiên có thể mất **3–8 giây** để đánh thức server, sau đó chạy nhanh bình thường.

- **Cách 2 — Làm Full-stack (Sửa cả API Backend lẫn Mobile):**
  1. Chạy Backend trên máy local kết nối với **nhánh Neon Database Branch** riêng của bạn (xem hướng dẫn chi tiết tại [`projectzola-server/README.md`](https://github.com/QuangDuy-dev/projectzola-server)).
  2. Trên Android Emulator dùng `http://10.0.2.2:5114`, còn trên điện thoại thật cùng Wi-Fi dùng IP LAN máy tính (ví dụ `http://192.168.1.15:5114`) — bạn cũng có thể đổi trực tiếp trong màn hình **Cá nhân -> Cài đặt Server API** ngay trên app!

### Bước 4: Chạy ứng dụng
- **Điện thoại thật (bật USB Debugging & cắm cáp) hoặc Máy ảo Android Emulator:**
  ```bash
  npx expo run:android
  ```
- **Các lần chạy tiếp theo (khi đã cài sẵn bản dev build trên máy):**
  ```bash
  npx expo start --dev-client
  ```

---

## 👤 4. Tài Khoản Thử Nghiệm (Seed Accounts)

| Vai trò (Role) | Username | Password |
| :--- | :--- | :--- |
| **User** | `user1` | `User@123` |
| **ShopOwner** | `shopowner1` | `Shop@123` |
| **Shipper** | `shipper1` | `Shipper@123` |
| **Admin** | `admin` | `Admin@123` |

*(Hoặc bạn có thể đăng ký tài khoản mới bằng Gmail thật — hệ thống đã gửi OTP thật về hộp thư).*

---

## ⚡ 5. Script Tự Động Hóa 1-Click (Windows)

### 1. [`deploy-ui.bat`](./deploy-ui.bat) — Kiểm tra, tách nhánh & đẩy code tạo Pull Request
- Nhánh `main` có **Branch Protection** (chỉ chủ sở hữu repo được duyệt merge PR).
- Nhấp đúp `deploy-ui.bat` để tự động:
  1. Kiểm tra TypeScript (`npm run build`) và chạy toàn bộ Unit Tests (`npm test`).
  2. Tùy chọn đóng gói APK Release và cài vào điện thoại qua USB.
  3. Tự tách nhánh mới (ví dụ `feat/...`) nếu đang ở `main`, commit, push lên GitHub và mở link tạo **Pull Request**.

### 2. [`build-apk.bat`](./build-apk.bat) — Đóng gói APK Release độc lập
- Nhấp đúp `build-apk.bat` (hoặc chạy `npm run build:apk`) để xuất file cài đặt độc lập tại:
  ```text
  android/app/build/outputs/apk/release/app-release.apk
  ```
- File APK đã nhúng sẵn JS Bundle, WebRTC, âm thanh/video và trỏ thẳng vào Backend Railway — gửi cho bất kỳ máy Android nào cài là dùng được ngay.

---

## 🧪 6. Kiểm Thử & Kiểm Tra Code

```bash
# Chạy toàn bộ Unit Tests (Vitest)
npm test

# Kiểm tra lỗi TypeScript
npm run typecheck
```

---

## 📚 7. Tài Liệu Kỹ Thuật & Cấu Trúc Dự Án

- **[Đặc tả REST API & SignalR Hub](docs/BACKEND_API_SPEC.md)**
- **[Checklist Parity Tính Năng với Web App](docs/WEB_PARITY_CHECKLIST.md)**

```text
projectzola-mobile/
├── android/                   # Native Android Project (Gradle, NDK, CMake, Manifest)
├── app/                       # Expo Router Navigation
│   ├── (auth)/                # Đăng nhập, Đăng ký (OTP), Quên mật khẩu
│   ├── (tabs)/                # 5 Bottom Tabs: Tin nhắn, Danh bạ, Bảng tin, Shorts, Cá nhân
│   ├── chat/[id].tsx          # Phòng chat 1-1 & Nhóm
│   ├── chat/group-settings/   # Cài đặt nhóm, duyệt thành viên, phân quyền
│   ├── chat/invite/           # Tham gia nhóm qua mã/link mời
│   ├── search.tsx             # Tìm kiếm hợp nhất
│   ├── notifications.tsx      # Thông báo
│   ├── sessions.tsx           # Quản lý thiết bị đăng nhập
│   └── _layout.tsx            # Root Layout, Auth Guard, Call Provider
├── src/
│   ├── components/            # UI Components dùng chung
│   ├── config/                # Cấu hình môi trường & đổi API URL động
│   ├── features/              # UI & Logic theo phân hệ (Auth, Chat, Call, Feed, Shorts, Profile)
│   ├── services/              # API Client (Axios), SignalR, WebRTC
│   └── stores/                # Zustand Stores
├── build-apk.bat              # Đóng gói APK Release 1-click
└── deploy-ui.bat              # Kiểm tra & tạo PR 1-click
```

---

## 🤝 8. Quy Ước Làm Việc Nhóm (Git Workflow)

1. Luôn tạo nhánh mới từ `main`: `git checkout -b feat/<ten-tinh-nang>` hoặc dùng [`deploy-ui.bat`](./deploy-ui.bat).
2. Không commit `.env`, `android/local.properties` hay file bí mật.
3. Chạy `npm run typecheck` và `npm test` xanh trước khi tạo Pull Request vào `main`.
