# StudyHub Streak

StudyHub là website học nhóm với đồng hồ tính giờ cá nhân, phòng học bằng mã mời, chuỗi học theo giờ và bảng xếp hạng.

## Trạng thái repository

Đây là bản khởi tạo repository. Các tệp giao diện và backend của dự án vẫn đang được bổ sung; repository hiện chưa phải bản chạy hoàn chỉnh.

## Quy tắc tính điểm dự kiến
- Mỗi đủ 60 phút trong một buổi học được cộng 1 chuỗi cá nhân.
- Nếu ít nhất 2 thành viên cùng đạt 60 phút trong một buổi, phòng được cộng 1 chuỗi nhóm khi chủ phòng kết thúc buổi.
- Bảng xếp hạng sắp theo tổng thời gian học tích lũy.

## Công nghệ
React, Vite, CSS, Supabase Auth, PostgreSQL, RPC, Row Level Security và Lucide React.

## Lưu ý
Link Google Meet chỉ mở cuộc gọi; StudyHub chưa tự xác minh người tham gia Meet. Người dùng tự bật/tạm dừng bộ đếm trên website. Không đưa Supabase `service_role` key vào frontend.
