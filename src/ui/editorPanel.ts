let host: HTMLDivElement | null = null;

export function openEditorPanel(build: (root: HTMLDivElement) => void) {
  closeEditorPanel();
  host = document.createElement('div');
  host.style.cssText = [
    'position:fixed',
    'top:72px',
    'right:16px',
    'width:320px',
    'max-height:calc(100vh - 90px)',
    'overflow:auto',
    'z-index:30',
    'background:#fff6e0',
    'color:#4a3018',
    'border:1px solid #c4894a',
    'border-radius:6px',
    'padding:14px',
    'box-sizing:border-box',
    'font:14px/1.45 "Source Sans 3", Segoe UI, sans-serif',
  ].join(';');
  const style = document.createElement('style');
  style.textContent = `
    .nt-form label { display:block; margin:10px 0 4px; color:#7a5a32; }
    .nt-form input, .nt-form button { font:inherit; color:#4a3018; background:#fffaf0; border:1px solid #e0c48a; border-radius:4px; padding:6px 8px; width:100%; box-sizing:border-box; }
    .nt-form button { cursor:pointer; margin-top:8px; background:#f0d090; }
    .nt-form .row { display:flex; gap:8px; }
    .nt-form .preview { margin-top:8px; max-width:100%; max-height:140px; object-fit:contain; background:#fffaf0; }
  `;
  host.appendChild(style);
  const body = document.createElement('div');
  body.className = 'nt-form';
  host.appendChild(body);
  document.body.appendChild(host);
  build(body);
}

export function closeEditorPanel() {
  host?.remove();
  host = null;
}
