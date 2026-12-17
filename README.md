# StudyHub Streak

Website học nhóm có đồng hồ tính giờ cá nhân, phòng học dùng mã mời, chuỗi học theo giờ và bảng xếp hạng toàn hệ thống.

## Quy tắc tính điểm
- Mỗi đủ 60 phút trong một buổi học được cộng 1 chuỗi cá nhân.
- Nếu ít nhất 2 thành viên cùng đạt 60 phút trong một buổi, phòng được cộng 1 chuỗi nhóm khi chủ phòng kết thúc buổi.
- Bảng xếp hạng sắp theo tổng thời gian học tích lũy.

## Công nghệ
React, Vite, CSS, Supabase Auth, PostgreSQL, RPC, Row Level Security và Lucide React.

## Tải mã nguồn
Tải file `studyhub-streak.zip` trong repository và giải nén. Xem `README.md` bên trong gói mã nguồn để biết cách cấu hình Supabase và chạy dự án.

## Lưu ý
Link Google Meet chỉ mở cuộc gọi; StudyHub chưa tự xác minh người tham gia Meet. Người dùng tự bật/tạm dừng bộ đếm trên website. Không đưa Supabase `service_role` key vào frontend.
