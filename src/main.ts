import { mountHomeView } from './views/HomeView';
import { mountHostView } from './views/HostView';
import { mountPhoneView } from './views/PhoneView';

const appEl = document.querySelector<HTMLElement>('#app')!;
let cleanup: (() => void) | null = null;

function navigate(path: string) {
  window.history.pushState({}, '', path);
  renderRoute();
}

function renderRoute() {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }

  const path = window.location.pathname;
  const hostMatch = path.match(/^\/host\/([A-Za-z0-9]{4})\/?$/);
  const playMatch = path.match(/^\/play\/([A-Za-z0-9]{4})\/?$/);

  if (hostMatch) {
    cleanup = mountHostView(appEl, hostMatch[1]);
  } else if (playMatch) {
    cleanup = mountPhoneView(appEl, playMatch[1]);
  } else {
    cleanup = mountHomeView(appEl, navigate);
  }
}

window.addEventListener('popstate', renderRoute);
renderRoute();
