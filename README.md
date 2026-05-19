# BinOTP - Thuê SIM OTP | Nhận Mã Xác Minh SMS

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-BinOTP-blue?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/binotp)
[![Website](https://img.shields.io/badge/Website-binotp.com-00d4ff?logo=google-chrome&logoColor=white)](https://binotp.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **Chrome Extension cho phép thuê số điện thoại ảo nhận mã OTP trực tiếp từ trình duyệt.**
> Hỗ trợ 189+ quốc gia, 400+ dịch vụ. Giá rẻ, nhanh chóng, hoàn tiền tự động.

🔗 **Website chính thức:** [https://binotp.com](https://binotp.com)

---

## 📱 Giới thiệu

**[BinOTP](https://binotp.com)** là dịch vụ cho thuê SIM OTP hàng đầu, cho phép bạn thuê số điện thoại ảo để nhận mã xác minh SMS (OTP) từ hàng trăm quốc gia trên thế giới. Extension Chrome này giúp bạn thao tác thuê số và nhận OTP ngay trên trình duyệt — không cần SIM vật lý, không cần điện thoại phụ.

### Tại sao chọn [BinOTP](https://binotp.com)?

- ✅ **189+ quốc gia** — Mỹ, Anh, Nga, Ấn Độ, Indonesia, Philippines, Việt Nam...
- ✅ **400+ dịch vụ** — WhatsApp, Telegram, Facebook, Google, TikTok, Shopee, ChatGPT...
- ✅ **Giá rẻ nhất** — Chỉ từ $0.05/lần thuê. Rẻ hơn mua SIM rác
- ✅ **Nhận OTP tức thì** — Mã SMS về trong vài giây
- ✅ **Hoàn tiền tự động** — Không nhận được OTP = hoàn 100%
- ✅ **API mở** — Tích hợp vào phần mềm, bot, hệ thống tự động

---

## 🚀 Tính năng Extension

| Tính năng | Mô tả |
|---|---|
| 🔑 **Lưu API Key** | Nhập 1 lần, tự động lưu trữ an toàn trên trình duyệt |
| 🌍 **Chọn quốc gia** | 189+ quốc gia với cờ quốc gia và tìm kiếm nhanh |
| 📋 **Chọn dịch vụ** | 400+ dịch vụ, hiển thị giá trước khi thuê |
| 📲 **Thuê số 1 click** | Nhấn nút → nhận số điện thoại ảo ngay lập tức |
| ⏱️ **Auto-poll SMS** | Tự động kiểm tra mã OTP mỗi 5 giây |
| 📋 **Copy OTP** | 1 click copy mã OTP vào clipboard |
| 📊 **Quản lý đơn** | Xem đơn đang thuê, lịch sử, trạng thái |
| ❌ **Huỷ & hoàn tiền** | Huỷ đơn tức thì, nhận hoàn tiền ngay |

---

## 📸 Screenshots

<p align="center">
  <img src="screenshots/rent-number.png" alt="BinOTP - Thuê số OTP" width="350">
  <img src="screenshots/receive-otp.png" alt="BinOTP - Nhận mã OTP" width="350">
</p>

---

## 📖 Hướng dẫn sử dụng

### Cài đặt từ Chrome Web Store
1. Truy cập [BinOTP trên Chrome Web Store](https://chromewebstore.google.com/detail/binotp)
2. Nhấn **"Thêm vào Chrome"**

### Cài đặt thủ công (Developer Mode)
1. Clone repository: `git clone https://github.com/YOUR_USERNAME/binotp-chrome-extension.git`
2. Mở Chrome → `chrome://extensions`
3. Bật **Developer mode**
4. Nhấn **Load unpacked** → chọn folder vừa clone

### Sử dụng
1. Đăng ký tài khoản miễn phí tại [binotp.com/register](https://binotp.com/register)
2. [Nạp tiền](https://binotp.com/deposit) vào tài khoản
3. Vào trang Profile → Copy **API Key**
4. Mở extension → Cài đặt → Dán API Key → **Lưu**
5. Chọn quốc gia → Chọn dịch vụ → Nhấn **"Thuê Số Ngay"**
6. Copy số điện thoại → Dán vào trang cần xác minh → Chờ nhận OTP

---

## 🔧 API cho lập trình viên

[BinOTP](https://binotp.com) cung cấp REST API đầy đủ để tích hợp vào phần mềm:

```bash
# Lấy thông tin tài khoản
curl "https://binotp.com/api/v1/me?apikey=YOUR_API_KEY"

# Danh sách quốc gia
curl "https://binotp.com/api/v1/countries?apikey=YOUR_API_KEY"

# Thuê số điện thoại
curl -X POST "https://binotp.com/api/v1/rent-number" \
  -H "Content-Type: application/json" \
  -d '{"apikey":"YOUR_API_KEY","service":"opt4","country":"US"}'

# Lấy mã OTP
curl "https://binotp.com/api/v1/get-sms?apikey=YOUR_API_KEY&orderId=ORDER_ID"
```

📚 Xem thêm tài liệu API tại [binotp.com](https://binotp.com)

---

## 🔒 Bảo mật & Quyền riêng tư

- API Key được lưu **cục bộ** trên trình duyệt (chrome.storage.local)
- Extension **không** thu thập thông tin cá nhân
- Extension **không** theo dõi lịch sử duyệt web
- Kết nối API sử dụng **HTTPS**
- [Chính sách quyền riêng tư](https://binotp.com/privacy)

---

## 💡 Đối tượng sử dụng

- **Dân MMO & kiếm tiền online** — Tạo nhiều tài khoản không cần SIM rác
- **Bảo vệ quyền riêng tư** — Không dùng số cá nhân để đăng ký dịch vụ
- **Lập trình viên** — Test luồng đăng ký, OTP, 2FA
- **Người dùng quốc tế** — Cần số nước ngoài cho dịch vụ giới hạn vùng

---

## 🔗 Liên kết

- 🌐 **Website:** [binotp.com](https://binotp.com)
- 📝 **Đăng ký:** [binotp.com/register](https://binotp.com/register)
- 💰 **Nạp tiền:** [binotp.com/deposit](https://binotp.com/deposit)
- 📖 **Blog:** [binotp.com/blog](https://binotp.com/blog)
- 🔒 **Chính sách:** [binotp.com/privacy](https://binotp.com/privacy)

---

## 📄 License

MIT License - Xem file [LICENSE](LICENSE) để biết thêm chi tiết.

---

<p align="center">
  <b>Được phát triển bởi <a href="https://binotp.com">BinOTP</a></b><br>
  Dịch vụ cho thuê SIM OTP | Thuê số điện thoại ảo nhận mã xác minh SMS<br>
  <a href="https://binotp.com">binotp.com</a>
</p>
