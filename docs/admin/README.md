<!-- author: uncletientrung -->
- [Giới thiệu](#giới-thiệu)
- [Đăng nhập trang quản trị](#dang-nhap)
- [Chức năng](#chức-năng)
- [Quy tắc quản lý dữ liệu](#quy-tac)
- [Giao diện](#giao-diện)
- [Về README chính](../../README.md)


# Trang Quản trị (Admin) - IELTSUNNY  <img src="https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExa2NvMDl5eDh0Nzk1aHI5bDEwMjBwZTNrYms4M2plOW1zOXk5NnQzMiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/u1WhXLjwgcXpHJBMRM/giphy.gif" width="50">

## Giới thiệu
Trang quản trị dùng để quản lý nội dung học, bài nộp của học viên, tài khoản, đơn hàng, gói học và doanh thu của IELTSUNNY. Chỉ tài khoản có quyền `ADMIN` vào được, tài khoản khác sẽ bị đưa về trang chủ.

<a id="dang-nhap"></a>

> [!NOTE]
> ## Đăng nhập trang quản trị
> 1. Chạy API và giao diện theo [Hướng dẫn chạy](../../README.md#cai-dat) ở README chính.
> 2. Cấp quyền `ADMIN` cho một tài khoản theo mục [Tài khoản sử dụng](../../README.md#tài-khoản-sử-dụng).
> 3. Truy cập http://localhost:5173/login-admin và đăng nhập.

## Chức năng
Thanh bên trái chia thành hai nhóm: quản lý nội dung học (từ Vocabulary đến Topics) và quản lý hệ thống (từ Users đến Thống kê).

| Mục | Đường dẫn | Mô tả |
|----|------|------|
| [Dashboard](#dashboard--thống-kê) | `/admin` | Doanh thu hôm nay, 7 ngày, tháng này; số người dùng; lịch đơn hàng; gói bán chạy; học viên chăm chỉ; band trung bình từng kỹ năng |
| [Vocabulary](#vocabulary) | `/admin/vocabulary` | Quản lý bộ từ và từ vựng, chọn nghĩa từ từ điển để điền nhanh |
| [Idioms](#idioms) | `/admin/idioms` | Quản lý chủ đề và thành ngữ |
| [Reading](#reading) | `/admin/reading` | Quản lý đề, Passage, câu hỏi, đáp án; xem và xóa bài nộp |
| [Listening](#listening) | `/admin/listening` | Quản lý đề, Part, audio, lời thoại, câu hỏi; xem và xóa bài nộp |
| [Writing](#writing) | `/admin/writing` | Quản lý đề Task 1, Task 2; xem, sửa kết quả chấm và xóa bài nộp |
| [Speaking](#speaking) | `/admin/speaking` | Quản lý đề Part 1, 2, 3; nghe bản ghi, sửa kết quả, chấm lại bài lỗi và xóa bài nộp |
| [Translation](#translation) | `/admin/translation` | Quản lý nhóm, bài và câu dịch; xem và sửa kết quả chấm |
| [Grammar](#grammar) | `/admin/grammar` | Quản lý nhóm, chủ đề và bài học bằng trình soạn thảo |
| [Topics](#topics) | `/admin/topics` | Quản lý chủ đề của Vocabulary, Idioms, Writing và Speaking |
| [Users](#users) | `/admin/users` | Thêm, sửa, khóa tài khoản; xem hoạt động học và gói đang dùng |
| [Đơn hàng](#đơn-hàng) | `/admin/payments` | Xác nhận hoặc từ chối đơn thanh toán |
| [Gói học](#gói-học) | `/admin/packages` | Thêm, sửa, ẩn, xóa gói học |
| [Thống kê](#dashboard--thống-kê) | `/admin/statistics` | Doanh thu theo 7 ngày, tháng, quý, năm; gói bán chạy; khách mua nhiều |

Các trang danh sách có tìm kiếm, bộ lọc và phân trang, phần lớn sắp xếp được theo cột. Trên đầu thanh bên trái có nút đổi giao diện sáng, tối và nút thu gọn.

<a id="quy-tac"></a>

> [!IMPORTANT]
> ## Quy tắc quản lý dữ liệu
> - **Ẩn trước khi xóa:** muốn tạm ngừng hiển thị một nội dung với học viên thì bấm Ẩn, bật lại lúc nào cũng được.
> - **Xóa đề hoặc câu hỏi:** nội dung không còn hiển thị với cả quản trị viên và học viên, bài nộp cũ vẫn được giữ.
> - **Xóa bài nộp:** mất cả câu trả lời và kết quả chấm, không hoàn tác được.
> - **Topic đang có nội dung** và **gói học đã có đơn hàng** không xóa được, chỉ ẩn được.
> - **Đề Speaking đã có bài làm** không sửa được, để giữ đúng lịch sử bài nộp.
> - **Xác nhận đơn hàng:** kiểm tra đã nhận tiền trước khi bấm, vì gói học được kích hoạt ngay.
> - **Khóa tài khoản:** người dùng mất quyền truy cập ngay, kể cả khi đang đăng nhập.
> - Trang quản trị không hiển thị mật khẩu và không cho đổi vai trò người dùng.

## Giao diện
[Đăng nhập](#đăng-nhập) · [Dashboard & Thống kê](#dashboard--thống-kê) · [Vocabulary](#vocabulary) · [Idioms](#idioms) · [Reading](#reading) · [Listening](#listening) · [Writing](#writing) · [Speaking](#speaking) · [Translation](#translation) · [Grammar](#grammar) · [Topics](#topics) · [Users](#users) · [Đơn hàng](#đơn-hàng) · [Gói học](#gói-học)

Bấm vào ảnh để xem kích thước đầy đủ.

### Đăng nhập
Trang đăng nhập riêng cho quản trị viên. Đường dẫn sai trong khu vực quản trị sẽ hiện trang báo không tìm thấy.

<h4 align="center">Đăng Nhập Quản Trị & Trang Không Tồn Tại</h4>
<p align="center">
  <img width="49%" alt="Đăng Nhập Quản Trị" src="../images/admin/login.webp" />
  <img width="49%" alt="Trang Không Tồn Tại" src="../images/admin/not-found.webp" />
</p>
<br>


### Dashboard & Thống kê
Dashboard cho xem nhanh doanh thu, đơn hàng và hoạt động học. Trang Thống kê có biểu đồ doanh thu, đổi được sang dạng bảng.

<h4 align="center">Dashboard</h4>
<img width="1600" height="1589" alt="Dashboard" src="../images/admin/dashboard.webp" />
<br>

<h4 align="center">Dashboard - Giao Diện Tối</h4>
<img width="1600" height="1589" alt="Dashboard - Giao Diện Tối" src="../images/admin/dashboard-dark.webp" />
<br>

<h4 align="center">Thống Kê Doanh Thu</h4>
<img width="1600" height="1335" alt="Thống Kê Doanh Thu" src="../images/admin/statistics.webp" />
<br>


### Vocabulary
Từ vựng được chia theo bộ. Khi thêm từ, nhập từ tiếng Anh rồi chọn một định nghĩa có sẵn trong từ điển để điền nhanh.

<h4 align="center">Danh Sách Bộ Từ</h4>
<img width="1600" height="1199" alt="Danh Sách Bộ Từ" src="../images/admin/vocabulary.webp" />
<br>

<h4 align="center">Chi Tiết Bộ Từ</h4>
<img width="1600" height="1489" alt="Chi Tiết Bộ Từ" src="../images/admin/vocabulary-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Bộ Từ</h4>
<p align="center">
  <img width="49%" alt="Thêm Bộ Từ" src="../images/admin/vocabulary-create.webp" />
  <img width="49%" alt="Sửa Bộ Từ" src="../images/admin/vocabulary-edit.webp" />
</p>
<br>

<h4 align="center">Thêm & Sửa Từ Vựng</h4>
<p align="center">
  <img width="49%" alt="Thêm Từ Vựng" src="../images/admin/vocabulary-word-create.webp" />
  <img width="49%" alt="Sửa Từ Vựng" src="../images/admin/vocabulary-word-edit.webp" />
</p>
<br>


### Idioms
Mỗi thành ngữ có nghĩa tiếng Việt, giải thích tiếng Anh, ví dụ và bản dịch ví dụ.

<h4 align="center">Danh Sách Chủ Đề Thành Ngữ</h4>
<img width="1600" height="1215" alt="Danh Sách Chủ Đề Thành Ngữ" src="../images/admin/idioms.webp" />
<br>

<h4 align="center">Chi Tiết Chủ Đề Thành Ngữ</h4>
<img width="1600" height="1750" alt="Chi Tiết Chủ Đề Thành Ngữ" src="../images/admin/idioms-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Chủ Đề</h4>
<p align="center">
  <img width="49%" alt="Thêm Chủ Đề" src="../images/admin/idioms-create.webp" />
  <img width="49%" alt="Sửa Chủ Đề" src="../images/admin/idioms-edit.webp" />
</p>
<br>

<h4 align="center">Thêm & Sửa Thành Ngữ</h4>
<p align="center">
  <img width="49%" alt="Thêm Thành Ngữ" src="../images/admin/idiom-create.webp" />
  <img width="49%" alt="Sửa Thành Ngữ" src="../images/admin/idiom-edit.webp" />
</p>
<br>


### Reading
Nội dung đi theo ba cấp: đề, Passage, câu hỏi. Thẻ **Bài nộp Reading** ở đầu trang mở danh sách bài làm của học viên.

<h4 align="center">Danh Sách Đề Reading</h4>
<img width="1600" height="1606" alt="Danh Sách Đề Reading" src="../images/admin/reading.webp" />
<br>

<h4 align="center">Tạo Đề & Danh Sách Passage</h4>
<p align="center">
  <img width="49%" alt="Tạo Đề" src="../images/admin/reading-create.webp" />
  <img width="49%" alt="Danh Sách Passage" src="../images/admin/reading-detail.webp" />
</p>
<br>

<h4 align="center">Thêm & Sửa Passage</h4>
<p align="center">
  <img width="49%" alt="Thêm Passage" src="../images/admin/reading-exercise-create.webp" />
  <img width="49%" alt="Sửa Passage" src="../images/admin/reading-exercise-edit.webp" />
</p>
<br>

<h4 align="center">Danh Sách Câu Hỏi Của Passage</h4>
<img width="1600" height="1300" alt="Danh Sách Câu Hỏi Của Passage" src="../images/admin/reading-exercise-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Câu Hỏi</h4>
<p align="center">
  <img width="49%" alt="Thêm Câu Hỏi" src="../images/admin/reading-question-create.webp" />
  <img width="49%" alt="Sửa Câu Hỏi" src="../images/admin/reading-question-edit.webp" />
</p>
<br>

<h4 align="center">Bài Nộp Reading</h4>
<img width="1600" height="1366" alt="Bài Nộp Reading" src="../images/admin/reading-submissions.webp" />
<br>

<h4 align="center">Chi Tiết Bài Nộp Reading</h4>
<img width="1600" height="1300" alt="Chi Tiết Bài Nộp Reading" src="../images/admin/reading-submission-detail.webp" />
<br>


### Listening
Cách quản lý giống Reading, thêm phần tải file audio và nhập lời thoại cho từng Part.

<h4 align="center">Danh Sách Đề Listening</h4>
<img width="1600" height="1387" alt="Danh Sách Đề Listening" src="../images/admin/listening.webp" />
<br>

<h4 align="center">Tạo Đề & Danh Sách Part</h4>
<p align="center">
  <img width="49%" alt="Tạo Đề" src="../images/admin/listening-create.webp" />
  <img width="49%" alt="Danh Sách Part" src="../images/admin/listening-detail.webp" />
</p>
<br>

<h4 align="center">Thêm & Sửa Part</h4>
<p align="center">
  <img width="49%" alt="Thêm Part" src="../images/admin/listening-exercise-create.webp" />
  <img width="49%" alt="Sửa Part" src="../images/admin/listening-exercise-edit.webp" />
</p>
<br>

<h4 align="center">Danh Sách Câu Hỏi Của Part</h4>
<img width="1600" height="1300" alt="Danh Sách Câu Hỏi Của Part" src="../images/admin/listening-exercise-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Câu Hỏi</h4>
<p align="center">
  <img width="49%" alt="Thêm Câu Hỏi" src="../images/admin/listening-question-create.webp" />
  <img width="49%" alt="Sửa Câu Hỏi" src="../images/admin/listening-question-edit.webp" />
</p>
<br>

<h4 align="center">Bài Nộp Listening</h4>
<img width="1600" height="1459" alt="Bài Nộp Listening" src="../images/admin/listening-submissions.webp" />
<br>

<h4 align="center">Chi Tiết Bài Nộp Listening</h4>
<img width="1600" height="1300" alt="Chi Tiết Bài Nộp Listening" src="../images/admin/listening-submission-detail.webp" />
<br>


### Writing
Mỗi đề có thể kèm ảnh, hướng dẫn và bài tham khảo. Khi sửa kết quả chấm, band tổng được tính lại từ điểm bốn tiêu chí.

<h4 align="center">Danh Sách Đề Writing</h4>
<img width="1600" height="1661" alt="Danh Sách Đề Writing" src="../images/admin/writing.webp" />
<br>

<h4 align="center">Chi Tiết Đề Writing</h4>
<img width="1600" height="1500" alt="Chi Tiết Đề Writing" src="../images/admin/writing-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Đề Writing</h4>
<p align="center">
  <img width="49%" alt="Thêm Đề Writing" src="../images/admin/writing-create.webp" />
  <img width="49%" alt="Sửa Đề Writing" src="../images/admin/writing-edit.webp" />
</p>
<br>

<h4 align="center">Bài Nộp Writing</h4>
<img width="1600" height="1353" alt="Bài Nộp Writing" src="../images/admin/writing-submissions.webp" />
<br>

<h4 align="center">Chi Tiết Bài Nộp & Sửa Kết Quả Chấm</h4>
<p align="center">
  <img width="49%" alt="Chi Tiết Bài Nộp" src="../images/admin/writing-submission-detail.webp" />
  <img width="49%" alt="Sửa Kết Quả Chấm" src="../images/admin/writing-submission-edit.webp" />
</p>
<br>


### Speaking
Quản trị viên soạn câu hỏi theo từng Part, đặt thời gian trả lời, nghe bản ghi âm và xem nhận xét từng câu của học viên.

<h4 align="center">Danh Sách Đề Speaking</h4>
<img width="1600" height="1352" alt="Danh Sách Đề Speaking" src="../images/admin/speaking.webp" />
<br>

<h4 align="center">Chi Tiết Đề Speaking</h4>
<img width="1600" height="1302" alt="Chi Tiết Đề Speaking" src="../images/admin/speaking-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Đề Speaking</h4>
<p align="center">
  <img width="49%" alt="Thêm Đề Speaking" src="../images/admin/speaking-create.webp" />
  <img width="49%" alt="Sửa Đề Speaking" src="../images/admin/speaking-edit.webp" />
</p>
<br>

<h4 align="center">Bài Nộp Speaking</h4>
<img width="1600" height="1167" alt="Bài Nộp Speaking" src="../images/admin/speaking-submissions.webp" />
<br>

<h4 align="center">Chi Tiết Bài Nộp Speaking</h4>
<img width="1600" height="1600" alt="Chi Tiết Bài Nộp Speaking" src="../images/admin/speaking-submission-detail.webp" />
<br>


### Translation
Bài dịch nằm trong các nhóm theo cấp độ. Mỗi câu có câu tiếng Việt và bản dịch tham khảo.

<h4 align="center">Danh Sách Nhóm Bài Dịch</h4>
<img width="1600" height="900" alt="Danh Sách Nhóm Bài Dịch" src="../images/admin/translation.webp" />
<br>

<h4 align="center">Chi Tiết Nhóm Bài Dịch</h4>
<img width="1600" height="1405" alt="Chi Tiết Nhóm Bài Dịch" src="../images/admin/translation-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Nhóm Bài Dịch</h4>
<p align="center">
  <img width="49%" alt="Thêm Nhóm Bài Dịch" src="../images/admin/translation-create.webp" />
  <img width="49%" alt="Sửa Nhóm Bài Dịch" src="../images/admin/translation-edit.webp" />
</p>
<br>

<h4 align="center">Chi Tiết Bài Dịch</h4>
<img width="1600" height="1400" alt="Chi Tiết Bài Dịch" src="../images/admin/translation-exercise-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Bài Dịch</h4>
<p align="center">
  <img width="49%" alt="Thêm Bài Dịch" src="../images/admin/translation-exercise-create.webp" />
  <img width="49%" alt="Sửa Bài Dịch" src="../images/admin/translation-exercise-edit.webp" />
</p>
<br>

<h4 align="center">Bài Nộp Translation</h4>
<img width="1600" height="1598" alt="Bài Nộp Translation" src="../images/admin/translation-submissions.webp" />
<br>

<h4 align="center">Chi Tiết Bài Nộp Translation</h4>
<img width="1600" height="1154" alt="Chi Tiết Bài Nộp Translation" src="../images/admin/translation-submission-detail.webp" />
<br>


### Grammar
Nội dung đi theo ba cấp: nhóm, chủ đề, bài học. Bài học được soạn bằng trình soạn thảo có định dạng chữ, tiêu đề và danh sách.

<h4 align="center">Danh Sách Nhóm Ngữ Pháp</h4>
<img width="1600" height="900" alt="Danh Sách Nhóm Ngữ Pháp" src="../images/admin/grammar.webp" />
<br>

<h4 align="center">Thêm & Sửa Nhóm</h4>
<p align="center">
  <img width="49%" alt="Thêm Nhóm" src="../images/admin/grammar-create.webp" />
  <img width="49%" alt="Sửa Nhóm" src="../images/admin/grammar-edit.webp" />
</p>
<br>

<h4 align="center">Danh Sách Chủ Đề & Danh Sách Bài Học</h4>
<p align="center">
  <img width="49%" alt="Danh Sách Chủ Đề" src="../images/admin/grammar-detail.webp" />
  <img width="49%" alt="Danh Sách Bài Học" src="../images/admin/grammar-topic-detail.webp" />
</p>
<br>

<h4 align="center">Thêm & Sửa Bài Học</h4>
<p align="center">
  <img width="49%" alt="Thêm Bài Học" src="../images/admin/grammar-lesson-create.webp" />
  <img width="49%" alt="Sửa Bài Học" src="../images/admin/grammar-lesson-edit.webp" />
</p>
<br>


### Topics
Topic dùng để phân loại nội dung. Trang chi tiết cho biết topic đang được bao nhiêu nội dung sử dụng.

<h4 align="center">Danh Sách Topic</h4>
<img width="1600" height="1299" alt="Danh Sách Topic" src="../images/admin/topics.webp" />
<br>

<h4 align="center">Chi Tiết Topic</h4>
<img width="1600" height="900" alt="Chi Tiết Topic" src="../images/admin/topics-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Topic</h4>
<p align="center">
  <img width="49%" alt="Thêm Topic" src="../images/admin/topics-create.webp" />
  <img width="49%" alt="Sửa Topic" src="../images/admin/topics-edit.webp" />
</p>
<br>


### Users
Trang chi tiết tổng hợp số lượt làm bài từng kỹ năng, chuỗi ngày học và các gói còn hạn.

<h4 align="center">Danh Sách Người Dùng</h4>
<img width="1600" height="1475" alt="Danh Sách Người Dùng" src="../images/admin/users.webp" />
<br>

<h4 align="center">Chi Tiết Người Dùng</h4>
<img width="1600" height="1378" alt="Chi Tiết Người Dùng" src="../images/admin/user-detail.webp" />
<br>

<h4 align="center">Thêm & Sửa Người Dùng</h4>
<p align="center">
  <img width="49%" alt="Thêm Người Dùng" src="../images/admin/user-create.webp" />
  <img width="49%" alt="Sửa Người Dùng" src="../images/admin/user-edit.webp" />
</p>
<br>


### Đơn hàng
Đơn chờ xác nhận có thêm nút xác nhận và từ chối. Đơn đã xử lý có thể xóa khỏi danh sách, người mua vẫn giữ lịch sử và gói đã thanh toán.

<h4 align="center">Danh Sách Đơn Hàng</h4>
<img width="1600" height="1264" alt="Danh Sách Đơn Hàng" src="../images/admin/payments.webp" />
<br>

<h4 align="center">Chi Tiết Đơn Hàng</h4>
<img width="1600" height="900" alt="Chi Tiết Đơn Hàng" src="../images/admin/payment-detail.webp" />
<br>


### Gói học
Mỗi gói có giá, thời hạn, nhãn hiển thị, danh sách kỹ năng được mở và quyền lợi. Gói đang ẩn không còn hiện ở trang mua gói của học viên.

<h4 align="center">Danh Sách Gói Học</h4>
<img width="1600" height="1009" alt="Danh Sách Gói Học" src="../images/admin/packages.webp" />
<br>

<h4 align="center">Thêm Gói Học</h4>
<img width="1600" height="1000" alt="Thêm Gói Học" src="../images/admin/package-create.webp" />
<br>


---
