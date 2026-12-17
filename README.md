# StudyHub

StudyHub là website học nhóm: đăng ký/đăng nhập, tạo phòng bằng mã mời, gọi video/âm thanh ngay trong website và tự ghi nhận thời gian học khi kết nối cuộc gọi.

## Tính năng hiện có trong mã nguồn
- Đăng ký bằng email, tên hiển thị và mật khẩu; đăng nhập qua Supabase Auth.
- Tạo phòng học hoặc tham gia bằng mã mời.
- Cuộc gọi nhúng bằng Jitsi Meet (không cần mở Google Meet riêng).
- Bộ đếm cá nhân bắt đầu khi Jitsi báo đã kết nối; dừng khi rời cuộc gọi.
- Heartbeat giúp giới hạn thời gian ghi nhận gần lần cuối trình duyệt còn hoạt động nếu người dùng đóng tab đột ngột.
- Tổng thời gian và bảng xếp hạng theo thời gian học.
- Giao diện responsive cho máy tính và điện thoại.

## 1. Tạo Supabase project
1. Tạo project tại https://supabase.com.
2. Mở SQL Editor và chạy toàn bộ nội dung `supabase/schema.sql`.
3. Trong Authentication > URL Configuration, thêm URL trang web vào Site URL / Redirect URLs sau khi triển khai.
4. Trong Project Settings > API, lấy Project URL và anon/public key.

## 2. Chạy trên máy
1. Sao chép `.env.example` thành `.env.local`.
2. Điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.
3. Chạy:

```bash
npm install
npm run dev
```

## 3. Triển khai GitHub Pages
1. Trong repository Settings > Secrets and variables > Actions, tạo hai Repository secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Vào Settings > Pages, chọn Build and deployment source là **GitHub Actions**.
3. Mỗi lần push lên nhánh `main`, workflow sẽ build và deploy.
4. Sau deploy, thêm URL GitHub Pages vào Supabase Authentication > URL Configuration.

## Lưu ý quan trọng
- Cuộc gọi được cung cấp bởi dịch vụ Jitsi Meet công khai tại `meet.jit.si`; chất lượng, giới hạn sử dụng và điều khoản do Jitsi quyết định. Với cộng đồng lớn hoặc cần kiểm soát riêng tư, nên triển khai Jitsi riêng.
- Thời gian được tính theo sự kiện kết nối của cuộc gọi trong trình duyệt. Website không thể xác minh người dùng có đang tập trung học hay không.
- Email không được hiển thị trên bảng xếp hạng; chỉ tên hiển thị và tổng thời gian học được công khai cho người đăng nhập.
- Chỉ dùng Supabase anon/public key ở frontend. Tuyệt đối không đưa `service_role` key vào website.
- Đây là phiên bản MVP; cần kiểm thử trên project Supabase thật trước khi dùng cho nhóm đông người.
