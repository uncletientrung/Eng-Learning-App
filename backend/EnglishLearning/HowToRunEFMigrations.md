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

## Bật VNPay Sandbox

Mặc định `Payments:Provider` là `MANUAL`, vì vậy luồng QR/đối soát thủ công vẫn
hoạt động cho đến khi bạn chủ động bật VNPay. Đăng ký tài khoản sandbox tại
`https://pay.vnpaytest.vn/dev-registration`; VNPay gửi `TmnCode` và `HashSecret`
qua email đăng ký. Tích hợp hiện tại chỉ gọi endpoint sandbox
`https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`, không phải production.

IPN phải được VNPay gọi qua HTTPS công khai. Khi phát triển local, có thể dùng
HTTPS tunnel trỏ đến cổng API trên máy; `localhost` không dùng được làm IPN URL.
Return URL là nơi trình duyệt quay về, còn IPN mới là thông báo server-to-server
dùng để kích hoạt gói. Đăng ký URL IPN công khai trong cấu hình merchant sandbox
VNPay, ví dụ `https://<tunnel>/api/payments/vnpay/ipn`.

Trước tiên, cập nhật database từ thư mục `backend/EnglishLearning`:

```powershell
dotnet ef database update --project EnglishLearning.DAL --startup-project EnglishLearning.API --context AppDbContext
```

Sau đó đặt thông tin sandbox bằng User Secrets; không commit `HashSecret` vào
repository:

```powershell
dotnet user-secrets set "Vnpay:TmnCode" "<tmn-code>" --project EnglishLearning.API\EnglishLearning.API.csproj
dotnet user-secrets set "Vnpay:HashSecret" "<hash-secret>" --project EnglishLearning.API\EnglishLearning.API.csproj
dotnet user-secrets set "Vnpay:ReturnUrl" "http://localhost:5173/premium?provider=vnpay" --project EnglishLearning.API\EnglishLearning.API.csproj
dotnet user-secrets set "Vnpay:IpnUrl" "https://<tunnel>/api/payments/vnpay/ipn" --project EnglishLearning.API\EnglishLearning.API.csproj
```

Chỉ sau khi đã có đủ thông tin sandbox và IPN HTTPS, bật provider:

```powershell
dotnet user-secrets set "Payments:Provider" "VNPAY" --project EnglishLearning.API\EnglishLearning.API.csproj
dotnet run --project EnglishLearning.API\EnglishLearning.API.csproj
```

API tạo URL checkout có chữ ký HMAC-SHA512. Endpoint
`GET /api/payments/vnpay/ipn` xác minh chữ ký, merchant, mã đơn và số tiền; chỉ
giao dịch có `vnp_ResponseCode=00` và `vnp_TransactionStatus=00` mới kích hoạt
gói. Redirect về Return URL không tự xác nhận thanh toán. Trang Premium tiếp tục
poll trạng thái trong lúc chờ IPN.

Trên hosting production, dùng secret manager/biến môi trường tương ứng, ví dụ
`Vnpay__TmnCode`, `Vnpay__HashSecret` và `Payments__Provider`. Không đưa
`HashSecret` vào frontend hoặc gửi qua chat. VNPay Sandbox chỉ phục vụ kiểm thử;
chuyển sang production cần bộ thông tin merchant production và cấu hình riêng.

## Deploy frontend Vercel, API Render và database TiDB

- Tạo Vercel project với Root Directory là `frontend`, build command `npm run build`
  và output directory `dist`. Đặt `VITE_API_URL` bằng origin của API Render,
  không thêm `/api` (ví dụ `https://<api>.onrender.com`). Các request API dùng
  chung cấu hình này; khi chưa đặt biến, frontend dùng `http://localhost:5167`
  cho local development.
- Tạo Render Web Service từ repository, chọn Docker và dùng `Dockerfile` ở root
  repository. Ứng dụng lắng nghe port `10000`.
- Đặt các biến môi trường backend trong Render, không commit vào repository:
  `ConnectionStrings__MySqlConnection` là connection string TiDB,
  `Jwt__SigningKey` là khóa bí mật JWT, và `Cors__AllowedOrigins` là domain
  Vercel (có thể phân tách nhiều origin bằng dấu phẩy).
- Nếu bật Google OAuth, đặt `Authentication__Google__FrontendCallbackUrl` về
  `https://<domain-vercel>/auth/google/callback`, thêm client ID/secret của
  Google trong Render, và đăng ký callback backend
  `https://<api>.onrender.com/signin-google` trong Google Cloud Console.
- Để dùng VNPay Sandbox, cấu hình thêm `Payments__Provider=VNPAY`,
  `Vnpay__TmnCode`, `Vnpay__HashSecret`, `Vnpay__ReturnUrl` trỏ về trang
  Premium trên Vercel, và `Vnpay__IpnUrl` trỏ tới
  `https://<api>.onrender.com/api/payments/vnpay/ipn`. Đăng ký cùng IPN URL
  trong merchant sandbox VNPay.

Vercel cần rewrite URL về SPA entry point để các route React hoạt động khi
refresh; cấu hình này nằm trong `frontend/vercel.json`. API tự áp dụng migration
khi khởi động, nên hãy backup TiDB và thử migration trên database staging trước
khi deploy database production. Khi đã kết nối GitHub và bật auto-deploy, push
lên nhánh production sẽ build/deploy từng dịch vụ riêng.
