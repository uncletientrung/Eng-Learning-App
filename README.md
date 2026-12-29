<!-- author: uncletientrung -->
- [Giới thiệu đề tài](#giới-thiệu-đề-tài)
- [Thành viên & Đóng góp](#thành-viên--đóng-góp)
- [Chức năng chính](#chức-năng-chính)
- [Cài đặt & Chạy chương trình](#cai-dat)
- [Tài khoản sử dụng](#tài-khoản-sử-dụng)
- [Trang Quản trị (Admin)](#admin)
- [Giao diện hệ thống](#giao-diện)


# Đồ án IELTSUNNY - Website luyện thi IELTS  <img src="https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExa2NvMDl5eDh0Nzk1aHI5bDEwMjBwZTNrYms4M2plOW1zOXk5NnQzMiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/u1WhXLjwgcXpHJBMRM/giphy.gif" width="50">

## Giới thiệu đề tài
IELTSUNNY là website luyện thi IELTS trực tuyến. Trên cùng một tài khoản, học viên luyện đủ bốn kỹ năng Listening, Reading, Writing, Speaking, luyện dịch Việt - Anh, ôn ngữ pháp và học từ vựng bằng flashcard.

Bài Listening và Reading được chấm tự động và quy đổi ra band IELTS. Bài Writing, Speaking và Translation được AI (Google Gemini) chấm điểm kèm nhận xét.

Hệ thống gồm hai phần:
- **Trang học viên:** luyện đề, xem kết quả, theo dõi tiến độ học và mua gói học.
- **Trang quản trị:** quản lý nội dung học, bài nộp, người dùng, đơn hàng, gói học và thống kê doanh thu.

## Thành viên & Đóng góp
| Thành viên | MSSV | Vai trò |
|----|------|--------|
| <img src="https://media.giphy.com/media/WUlplcMpOCEmTGBtBW/giphy.gif" width="25"> Nguyễn Tiến Trung | 3123410396 | Nhóm trưởng |
| <img src="https://media.giphy.com/media/WUlplcMpOCEmTGBtBW/giphy.gif" width="25"> Hàn Gia Hào | Chưa cập nhật | Thành viên |
| <img src="https://media.giphy.com/media/WUlplcMpOCEmTGBtBW/giphy.gif" width="25"> Trương Minh Vũ | 3123410437 | Thành viên |
| <img src="https://media.giphy.com/media/WUlplcMpOCEmTGBtBW/giphy.gif" width="25"> Nguyễn Phạm Tuấn Khôi | 3123410174 | Thành viên |

## Chức năng chính
| Chức năng | Mô tả |
|----|------|
| **Listening** | Luyện từng Part, luyện cả đề hoặc thi thử 45 phút. Nộp bài xong có band, giải thích từng câu và lời thoại. |
| **Reading** | Luyện từng Passage, luyện cả đề hoặc thi thử 60 phút. Nộp bài xong có band và giải thích từng câu. |
| **Writing** | Viết Task 1 và Task 2, bài tự lưu trong lúc viết. AI chấm theo 4 tiêu chí IELTS. |
| **Speaking** | Trả lời Part 1, 2, 3 bằng micro. AI chấm từ bản ghi âm theo 4 tiêu chí IELTS. |
| **Translation** | Dịch từng câu Việt - Anh theo 4 cấp độ, có từ gợi ý. AI chấm trên thang 100. |
| **Grammar** | Đọc lý thuyết ngữ pháp theo nhóm, chủ đề và bài học. |
| **Vocabulary** | Học từ vựng và thành ngữ theo chủ đề, tự tạo sổ từ, tra từ điển khi thêm từ. |
| **Flashcard** | Ôn từ theo lịch lặp lại ngắt quãng, nhắc những từ đã đến hạn. |
| **Theo dõi tiến độ** | Band mục tiêu, ngày thi, chuỗi ngày học, lịch học và lịch sử làm bài. |
| **Gói học** | Mua gói theo kỹ năng, thanh toán bằng mã QR, xem hạn dùng của từng kỹ năng. |
| **Tài khoản** | Đăng nhập bằng email hoặc Google, đặt lại mật khẩu qua email, cập nhật hồ sơ. |

Dữ liệu có sẵn ngay sau khi cài đặt:

| Nội dung | Số lượng |
|----|------|
| Listening | 9 đề, mỗi đề 4 Part và 40 câu |
| Reading | 16 đề, mỗi đề 3 Passage và 40 câu |
| Writing | 35 đề Task 1 và 20 đề Task 2 |
| Speaking | 11 đề Part 1, 11 đề Part 2 và 4 đề Part 3 |
| Translation | 48 bài với 1.643 câu |
| Grammar | 42 chủ đề với 253 bài học |
| Vocabulary | 11 bộ với 1.020 từ, 17 chủ đề với 300 thành ngữ |


> ## Công nghệ sử dụng
> - **Backend:** ASP.NET Core Web API (.NET 10), Entity Framework Core 9, JWT
> - **Database:** MariaDB (XAMPP), SQLite cho dữ liệu từ điển
> - **Frontend:** React 19, Vite 8, Tailwind CSS 4, React Router 7, TipTap, GSAP
> - **AI:** Google Gemini
> - **Dịch vụ khác:** đăng nhập Google, gửi email qua SMTP, VNPay sandbox
> - **Kiểm thử:** xUnit

<a id="cai-dat"></a>

> [!NOTE]
> ## Hướng dẫn chạy
> Các lệnh dưới đây dùng PowerShell trên Windows. Cần cài trước [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js](https://nodejs.org) từ bản 22.12 và [XAMPP](https://www.apachefriends.org).
>
> 1. Clone project:
>    ```powershell
>    git clone https://github.com/uncletientrung/Eng-Learning-App.git
>    cd Eng-Learning-App
>    ```
> 2. Chép file từ điển `dictionary.db` vào thư mục `database`. File nặng khoảng 179 MB nên không có trong Git, liên hệ nhóm để lấy. Nếu chưa có, tạo file rỗng để chạy được chương trình, khi đó chỉ chức năng tra từ điển không hoạt động:
>    ```powershell
>    New-Item database\dictionary.db -ItemType File
>    ```
> 3. Mở XAMPP, bật **Apache** và **MySQL**. Vào `http://localhost/phpmyadmin`, mở tab **SQL** và tạo database:
>    ```sql
>    CREATE DATABASE englearning CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
>    ```
> 4. Đặt khóa bí mật cho JWT rồi chạy API. Lần chạy đầu, API tự tạo bảng và nạp dữ liệu mẫu nên không cần import file SQL:
>    ```powershell
>    cd backend\EnglishLearning
>    dotnet user-secrets set "Jwt:SigningKey" "<chuỗi ngẫu nhiên từ 32 ký tự>" --project EnglishLearning.API
>    dotnet run --project EnglishLearning.API
>    ```
> 5. Mở thêm một cửa sổ PowerShell tại thư mục gốc của project và chạy giao diện:
>    ```powershell
>    cd frontend
>    npm install
>    npm run dev
>    ```
> 6. Truy cập website tại http://localhost:5173. Tài liệu API (Swagger) ở http://localhost:5167/swagger.

**Cấu hình thêm (không bắt buộc).** Mở PowerShell tại `backend\EnglishLearning`, đặt từng khóa bằng lệnh sau rồi chạy lại API:

```powershell
dotnet user-secrets set "<khóa>" "<giá trị>" --project EnglishLearning.API
```

| Chức năng | Khóa cần đặt |
|----|------|
| AI chấm Writing, Speaking, Translation | `Gemini:ApiKey` |
| Kết nối MySQL khác mặc định (cổng 3306, user `root`, không mật khẩu) | `ConnectionStrings:MySqlConnection` = `Server=127.0.0.1;Port=3306;Database=englearning;User ID=root;Password=<mật khẩu>;` |
| Gửi email đặt lại mật khẩu, nhận form tư vấn | `Email:Username`, `Email:Password` (mật khẩu ứng dụng Gmail), `Email:ConsultationRecipient` |
| Đăng nhập bằng Google | `Authentication:Google:ClientId`, `Authentication:Google:ClientSecret`; redirect URI khai báo ở Google là `http://localhost:5167/signin-google` |
| Quét QR thanh toán mô phỏng bằng điện thoại | `Payments:Simulator:Enabled` = `true`, sau đó chạy API kèm `--launch-profile wifi`; điện thoại và máy tính dùng chung Wi-Fi |
| Thanh toán qua VNPay sandbox | Xem [hướng dẫn bật VNPay](backend/EnglishLearning/HowToRunEFMigrations.md#bật-vnpay-sandbox) |

## Tài khoản sử dụng
| Vai trò | Email | Mật khẩu | Trang đăng nhập |
|----|------|--------|--------|
| Học viên | `minhanh@example.com` | `Demo@123` | http://localhost:5173/login |
| Quản trị viên | `quocbao@example.com` (sau khi cấp quyền) | `Demo@123` | http://localhost:5173/login-admin |

Tài khoản `minhanh` đã mở đủ các kỹ năng đến ngày 16/06/2027. Muốn xem giao diện khi chưa mua gói, hãy đăng ký một tài khoản mới.

Để cấp quyền quản trị cho `quocbao`, chọn database `englearning` trong phpMyAdmin và chạy lệnh:

```sql
UPDATE user SET Role = 'ADMIN' WHERE Email = 'quocbao@example.com';
```

<a id="admin"></a>

> [!IMPORTANT]
> ## Trang Quản trị (Admin)
> Xem chi tiết các tính năng và hướng dẫn cho trang quản trị tại: [Admin](docs/admin/README.md)

<details>
<summary><b>Dành cho người phát triển: cấu trúc thư mục, kiểm thử, ghi chú kỹ thuật</b></summary>

### Cấu trúc thư mục

```text
Eng-Learning-App/
├── frontend/                       Giao diện React
│   ├── public/                     Audio, hình ảnh, bản ghi âm Speaking
│   └── src/
│       ├── components/             Thành phần giao diện dùng lại
│       ├── pages/                  Trang học viên và trang quản trị
│       ├── services/               Gọi API
│       └── hooks, utils, constant, data
├── backend/EnglishLearning/
│   ├── EnglishLearning.API/        Controller, cấu hình, tác vụ chạy nền
│   ├── EnglishLearning.BLL/        Nghiệp vụ, DTO, gọi Gemini, gửi email
│   ├── EnglishLearning.DAL/        Entity, DbContext, migration, dữ liệu mẫu, repository
│   └── EnglishLearning.Tests/      Kiểm thử xUnit
├── database/                       File từ điển, file SQL, tài liệu
└── docs/                           README trang quản trị và ảnh giao diện
```

### Kiểm thử

```powershell
cd backend\EnglishLearning
dotnet test
```

### Đăng nhập và access token
- `POST /api/auth/login` trả về JWT có hạn 300 phút, chỉnh ở `Jwt:ExpirationMinutes`.
- Frontend lưu token trong `localStorage` và gửi qua header `Authorization: Bearer <token>`. JavaScript cùng nguồn đọc được `localStorage`, nên khi triển khai thật cần chống XSS và cân nhắc dùng cookie `HttpOnly`.
- Không đưa khóa bí mật, mật khẩu email hay API key vào `appsettings.json`. Dùng .NET User Secrets hoặc biến môi trường.

### AI chấm bài
- Model đặt ở `Gemini:Model`, thời gian chờ tối đa ở `Gemini:TimeoutSeconds` (tính bằng giây).
- Khi Gemini trả lỗi 429 hoặc 503, Speaking và Translation tự thử lại, tối đa 3 lần. Writing chỉ gọi một lần, gặp lỗi thì học viên nộp lại.
- Bài Speaking được chấm ở chế độ nền, trạng thái lần lượt là `IN_PROGRESS`, `SUBMITTED`, `GRADING`, rồi `GRADED` hoặc `GRADING_FAILED`.

### API bài Writing
Tất cả đều cần JWT của tài khoản đã mở kỹ năng Writing và chỉ trả về dữ liệu của chính tài khoản đó. Mỗi tài khoản có tối đa một bài đang viết cho mỗi đề.

| Phương thức | Đường dẫn | Công dụng |
|----|------|------|
| POST | `/api/writing-grading` | Nộp bài để chấm |
| GET | `/api/writing-grading/history` | Danh sách bài đã chấm |
| GET, DELETE | `/api/writing-grading/history/{attemptId}` | Xem hoặc xóa một bài đã chấm |
| GET | `/api/writing-grading/unattempted-exercise-ids` | Các đề chưa làm |
| GET, PUT | `/api/writing-grading/exercises/{exerciseId}/in-progress` | Đọc hoặc lưu bài đang viết |
| POST | `/api/writing-grading/exercises/{exerciseId}/restart` | Xóa bài đang viết để làm lại từ đầu |

</details>

## Giao diện
[Trang chủ & Tài khoản](#trang-chủ--tài-khoản) · [Listening](#listening) · [Reading](#reading) · [Writing](#writing) · [Speaking](#speaking) · [Translation](#translation) · [Grammar](#grammar) · [Vocabulary](#vocabulary) · [Flashcard](#flashcard) · [Lịch sử làm bài](#lịch-sử-làm-bài) · [Gói học & Thanh toán](#gói-học--thanh-toán)

Bấm vào ảnh để xem kích thước đầy đủ.

### Trang chủ & Tài khoản
Trang chủ dẫn tới từng kỹ năng, bảng giá gói học và form nhận tư vấn. Học viên đăng ký bằng email hoặc Google. Khi quên mật khẩu, hệ thống gửi link đặt lại vào email, link có hiệu lực trong 5 phút.

<h4 align="center">Trang Chủ</h4>
<img width="1600" height="3221" alt="Trang Chủ" src="docs/images/user/home.webp" />
<br>

<h4 align="center">Đăng Nhập & Đăng Ký</h4>
<p align="center">
  <img width="49%" alt="Đăng Nhập" src="docs/images/user/login.webp" />
  <img width="49%" alt="Đăng Ký" src="docs/images/user/register.webp" />
</p>
<br>

<h4 align="center">Quên Mật Khẩu & Đặt Lại Mật Khẩu</h4>
<p align="center">
  <img width="49%" alt="Quên Mật Khẩu" src="docs/images/user/forgot-password.webp" />
  <img width="49%" alt="Đặt Lại Mật Khẩu" src="docs/images/user/reset-password.webp" />
</p>
<br>

<h4 align="center">Liên Kết Tài Khoản Google & Trang Không Tồn Tại</h4>
<p align="center">
  <img width="49%" alt="Liên Kết Tài Khoản Google" src="docs/images/user/link-google.webp" />
  <img width="49%" alt="Trang Không Tồn Tại" src="docs/images/user/not-found.webp" />
</p>
<br>

<h4 align="center">Thông Tin Người Dùng</h4>
<img width="1600" height="1172" alt="Thông Tin Người Dùng" src="docs/images/user/profile.webp" />
<br>


### Listening
Học viên tìm đề theo tên, chủ đề hoặc dạng câu hỏi. **Luyện tập** cho làm từng Part hoặc cả đề, không giới hạn thời gian. **Đi thi** cho làm cả đề trong 45 phút, audio chỉ phát một lần. Sau khi nộp có thể xem lại bài làm cạnh lời thoại và nghe lại audio.

<h4 align="center">Thư Viện Đề Listening</h4>
<img width="1600" height="900" alt="Thư Viện Đề Listening" src="docs/images/user/listening-library.webp" />
<br>

<h4 align="center">Chọn Part Luyện Tập</h4>
<img width="1600" height="1004" alt="Chọn Part Luyện Tập" src="docs/images/user/listening-parts.webp" />
<br>

<h4 align="center">Phòng Thi Listening</h4>
<img width="1600" height="900" alt="Phòng Thi Listening" src="docs/images/user/listening-exam.webp" />
<br>

<h4 align="center">Kết Quả Listening</h4>
<img width="1600" height="1250" alt="Kết Quả Listening" src="docs/images/user/listening-result.webp" />
<br>

<h4 align="center">Xem Lại Bài Listening</h4>
<img width="1600" height="900" alt="Xem Lại Bài Listening" src="docs/images/user/listening-review.webp" />
<br>


### Reading
Phòng thi đặt bài đọc và câu hỏi cạnh nhau, đổi được font, cỡ chữ và xem toàn màn hình. Thi thử có 60 phút cho 40 câu. Bài đang làm dở được lưu lại để làm tiếp.

<h4 align="center">Thư Viện Đề Reading</h4>
<img width="1600" height="900" alt="Thư Viện Đề Reading" src="docs/images/user/reading-library.webp" />
<br>

<h4 align="center">Chọn Passage Luyện Tập</h4>
<img width="1600" height="909" alt="Chọn Passage Luyện Tập" src="docs/images/user/reading-parts.webp" />
<br>

<h4 align="center">Phòng Thi Reading</h4>
<img width="1600" height="900" alt="Phòng Thi Reading" src="docs/images/user/reading-exam.webp" />
<br>

<h4 align="center">Kết Quả Reading</h4>
<img width="1600" height="1250" alt="Kết Quả Reading" src="docs/images/user/reading-result.webp" />
<br>

<h4 align="center">Xem Lại Bài Reading</h4>
<img width="1600" height="900" alt="Xem Lại Bài Reading" src="docs/images/user/reading-review.webp" />
<br>


### Writing
Task 1 cần tối thiểu 150 từ, Task 2 cần tối thiểu 250 từ. Trình soạn thảo đếm số từ và tự lưu bài. Kết quả gồm band tổng, điểm 4 tiêu chí, điểm mạnh, lỗi cần sửa và gợi ý.

<h4 align="center">Thư Viện Đề Writing</h4>
<img width="1600" height="900" alt="Thư Viện Đề Writing" src="docs/images/user/writing-library.webp" />
<br>

<h4 align="center">Phòng Viết</h4>
<img width="1600" height="1028" alt="Phòng Viết" src="docs/images/user/writing-exam.webp" />
<br>

<h4 align="center">Kết Quả Chấm Writing</h4>
<img width="1600" height="1400" alt="Kết Quả Chấm Writing" src="docs/images/user/writing-result.webp" />
<br>


### Speaking
Hệ thống đọc câu hỏi, học viên trả lời bằng micro và lời nói được chép lại tự động. Chức năng này cần trình duyệt Chrome hoặc Edge. Part 2 có 1 phút chuẩn bị. Sau khi nộp có thể nghe lại từng câu và xem điểm 4 tiêu chí.

<h4 align="center">Thư Viện Đề Speaking</h4>
<img width="1600" height="900" alt="Thư Viện Đề Speaking" src="docs/images/user/speaking-library.webp" />
<br>

<h4 align="center">Speaking Part 1 & Part 2</h4>
<p align="center">
  <img width="49%" alt="Speaking Part 1" src="docs/images/user/speaking-part1.webp" />
  <img width="49%" alt="Speaking Part 2" src="docs/images/user/speaking-part2.webp" />
</p>
<br>

<h4 align="center">Speaking Part 3 & Nghe Lại Câu Trả Lời</h4>
<p align="center">
  <img width="49%" alt="Speaking Part 3" src="docs/images/user/speaking-part3.webp" />
  <img width="49%" alt="Nghe Lại Câu Trả Lời" src="docs/images/user/speaking-answers.webp" />
</p>
<br>

<h4 align="center">Kết Quả Chấm Speaking</h4>
<img width="1600" height="1300" alt="Kết Quả Chấm Speaking" src="docs/images/user/speaking-result.webp" />
<br>


### Translation
Bốn cấp độ đi từ cấu trúc câu cơ bản đến đoạn văn Band 8.0. Học viên có thể mở từng từ gợi ý trước khi dịch. Câu đạt từ 50 điểm trở lên được tính là hoàn thành, các lần nộp đều được lưu lại.

<h4 align="center">Các Cấp Độ Luyện Dịch</h4>
<img width="1600" height="1175" alt="Các Cấp Độ Luyện Dịch" src="docs/images/user/translation-levels.webp" />
<br>

<h4 align="center">Danh Sách Bài Dịch</h4>
<img width="1600" height="1212" alt="Danh Sách Bài Dịch" src="docs/images/user/translation-lessons.webp" />
<br>

<h4 align="center">Luyện Dịch Từng Câu</h4>
<img width="1600" height="1130" alt="Luyện Dịch Từng Câu" src="docs/images/user/translation-practice.webp" />
<br>


### Grammar
Lý thuyết chia thành 6 nhóm, từ các thì đến cấu trúc nâng cao. Phần này miễn phí.

<h4 align="center">Các Nhóm Ngữ Pháp</h4>
<img width="1600" height="1260" alt="Các Nhóm Ngữ Pháp" src="docs/images/user/grammar-topics.webp" />
<br>

<h4 align="center">Bài Học Ngữ Pháp</h4>
<img width="1600" height="1200" alt="Bài Học Ngữ Pháp" src="docs/images/user/grammar-lesson.webp" />
<br>


### Vocabulary
Trang tổng quan cho đặt band mục tiêu và ngày thi, xem chuỗi ngày học, lịch học và số từ đã nhớ. Học viên học theo bộ từ có sẵn hoặc tự tạo sổ từ, khi thêm từ mới có thể chọn nghĩa từ từ điển. Phần này miễn phí, chỉ cần đăng nhập.

<h4 align="center">Tổng Quan Học Tập</h4>
<img width="1600" height="1060" alt="Tổng Quan Học Tập" src="docs/images/user/vocabulary-overview.webp" />
<br>

<h4 align="center">Tổng Quan Học Tập - Giao Diện Tối</h4>
<img width="1600" height="1060" alt="Tổng Quan Học Tập - Giao Diện Tối" src="docs/images/user/vocabulary-overview-dark.webp" />
<br>

<h4 align="center">Bộ Từ Vựng & Thành Ngữ</h4>
<p align="center">
  <img width="49%" alt="Bộ Từ Vựng" src="docs/images/user/vocabulary-sets.webp" />
  <img width="49%" alt="Thành Ngữ" src="docs/images/user/vocabulary-idioms.webp" />
</p>
<br>

<h4 align="center">Sổ Từ Của Bạn & Chi Tiết Sổ Từ</h4>
<p align="center">
  <img width="49%" alt="Sổ Từ Của Bạn" src="docs/images/user/vocabulary-notebook.webp" />
  <img width="49%" alt="Chi Tiết Sổ Từ" src="docs/images/user/vocabulary-notebook-detail.webp" />
</p>
<br>

<h4 align="center">Thêm Từ Mới</h4>
<img width="1600" height="900" alt="Thêm Từ Mới" src="docs/images/user/vocabulary-add-word.webp" />
<br>


### Flashcard
Mỗi thẻ có ba mức. **Quên** ôn lại trong ngày, **Mơ hồ** ôn lại sau 1 ngày, **Nhớ rồi** giãn dần từ 3 ngày đến 180 ngày, sau đó tính theo năm.

<h4 align="center">Trang Flashcard</h4>
<img width="1600" height="900" alt="Trang Flashcard" src="docs/images/user/flashcard-home.webp" />
<br>

<h4 align="center">Mặt Trước & Mặt Sau Flashcard</h4>
<p align="center">
  <img width="49%" alt="Mặt Trước" src="docs/images/user/flashcard-front.webp" />
  <img width="49%" alt="Mặt Sau Flashcard" src="docs/images/user/flashcard-back.webp" />
</p>
<br>


### Lịch sử làm bài
Xem lại mọi bài đã làm theo từng kỹ năng, mở chi tiết để biết câu đúng, câu sai và thời gian làm bài.

<h4 align="center">Lịch Sử Làm Bài & Chi Tiết Bài Làm</h4>
<p align="center">
  <img width="49%" alt="Lịch Sử Làm Bài" src="docs/images/user/history.webp" />
  <img width="49%" alt="Chi Tiết Bài Làm" src="docs/images/user/history-detail.webp" />
</p>
<br>


### Gói học & Thanh toán
Có 6 gói, mỗi gói mở một hoặc nhiều kỹ năng trong 30, 90 hoặc 180 ngày. Đơn chờ thanh toán trong 10 phút. Gói được kích hoạt khi quản trị viên xác nhận đơn, hoặc tự động khi dùng QR mô phỏng và VNPay sandbox.

<h4 align="center">Bảng Giá Gói Học</h4>
<img width="1600" height="2167" alt="Bảng Giá Gói Học" src="docs/images/user/premium.webp" />
<br>

<h4 align="center">Thanh Toán Bằng Mã QR</h4>
<img width="1600" height="900" alt="Thanh Toán Bằng Mã QR" src="docs/images/user/payment-qr.webp" />
<br>


---

Dữ liệu từ điển của @minhqnd (dict.minhqnd.com), giấy phép CC BY-SA 4.0.
