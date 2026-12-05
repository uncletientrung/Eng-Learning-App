# Chạy ứng dụng lần đầu

Yêu cầu .NET 10 SDK và MySQL/MariaDB đang chạy (XAMPP MySQL được hỗ trợ).
Từ thư mục `backend/EnglishLearning`, dùng connection string
`ConnectionStrings:MySqlConnection` trong `EnglishLearning.API/appsettings.json`.
Mặc định là `127.0.0.1:3306`, database `englearning`, user `root` không mật khẩu.
Tạo database nếu chưa có:

```sql
CREATE DATABASE englearning CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Thiết lập JWT key riêng cho môi trường phát triển; không commit key thật vào
repository:

```powershell
dotnet user-secrets set "Jwt:SigningKey" "<your-random-secret-at-least-32-bytes>" --project EnglishLearning.API\EnglishLearning.API.csproj
```

Cập nhật database rồi khởi động API:

```powershell
dotnet ef database update --project EnglishLearning.DAL --startup-project EnglishLearning.API --context AppDbContext
dotnet run --project EnglishLearning.API\EnglishLearning.API.csproj
```

API cũng tự chạy migrations và seed dữ liệu khi khởi động. Không cần tạo migration
mới cho lần chạy thông thường; chỉ dùng `dotnet ef migrations add <Name>` khi
thay đổi model/schema.

## Cập nhật schema cho Admin Writing

Migration `AddWritingAdminMetadata` bổ sung trạng thái đề và thời gian cập nhật. Khi dùng database đã có dữ liệu, chạy từ thư mục `backend/EnglishLearning`:

```
dotnet ef database update --project EnglishLearning.DAL --startup-project EnglishLearning.API
```

Các đề Writing hiện có sẽ được gán trạng thái `PUBLISHED` để tiếp tục hiển thị với học viên. Migration cũng bỏ hành vi tự cập nhật `created_at` khi sửa đề; thời điểm sửa được ghi riêng trong `updated_at`.

Khi khởi động, API chỉ tự ghi nhận migration khởi tạo hiện tại cho database cũ nếu toàn bộ bảng, cột ứng dụng và dữ liệu seed đã tồn tại. Nếu schema hoặc dữ liệu không khớp, API sẽ dừng với thông báo cụ thể; hãy sao lưu và đối chiếu dữ liệu trước khi can thiệp vào `__EFMigrationsHistory`.
