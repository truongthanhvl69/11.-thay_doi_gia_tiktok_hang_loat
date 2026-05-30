(() => {
  'use strict';

  const EXTENSION_ID = 'ttkm-root';
  const HIGHLIGHT_CLASS = 'ttkm-highlight';
  const CHANGED_CLASS = 'ttkm-changed';

  const state = {
    matchedInputs: [],
    history: [],
    panelPosition: null
  };

  function isExtensionInput(input) {
    return Boolean(
      input.closest(`#${EXTENSION_ID}`) ||
      input.id?.startsWith('ttkm-') ||
      input.id === 'ttkm-current-price' ||
      input.id === 'ttkm-new-price'
    );
  }

  function normalizePrice(value) {
    return String(value || '')
      .replace(/[.,\sđ₫vndVND]/g, '')
      .replace(/[^\d]/g, '');
  }

  function formatVnPrice(value) {
    const normalized = normalizePrice(value);
    if (!normalized) return '';
    return new Intl.NumberFormat('vi-VN').format(Number(normalized));
  }

  function getInputText(input) {
    return input.value || input.getAttribute('value') || '';
  }

  function isVisible(element) {
    if (!element || element.disabled || element.readOnly) return false;
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
  }

  function isLikelyPriceInput(input) {
    // Không quét các ô nhập thuộc popup của chính extension.
    if (isExtensionInput(input)) return false;

    if (!isVisible(input)) return false;

    const rawValue = getInputText(input);
    const normalized = normalizePrice(rawValue);
    if (!normalized) return false;

    const type = (input.getAttribute('type') || '').toLowerCase();
    if (type && !['text', 'tel', 'number', 'search'].includes(type)) return false;

    const textContext = [
      input.placeholder,
      input.getAttribute('aria-label'),
      input.getAttribute('name'),
      input.getAttribute('id'),
      input.getAttribute('data-testid'),
      input.closest('td')?.innerText,
      input.closest('[role="cell"]')?.innerText,
      input.closest('tr')?.innerText
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const hasPriceHint = /giá|gia|price|ưu đãi|uu dai|khuyến mãi|khuyen mai|discount|promotion|sale|₫|đ/.test(textContext);
    const hasMoneyLikeValue = /^[\d.,\sđ₫]+$/.test(String(rawValue).trim()) && normalized.length >= 3;

    return hasPriceHint || hasMoneyLikeValue;
  }

  function findPriceInputs() {
    return Array.from(document.querySelectorAll('input'))
      .filter((input) => !isExtensionInput(input))
      .filter(isLikelyPriceInput);
  }

  function clearHighlights() {
    state.matchedInputs.forEach((input) => {
      input.classList.remove(HIGHLIGHT_CLASS, CHANGED_CLASS);
    });
  }

  function setNativeValue(input, value) {
    const prototype = Object.getPrototypeOf(input);
    const prototypeSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    const ownSetter = Object.getOwnPropertyDescriptor(input, 'value')?.set;

    if (prototypeSetter && ownSetter !== prototypeSetter) {
      prototypeSetter.call(input, value);
    } else if (prototypeSetter) {
      prototypeSetter.call(input, value);
    } else {
      input.value = value;
    }
  }

  function dispatchInputEvents(input) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  function updatePriceInput(input, value) {
    // Chot chan cuoi cung: khong bao gio ghi gia vao input cua popup extension.
    if (isExtensionInput(input)) return false;

    input.focus();
    setNativeValue(input, value);
    dispatchInputEvents(input);
    return true;
  }

  function setStatus(message) {
    const status = document.querySelector('#ttkm-status');
    if (status) status.textContent = message;
  }

  function scanPrices() {
    clearHighlights();
    state.history = [];

    const currentPrice = document.querySelector('#ttkm-current-price')?.value;
    const normalizedCurrentPrice = normalizePrice(currentPrice);

    if (!normalizedCurrentPrice) {
      state.matchedInputs = [];
      setStatus('Vui lòng nhập giá hiện tại cần tìm.');
      return;
    }

    const inputs = findPriceInputs();
    state.matchedInputs = inputs.filter((input) => {
      return !isExtensionInput(input) && normalizePrice(getInputText(input)) === normalizedCurrentPrice;
    });

    state.matchedInputs.forEach((input) => input.classList.add(HIGHLIGHT_CLASS));

    const displayPrice = formatVnPrice(normalizedCurrentPrice);
    setStatus(`Đã tìm thấy ${state.matchedInputs.length} ô giá ${displayPrice}đ trong các input đang có trên trang.`);
  }

  function applyBulkChange() {
    if (!state.matchedInputs.length) {
      scanPrices();
    }

    const newPrice = document.querySelector('#ttkm-new-price')?.value;
    const normalizedNewPrice = normalizePrice(newPrice);

    if (!normalizedNewPrice) {
      setStatus('Vui lòng nhập giá mới muốn thay.');
      return;
    }

    const validInputs = state.matchedInputs.filter((input) => {
      return document.contains(input) && !isExtensionInput(input) && isVisible(input);
    });
    if (!validInputs.length) {
      setStatus('Không có ô giá hợp lệ để thay. Hãy bấm Quét giá lại.');
      return;
    }

    const formattedNewPrice = formatVnPrice(normalizedNewPrice);
    const confirmed = window.confirm(
      `Extension chỉ thay giá trên giao diện hiện tại. Vui lòng kiểm tra kỹ trước khi lưu hoặc xác nhận trên website.\n\nBạn muốn thay ${validInputs.length} ô giá sang ${formattedNewPrice}đ?`
    );

    if (!confirmed) return;

    state.history = validInputs.map((input) => ({
      input,
      oldValue: getInputText(input)
    }));

    let changedCount = 0;

    validInputs.forEach((input) => {
      const changed = updatePriceInput(input, formattedNewPrice);
      if (!changed) return;

      changedCount += 1;
      input.classList.remove(HIGHLIGHT_CLASS);
      input.classList.add(CHANGED_CLASS);
    });

    setStatus(`Đã thay ${changedCount} ô sang ${formattedNewPrice}đ. Vui lòng kiểm tra kỹ rồi tự lưu hoặc xác nhận trên website nếu đúng.`);
  }

  function undoBulkChange() {
    const validHistory = state.history.filter((item) => {
      return document.contains(item.input) && !isExtensionInput(item.input);
    });

    if (!validHistory.length) {
      setStatus('Chưa có dữ liệu để hoàn tác, hoặc các ô đã bị website render lại.');
      return;
    }

    validHistory.forEach(({ input, oldValue }) => {
      const changed = updatePriceInput(input, oldValue);
      if (!changed) return;

      input.classList.remove(CHANGED_CLASS);
      input.classList.add(HIGHLIGHT_CLASS);
    });

    state.matchedInputs = validHistory.map((item) => item.input);
    state.history = [];
    setStatus(`Đã hoàn tác ${validHistory.length} ô về giá cũ.`);
  }

  function closePanel() {
    document.querySelector('#ttkm-panel')?.classList.remove('ttkm-open');
  }

  function openPanel() {
    document.querySelector('#ttkm-panel')?.classList.add('ttkm-open');
  }

  function makePanelDraggable(panel, handle) {
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let dragging = false;

    handle.addEventListener('mousedown', (event) => {
      dragging = true;
      const rect = panel.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      panel.style.left = `${startLeft}px`;
      panel.style.top = `${startTop}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      event.preventDefault();
    });

    window.addEventListener('mousemove', (event) => {
      if (!dragging) return;
      const nextLeft = Math.min(Math.max(8, startLeft + event.clientX - startX), window.innerWidth - panel.offsetWidth - 8);
      const nextTop = Math.min(Math.max(8, startTop + event.clientY - startY), window.innerHeight - panel.offsetHeight - 8);
      panel.style.left = `${nextLeft}px`;
      panel.style.top = `${nextTop}px`;
      state.panelPosition = { left: nextLeft, top: nextTop };
    });

    window.addEventListener('mouseup', () => {
      dragging = false;
    });
  }

  function createUi() {
    if (document.getElementById(EXTENSION_ID)) return;

    const root = document.createElement('div');
    root.id = EXTENSION_ID;
    root.innerHTML = `
      <button id="ttkm-floating-button" type="button">Đổi giá</button>
      <section id="ttkm-panel" aria-label="Công cụ đổi giá hàng loạt">
        <div class="ttkm-header" id="ttkm-drag-handle">
          <div class="ttkm-title">Đổi giá hàng loạt</div>
          <button class="ttkm-close-icon" id="ttkm-close-icon" type="button" title="Đóng">×</button>
        </div>
        <div class="ttkm-body">
          <div class="ttkm-field">
            <label for="ttkm-current-price">Giá hiện tại cần tìm</label>
            <input id="ttkm-current-price" type="text" inputmode="numeric" placeholder="Ví dụ: 720.000">
          </div>
          <div class="ttkm-field">
            <label for="ttkm-new-price">Giá mới muốn thay</label>
            <input id="ttkm-new-price" type="text" inputmode="numeric" placeholder="Ví dụ: 699.000">
          </div>
          <div class="ttkm-warning">Extension chỉ thay giá trên giao diện hiện tại. Vui lòng kiểm tra kỹ trước khi lưu hoặc xác nhận trên website.</div>
          <div class="ttkm-actions">
            <button class="ttkm-button ttkm-scan" id="ttkm-scan" type="button">Quét giá</button>
            <button class="ttkm-button ttkm-apply" id="ttkm-apply" type="button">Thay hàng loạt</button>
            <button class="ttkm-button ttkm-undo" id="ttkm-undo" type="button">Hoàn tác</button>
            <button class="ttkm-button ttkm-close" id="ttkm-close" type="button">Đóng</button>
          </div>
          <div class="ttkm-status" id="ttkm-status">Nhập giá cần tìm rồi bấm Quét giá.</div>
        </div>
      </section>
    `;

    document.documentElement.appendChild(root);

    const panel = root.querySelector('#ttkm-panel');
    root.querySelector('#ttkm-floating-button').addEventListener('click', openPanel);
    root.querySelector('#ttkm-close-icon').addEventListener('click', closePanel);
    root.querySelector('#ttkm-close').addEventListener('click', closePanel);
    root.querySelector('#ttkm-scan').addEventListener('click', scanPrices);
    root.querySelector('#ttkm-apply').addEventListener('click', applyBulkChange);
    root.querySelector('#ttkm-undo').addEventListener('click', undoBulkChange);
    makePanelDraggable(panel, root.querySelector('#ttkm-drag-handle'));
  }

  createUi();

  const observer = new MutationObserver(() => {
    if (!document.getElementById(EXTENSION_ID)) {
      createUi();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();
