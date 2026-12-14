(() => {
  const button = document.querySelector('.discord');
  const status = document.querySelector('.status');
  const handle = button.querySelector('strong');
  let timeout;

  button.addEventListener('click', async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(handle.textContent.slice(1));
      copied = true;
    } catch {
      // Local previews and embedded browsers may restrict clipboard access.
      const range = document.createRange();
      range.selectNodeContents(handle);
      range.setStart(handle.firstChild, 1);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { copied = document.execCommand('copy'); } catch { /* leave selected */ }
      if (copied) selection.removeAllRanges();
    }
    status.textContent = copied ? 'discord username copied!' : 'select and copy johnmasterxx';
    clearTimeout(timeout);
    timeout = setTimeout(() => { status.textContent = ''; }, 3000);
  });
})();
