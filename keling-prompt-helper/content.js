// content.js — 注入提示词 + 图片（适配可灵 ProseMirror + ElementUI）

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'injectPrompt') {
    sendResponse({ success: injectPrompt(msg.prompt) });
    return true;
  }
  if (msg.action === 'injectImage') {
    injectImage(msg.base64, msg.mimeType, msg.filename).then(ok => sendResponse({ success: ok }));
    return true;
  }
  if (msg.action === 'ping') {
    sendResponse({ alive: true });
    return true;
  }
});

function injectPrompt(prompt) {
  const editor = document.querySelector(
    '.tiptap.ProseMirror, .ProseMirror[contenteditable="true"], [contenteditable="true"][role="textbox"]'
  );
  if (!editor) { console.warn('[可灵助手] 未找到编辑器'); return false; }
  try {
    editor.focus();
    document.execCommand('selectAll', false, null);
    document.execCommand('delete', false, null);
    document.execCommand('insertText', false, prompt);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    const prev = editor.style.outline;
    editor.style.outline = '2px solid #74ff52';
    setTimeout(() => { editor.style.outline = prev; }, 1500);
    return true;
  } catch(e) { console.error('[可灵助手] 注入失败', e); return false; }
}

async function injectImage(base64, mimeType, filename) {
  try {
    const byteStr = atob(base64);
    const arr = new Uint8Array(byteStr.length);
    for (let i = 0; i < byteStr.length; i++) arr[i] = byteStr.charCodeAt(i);
    const file = new File([arr], filename || 'product.jpg', { type: mimeType || 'image/jpeg' });
    const input = document.querySelector('input.el-upload__input[name="file"]')
                || document.querySelector('input.el-upload__input')
                || Array.from(document.querySelectorAll('input[type="file"]')).find(el => el.accept?.includes('jpg'));
    if (!input) { console.warn('[可灵助手] 未找到上传 input'); return false; }
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  } catch(e) { console.error('[可灵助手] 图片注入失败', e); return false; }
}
