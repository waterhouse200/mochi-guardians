// Shared by the Privacy, Terms and Support pages: fills in who publishes the game and how to reach them.
import { paintPortraits } from '../src/ui/portrait';
import { CONTACT } from './links';

document.querySelectorAll<HTMLElement>('[data-fill="email"]').forEach((el) => {
  el.innerHTML = CONTACT.email ? `<a href="mailto:${CONTACT.email}">${CONTACT.email}</a>` : '<span class="todo">contact address to be added before launch</span>';
});
document.querySelectorAll<HTMLElement>('[data-fill="developer"]').forEach((el) => {
  el.innerHTML = CONTACT.developer || '<span class="todo">publisher name to be added before launch</span>';
});
paintPortraits(document.body, 0);
