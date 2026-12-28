// Menu repliable sur téléphone
const bouton = document.getElementById('ouvre-menu');
bouton.hidden = false;
document.querySelector('header').classList.add('repliable');
bouton.addEventListener('click', () => {
  const ouvert = document.getElementById('menu').classList.toggle('ouvert');
  bouton.setAttribute('aria-expanded', ouvert);
  bouton.textContent = ouvert ? 'Fermer' : 'Menu';
});
