// Discourage saving through the page UI. Public image URLs remain accessible.
(() => {
  const imageArea = 'picture, img, svg, .card, .duck';

  function selectionHasImage(selection) {
    return selection && !selection.isCollapsed &&
      Array.from(document.images).some(image => selection.containsNode(image, true));
  }

  document.addEventListener('contextmenu', event => {
    if (event.target.closest?.(imageArea)) event.preventDefault();
  }, true);

  document.addEventListener('dragstart', event => {
    if (event.target.closest?.(imageArea) || selectionHasImage(window.getSelection())) {
      event.preventDefault();
    }
  }, true);

  // Preserve copied text, including Discord's copy fallback, without embedded images.
  document.addEventListener('copy', event => {
    const selection = window.getSelection();
    if (!selectionHasImage(selection)) return;
    event.preventDefault();
    event.clipboardData?.setData('text/plain', selection.toString());
  });

  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
    }
  });
})();
