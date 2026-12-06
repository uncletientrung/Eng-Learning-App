# Cài đặt luồng Speaking assessment

## Database

- Database mới: import `database/englearning.sql` đã cập nhật.
- Database hiện có: chạy `dotnet ef database update --project .\EnglishLearning.DAL --startup-project .\EnglishLearning.API` từ `backend/EnglishLearning`. Migration mới chuyển kết quả chấm mới nhất sang lượt làm, đổi khóa ngoại tiêu chí sang `attempt_id`, thêm `Issues` và xóa bảng `speaking_grades`.
- Không chạy đồng thời migration EF và script SQL nâng cấp cho cùng database.
- Mặc định API lưu file ghi âm trong `frontend/public/assets/speaking`, tính từ thư mục dự án API; có thể đổi bằng cấu hình `Speaking:AudioStoragePath`. Database lưu đường dẫn tương đối trong thư mục này, nên không cần sửa `audio_url` khi di chuyển file và giữ nguyên cấu trúc thư mục.
- Thư mục ghi âm được bỏ qua bởi Git nhưng nằm trong `public`: bất kỳ ai biết URL đều có thể tải file mà không cần đăng nhập. Khi deploy cần cấp quyền ghi và dùng ổ đĩa bền vững; bản build frontend chỉ chứa các file có mặt lúc build, không tự cập nhật khi backend ghi thêm file. Nếu frontend và backend triển khai riêng, cần cấu hình lưu trữ phù hợp cho backend.

## Điều kiện sử dụng

- Người học cần đăng nhập; access token hiện có được gửi dưới dạng Bearer token.
- Trình duyệt cần quyền microphone, `MediaRecorder` và `SpeechRecognition` (Chrome/Edge). Transcript được nhận diện tự động và chỉ đọc; transcript không thể sửa thủ công.
- Khi đang trả lời, nút ghi âm lại hủy bản thu và transcript chưa lưu rồi bắt đầu bản thu mới mà không gửi bản cũ lên máy chủ.
- Sau khi lưu câu trả lời, khung chat hiển thị trình phát audio và transcript tương ứng. Audio trong ứng dụng được tải qua endpoint đã xác thực quyền sở hữu lượt làm, nhưng file trong `public` vẫn có thể truy cập trực tiếp qua URL.
- Sau khi lưu, người học có thể nghe lại và chọn câu hỏi tiếp theo hoặc ghi âm lại; với câu cuối (và Part 2) có thể nộp bài. Khi ghi âm lại, câu trả lời cũ được ẩn khỏi chat nhưng chỉ bị xóa sau khi bản ghi mới được lưu thành công; hủy ghi âm lại sẽ hiển thị bản cũ.
- Âm thanh được chuẩn hóa sang WAV PCM 16 kHz mono, 16-bit trước khi tải lên. Bản ghi cần dài từ 2 giây đến 3 phút và có mức tín hiệu tối thiểu; frontend kiểm tra trước khi lưu, backend kiểm tra lại để từ chối file im lặng hoặc sai định dạng.
- Ghi âm tự dừng theo `responseTime` của câu hỏi (tối đa 3 phút). Nếu không cấu hình, mặc định là 30 giây cho Part 1, 120 giây cho Part 2 và 60 giây cho Part 3. Part 2 dùng `preparationTime` của câu hỏi; mặc định 60 giây và người học có thể bỏ qua sau khi bắt đầu chuẩn bị để trả lời ngay.
- Model Gemini được cấu hình phải hỗ trợ đầu vào audio. Gemini nhận cả audio và transcript; audio là bằng chứng chính cho Fluency & Coherence và Pronunciation.

## Trạng thái lượt làm

`IN_PROGRESS` → `SUBMITTED` → `GRADING` → `GRADED` hoặc `GRADING_FAILED`.

Backend tự đưa các lượt `SUBMITTED`/`GRADING` chưa hoàn tất vào hàng đợi khi khởi động lại. Điểm tổng và JSON kết quả được lưu trên `user_speaking_attempts`; điểm từng tiêu chí, nhận xét và danh sách lỗi được lưu trên `speaking_criterion_scores` theo `attempt_id`. Khi chấm lại cùng một lượt, kết quả tiêu chí được cập nhật theo kết quả mới nhất.

Mỗi người học có tối đa một lượt `IN_PROGRESS` cho mỗi đề và có thể làm dở nhiều đề khác nhau. Mở đề hoặc nghe câu hỏi không tạo lượt trong database; lượt được tạo khi lưu câu trả lời có ghi âm. Chỉ khi đã lưu ít nhất một bản ghi âm, đề mới được tính là đã luyện và hiển thị lựa chọn tiếp tục hoặc làm mới. Các lượt rỗng từ trước được dùng lại khi lưu câu nhưng không hiển thị là bài làm dở. Khi chọn làm mới, lượt làm dở, câu trả lời và file ghi âm đã lưu của lượt đó bị xóa; lượt mới chỉ được tạo khi lưu câu có ghi âm. Bản ghi chưa lưu không được khôi phục. Khi API khởi động, các lượt Writing và Speaking `ABANDONED` cũ được xóa cùng dữ liệu liên quan và file ghi âm Speaking. Hãy sao lưu database và thư mục ghi âm trước khi cập nhật nếu cần giữ dữ liệu cũ.
