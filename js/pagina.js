/* Language and theme of scheda.html, remembered as on the home page.
   The page defines render(), called at the start and on every language change. */
document.body.dataset.theme = localStorage.getItem('fds-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
let en = localStorage.getItem('fds-lang') === 'en';
const t = pair => pair[en ? 1 : 0];
function draw() {
  document.documentElement.lang = en ? 'en' : 'it';
  document.getElementById('lang').textContent = en ? 'EN' : 'IT';
  document.getElementById('lang').setAttribute('aria-label', en ? 'Change language' : 'Cambia lingua');
  render();
}
addEventListener('DOMContentLoaded', () => {
  document.getElementById('lang').addEventListener('click', () => { en = !en; localStorage.setItem('fds-lang', en ? 'en' : 'it'); draw(); });
  draw();
});
