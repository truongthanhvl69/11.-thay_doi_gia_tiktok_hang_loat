# Omni Price Master

Omni Price Master là Chrome Extension Manifest V3 hỗ trợ quét, highlight, thay và hoàn tác giá trong các ô nhập liệu trên nhiều website.

Extension chạy trên các website dùng giao thức:

```text
http://*/*
https://*/*
```

Theo giới hạn của Chrome, extension không inject vào các trang nội bộ như `chrome://`, Chrome Web Store hoặc trang quản lý extension.

## File chính

- `manifest.json`: cấu hình Manifest V3 và phạm vi website được inject content script.
- `content.js`: inject nút nổi, popup kéo thả, quét input giá, thay giá, hoàn tác.
- `style.css`: giao diện popup và highlight ô giá.

## Cài vào Chrome

1. Mở Chrome và vào `chrome://extensions`.
2. Bật `Developer mode` ở góc phải phía trên.
3. Bấm `Load unpacked`.
4. Chọn thư mục source extension này.
5. Nếu extension đang được load sẵn, bấm `Reload` extension sau khi cập nhật code.
6. Mở lại website cần đổi giá nếu trang đã mở sẵn.

## Cách sử dụng

1. Vào website có các ô nhập giá cần thay.
2. Bấm nút nổi `Omni Price`.
3. Nhập `Giá hiện tại cần tìm`, ví dụ `720000`, `720.000`, `720,000` hoặc `720.000đ`.
4. Nhập `Giá mới muốn thay`, ví dụ `699000` hoặc `699.000`.
5. Bấm `Quét giá` để highlight các ô khớp giá.
6. Kiểm tra số lượng và các ô được highlight.
7. Bấm `Thay hàng loạt`, đọc cảnh báo và xác nhận.
8. Kiểm tra lại trên giao diện website, sau đó tự lưu hoặc xác nhận nếu mọi thứ đúng.
9. Nếu cần khôi phục, bấm `Hoàn tác` trước khi trang bị reload hoặc bảng bị render lại.

## Cách extension nhận diện giá

Extension chuẩn hóa giá bằng cách bỏ dấu chấm, dấu phẩy, khoảng trắng, ký tự `đ`, `₫`, `VND`, rồi so sánh phần số.

Ví dụ các giá sau đều được hiểu là `720000`:

```text
720000
720.000
720,000
720.000đ
```

Khi ghi giá mới, extension định dạng theo kiểu Việt Nam, ví dụ `699.000`.

## Nếu website thay đổi giao diện

Logic tìm input nằm trong `content.js`, chủ yếu ở hai hàm:

```js
function findPriceInputs() {
  return Array.from(document.querySelectorAll('input'))
    .filter((input) => !isExtensionInput(input))
    .filter(isLikelyPriceInput);
}

function isLikelyPriceInput(input) {
  // ...
}
```

Nếu một website đổi DOM và extension quét nhầm hoặc không thấy input, sửa selector trong `findPriceInputs()`.

Ví dụ nếu input giá ưu đãi có thuộc tính riêng:

```js
function findPriceInputs() {
  return Array.from(document.querySelectorAll('input[data-testid*="discount"], input[name*="price"]'))
    .filter(isLikelyPriceInput);
}
```

Nếu biết cột giá nằm trong một bảng cụ thể, có thể giới hạn vùng quét:

```js
function findPriceInputs() {
  const table = document.querySelector('[data-testid="sku-table"]') || document;
  return Array.from(table.querySelectorAll('input'))
    .filter(isLikelyPriceInput);
}
```

## Lưu ý an toàn

- Extension không tự lưu, đăng hoặc bấm nút xác nhận cuối cùng.
- Extension chỉ thay giá trên các input đang render trong DOM.
- Với bảng ảo hóa, các dòng chưa được render do chưa cuộn tới có thể chưa được quét. Hãy cuộn bảng để website render thêm dòng rồi quét lại nếu cần.
