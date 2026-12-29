'use strict';

// These are recorded test results and diagrams, never a live microphone.
(() => {
  function connect(selector, messages, select) {
    const buttons = Array.from(document.querySelectorAll(selector));
    const panels = document.querySelectorAll(messages);
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        buttons.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
        const visible = select(index, button);
        panels.forEach((panel, i) => {panel.hidden = i !== visible;});
      });
    });
  }
  connect('.candidates button', '.response p', index => index + 1);
  connect('.modes button', '.signal figcaption p', (index, button) => {
    document.querySelector('.signal').dataset.mode = button.dataset.mode;
    document.querySelector('.to-asr').textContent = button.dataset.mode === 'duplex' ? 'AEC → ASR' : 'ASR';
    return index;
  });
})();
