import './style.css';
import { validateContent } from './data/validate';
import { Game } from './core/Game';

async function main() {
  const host = document.querySelector<HTMLElement>('#app');
  if (!host) throw new Error('Brak elementu #app');

  validateContent();
  await document.fonts.ready;

  const game = new Game();
  await game.start(host);
}

void main().catch((error: unknown) => {
  console.error(error);
  const host = document.querySelector('#app');
  const message = document.createElement('p');
  message.textContent = error instanceof Error ? error.message : 'Nie udało się uruchomić gry.';
  message.style.cssText = 'color:#f4ecdc;font:16px/1.45 Segoe UI,sans-serif;padding:24px;white-space:pre-wrap';
  host?.append(message);
});
