using System.Globalization;
using System.Text.Encodings.Web;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.API.Services;

/// <summary>Giao diện các trang mở trên điện thoại sau khi quét QR giả lập.</summary>
public static class PaymentSimulatorPages
{
    private static readonly NumberFormatInfo VietnameseNumbers = new() { NumberGroupSeparator = "." };

    public static string Confirm(PaymentOrderDto order) => Layout("Xác nhận thanh toán",
        $$"""
        <section class="top">
          <p>Số tiền thanh toán</p>
          <strong class="amount">{{Amount(order)}}</strong>
        </section>
        <section class="card">
          {{Receipt(order)}}
          <form method="post" onsubmit="const b=this.querySelector('button');b.disabled=true;b.textContent='Đang xử lý...'">
            <button>Xác nhận thanh toán</button>
          </form>
        </section>
        """);

    public static string Paid(PaymentOrderDto order) => Layout("Thanh toán thành công",
        $$"""
        <section class="top">
          <svg class="mark ok" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><path d="M30 52l14 14 27-31"/></svg>
          <h1>Thanh toán thành công</h1>
          <strong class="amount">{{Amount(order)}}</strong>
        </section>
        <section class="card">
          {{Receipt(order)}}
          <p class="hint">Gói đã được kích hoạt. Bạn có thể đóng trang này và quay lại máy tính.</p>
        </section>
        """);

    public static string Expired() => Layout("Đơn đã hết hạn",
        """
        <section class="top">
          <svg class="mark bad" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><path d="M50 26v27l17 11"/></svg>
          <h1>Đơn đã hết hạn</h1>
        </section>
        <section class="card">
          <p class="hint">Mã QR này không còn dùng được. Hãy quay lại máy tính và chọn gói để tạo đơn mới.</p>
        </section>
        """);

    private static string Amount(PaymentOrderDto order) =>
        order.Amount.ToString("N0", VietnameseNumbers) + "<small>đ</small>";

    private static string Receipt(PaymentOrderDto order) =>
        $"""
        <dl>
          <div><dt>Gói học</dt><dd>{HtmlEncoder.Default.Encode(order.PlanName)}</dd></div>
          <div><dt>Ngân hàng</dt><dd>MB Bank</dd></div>
          <div><dt>Người nhận</dt><dd>NGUYEN TIEN TRUNG</dd></div>
          <div><dt>Số tài khoản</dt><dd>0352447642</dd></div>
          <div><dt>Nội dung</dt><dd class="code">{HtmlEncoder.Default.Encode(order.TransferContent)}</dd></div>
        </dl>
        """;

    // Nhãn giả lập nằm ở khung chung để trang nào cũng có, tránh nhầm với trang ngân hàng thật.
    private static string Layout(string title, string body) =>
        $$$"""
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width,initial-scale=1">
          <meta name="theme-color" content="#2a35c9">
          <title>{{{title}}} (giả lập) · IELTSUNNY</title>
          <style>
            *{box-sizing:border-box;margin:0}
            body{min-height:100dvh;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#171717;background:linear-gradient(170deg,#3d4bec,#141a7a 70%) fixed}
            main{max-width:440px;margin:0 auto;padding:18px 16px 32px}
            header{display:flex;align-items:center;justify-content:space-between;color:#fff;font-size:18px;font-weight:800}
            header span{padding:6px 12px;border-radius:99px;background:#ffe08a;color:#111;font-size:13px}
            .notice{margin-top:14px;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.16);color:#fff;font-size:14px;font-weight:600;text-align:center}
            .top{padding:28px 0 24px;text-align:center;color:#fff}
            .top p{font-size:15px;font-weight:600;opacity:.9}
            h1{margin:14px 0 4px;font-size:24px;line-height:1.25}
            .amount{display:block;font-size:46px;font-weight:800;letter-spacing:-.03em;line-height:1.15}
            .amount small{margin-left:3px;font-size:.55em}
            .card{padding:8px 18px 18px;border:3px solid #111;border-radius:24px;background:#fffdf8}
            dl div{display:flex;justify-content:space-between;gap:18px;padding:13px 0;border-bottom:1px solid #e9e5dd;font-size:15px}
            dt{flex-shrink:0;color:#6b665e;font-weight:600}
            dd{text-align:right;font-weight:800;overflow-wrap:anywhere}
            .code{padding:2px 8px;border-radius:8px;background:#fff3c9;font-family:ui-monospace,Menlo,Consolas,monospace}
            button{width:100%;min-height:56px;margin-top:18px;border:3px solid #111;border-radius:16px;background:#ffe08a;color:#111;font-family:inherit;font-size:18px;font-weight:800;box-shadow:0 5px 0 #111;cursor:pointer}
            button:active{transform:translateY(5px);box-shadow:none}
            button:disabled{opacity:.7}
            .hint{padding-top:16px;color:#4d4942;font-size:15px;font-weight:600;line-height:1.5;text-align:center}
            .mark{width:96px;fill:none;stroke:#fff;stroke-width:8;stroke-linecap:round;stroke-linejoin:round;animation:pop .45s cubic-bezier(.2,1.5,.4,1)}
            .mark circle{stroke:rgba(255,255,255,.4)}
            .ok circle{fill:#20b15a}.bad circle{fill:#e4002b}
            @keyframes pop{from{transform:scale(.5);opacity:0}}
            @media(prefers-reduced-motion:reduce){.mark{animation:none}}
          </style>
        </head>
        <body>
          <main>
            <header>IELTSUNNY<span>Giả lập</span></header>
            <p class="notice">Trang thử nghiệm, không trừ tiền thật.</p>
            {{{body}}}
          </main>
        </body>
        </html>
        """;
}
