# TikTok Shop - Đổi Giá Khuyến Mãi Hàng Loạt

Chrome Extension Manifest V3 hỗ trợ quét, highlight, thay và hoàn tác giá khuyến mãi SKU hàng loạt trên trang chỉnh sửa chương trình giảm giá của TikTok Shop Seller Center Việt Nam.

Extension chỉ chạy trên:

```text
https://seller-vn.tiktok.com/promotion/marketing-tools/discount/edit/*
```

## File chính

- `manifest.json`: cấu hình Manifest V3 và giới hạn domain TikTok Shop.
- `content.js`: inject nút nổi, popup kéo thả, quét input giá, thay giá, hoàn tác.
- `style.css`: giao diện popup và highlight ô giá.

## Cài vào Chrome

1. Mở Chrome và vào `chrome://extensions`.
2. Bật `Developer mode` ở góc phải phía trên.
3. Bấm `Load unpacked`.
4. Chọn thư mục source extension này.
5. Mở lại trang chỉnh sửa khuyến mãi TikTok Shop nếu trang đã mở sẵn.

## Cách sử dụng

1. Vào trang TikTok Shop Seller Center dạng:

   ```text
   https://seller-vn.tiktok.com/promotion/marketing-tools/discount/edit/...
   ```

2. Bấm nút nổi `Đổi giá KM`.
3. Nhập `Giá hiện tại cần tìm`, ví dụ `720000`, `720.000`, `720,000` hoặc `720.000đ`.
4. Nhập `Giá mới muốn thay`, ví dụ `699000` hoặc `699.000`.
5. Bấm `Quét giá` để highlight các ô khớp giá.
6. Kiểm tra số lượng và các ô được highlight.
7. Bấm `Thay hàng loạt`, đọc cảnh báo và xác nhận.
8. Kiểm tra lại trên giao diện TikTok Shop, sau đó tự bấm `Đồng ý và đăng` nếu mọi thứ đúng.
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

## Nếu TikTok Shop thay đổi giao diện

Logic tìm input nằm trong `content.js`, chủ yếu ở hai hàm:

```js
function findPriceInputs() {
  return Array.from(document.querySelectorAll('input'))
    .filter(isLikelyPriceInput);
}

function isLikelyPriceInput(input) {
  // ...
}
```

Nếu sau này TikTok Shop đổi DOM và extension quét nhầm hoặc không thấy input, sửa selector trong `findPriceInputs()`.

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

- Extension không tự đăng chương trình khuyến mãi.
- Extension không tự bấm nút xác nhận cuối cùng.
- Extension chỉ thay giá trên các input đang render trong DOM.
- Với bảng ảo hóa, các SKU chưa được render do chưa cuộn tới có thể chưa được quét. Hãy cuộn bảng để TikTok Shop render thêm SKU rồi quét lại nếu cần.
