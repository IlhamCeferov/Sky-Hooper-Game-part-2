(function (ns) {

/**
 * Page navigation and transition controller between First Page, Cockpit Menu, and Game Screen.
 */
function createNavigator({screens, onScreenEnter}) {
  let currentScreen = 'FIRST_PAGE';
  let isTransitioning = false;

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showImmediate(screenName) {
    Object.entries(screens).forEach(([key, el]) => {
      if (!el) return;
      if (key === screenName) {
        el.classList.remove('is-hidden', 'page-screen--entering', 'page-screen--exiting');
      } else {
        el.classList.add('is-hidden');
        el.classList.remove('page-screen--entering', 'page-screen--exiting');
      }
    });
    currentScreen = screenName;
    if (typeof onScreenEnter === 'function') {
      onScreenEnter(screenName);
    }
  }

  function navigateTo(nextScreen) {
    if (isTransitioning || nextScreen === currentScreen || !screens[nextScreen]) {
      return;
    }

    if (prefersReducedMotion()) {
      showImmediate(nextScreen);
      return;
    }

    isTransitioning = true;
    const prevEl = screens[currentScreen];
    const nextEl = screens[nextScreen];

    if (prevEl) {
      prevEl.classList.add('page-screen--exiting');
    }

    window.setTimeout(() => {
      if (prevEl) {
        prevEl.classList.add('is-hidden');
        prevEl.classList.remove('page-screen--exiting');
      }

      nextEl.classList.remove('is-hidden', 'page-screen--exiting');
      nextEl.classList.add('page-screen--entering');

      // Force layout before clearing entering class for smooth CSS transition
      void nextEl.offsetWidth;

      window.requestAnimationFrame(() => {
        nextEl.classList.remove('page-screen--entering');
        currentScreen = nextScreen;
        if (typeof onScreenEnter === 'function') {
          onScreenEnter(nextScreen);
        }

        window.setTimeout(() => {
          isTransitioning = false;
        }, 420);
      });
    }, 220);
  }

  return {
    getCurrentScreen: () => currentScreen,
    showImmediate,
    navigateTo,
  };
}

ns.createNavigator = createNavigator;
})((window.SkyHooper = window.SkyHooper || {}));
