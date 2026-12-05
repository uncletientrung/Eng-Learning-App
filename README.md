# Eng-Learning-App

English learning application.

## Technologies

### Frontend
- ReactJS
- Vite

### Backend
- ASP.NET Core Web API
- Entity Framework Core


## Project Structure

- frontend: ReactJS application
- backend: ASP.NET Core Web API
- docs: project documentation and database design


Cấu trúc dự án phần backend
backend/
│
├── EnglishLearning.API/
│   ├── Controllers/
│   │
│   ├── Middleware/
│   ├── Program.cs
│   └── appsettings.json
│
├── EnglishLearning.BLL/
│   ├── Services/
│   │
│   ├── Interfaces/
│   └── DTOs/
│
└── EnglishLearning.DAL/
    ├── Entities/
    │
    ├── Data/
    │   └── AppDbContext.cs
    │   └── DbSeeder.cs
    │
    ├── Repositories/
    ├── Configurations/
    └── Migrations/
    └── Interfaces/


## Chạy backend lần đầu

Yêu cầu .NET 10 SDK và MySQL/MariaDB đang chạy (XAMPP cũng được). Cấu hình
`ConnectionStrings:MySqlConnection` trong
`backend/EnglishLearning/EnglishLearning.API/appsettings.json` khớp với máy
của bạn; cấu hình mặc định dùng `127.0.0.1:3306`, database `englearning`,
user `root` không mật khẩu. Tạo database `englearning` nếu chưa có:

```sql
CREATE DATABASE englearning CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Từ thư mục `backend/EnglishLearning`, tạo JWT signing key dùng riêng cho máy
dev (ít nhất 32 byte; không commit key vào repository), rồi cập nhật schema:

```powershell
dotnet user-secrets set "Jwt:SigningKey" "<your-random-secret-at-least-32-bytes>" --project EnglishLearning.API\EnglishLearning.API.csproj
dotnet ef database update --project EnglishLearning.DAL --startup-project EnglishLearning.API --context AppDbContext
dotnet run --project EnglishLearning.API\EnglishLearning.API.csproj
```

API cũng tự áp dụng migrations và seed dữ liệu khi khởi động. Nếu cấu hình
database đúng, có thể bỏ qua lệnh `dotnet ef database update`; lệnh đó hữu ích
để thấy lỗi migration trước khi chạy API. Nếu MySQL có tài khoản/mật khẩu hoặc
cổng khác, cập nhật connection string trước khi chạy.

## Đăng nhập và access token

Backend phát JWT tại `POST /api/auth/login` sau khi xác thực email/mật khẩu
trong bảng `user`. Trước khi chạy API, cấu hình khóa ký bí mật (tối thiểu 32
byte) bằng .NET User Secrets hoặc biến môi trường `Jwt__SigningKey`; không
đưa khóa này vào `appsettings.json` hay frontend.

Ví dụ chạy trong thư mục `backend/EnglishLearning/EnglishLearning.API`:

```powershell
dotnet user-secrets set "Jwt:SigningKey" "replace-with-a-random-secret-of-at-least-32-bytes"
```

Frontend lưu `accessToken` và thông tin user trong `sessionStorage`, chỉ tồn
tại trong tab hiện tại và bị xóa khi tab đóng. API chấm Writing gửi token bằng
header `Authorization: Bearer <accessToken>`. `sessionStorage` vẫn có thể bị
đọc bởi JavaScript cùng nguồn, vì vậy cần tránh XSS; ứng dụng production nên
cân nhắc cookie `HttpOnly; Secure; SameSite` qua backend-for-frontend.

## Gemini Writing grading

Gemini grading dùng `generateContent` với JSON response schema để giữ đầu ra
đúng cấu trúc, model được cấu hình tại `Gemini:Model`, reasoning mức thấp và
tối đa 3 lỗi quan trọng cho mỗi tiêu chí. `Gemini:TimeoutSeconds` đặt giới hạn
thời gian chờ (mặc định 60 giây). Request tự retry tối đa 3 lần cho HTTP
429/503.

Lịch sử bài đã chấm được lấy từ `GET /api/writing-grading/history`; xem chi
tiết từng lượt qua `GET /api/writing-grading/history/{attemptId}`. Hai endpoint
này yêu cầu JWT và chỉ trả về lượt làm của người dùng đang đăng nhập.
`GET /api/writing-grading/unattempted-exercise-ids` trả về các đề chưa có lượt
chấm của người dùng hiện tại để lọc trạng thái **Chưa làm**.
Xóa một lượt chấm thuộc tài khoản hiện tại bằng
`DELETE /api/writing-grading/history/{attemptId}`.

Bài Writing đang nhập được tự lưu vào `user_writing_attempts` sau khi người dùng
có nội dung và đăng nhập. Lượt làm có trạng thái `IN_PROGRESS` cho phép tiếp tục;
khi chấm thành công, lượt đó chuyển thành `SUBMITTED`. Làm mới sẽ chuyển lượt
đang làm thành `ABANDONED`. Mỗi tài khoản có tối đa một lượt `IN_PROGRESS` cho
mỗi đề, đồng thời có thể lưu nhiều đề khác nhau. Khi mở đề đang làm dở, người
dùng có thể tiếp tục hoặc làm mới. Các API yêu cầu JWT:
`GET /api/writing-grading/exercises/{exerciseId}/in-progress`,
`PUT /api/writing-grading/exercises/{exerciseId}/in-progress` và
`POST /api/writing-grading/exercises/{exerciseId}/restart`.
