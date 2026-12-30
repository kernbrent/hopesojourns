/* Keep the direct issue link and print download on the selected edition. */
(() => {
  const select = document.querySelector('#newsletter-archive-select');
  if (!select) return;
  const open = document.querySelector('#newsletter-archive-open');
  const pdf = document.querySelector('#newsletter-archive-pdf');
  const update = () => {
    const option = select.selectedOptions[0];
    open.href = option.value;
    pdf.href = option.dataset.pdf;
  };
  select.addEventListener('change', update);
})();
