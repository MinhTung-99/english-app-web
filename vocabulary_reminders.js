(() => {
  const base = new URL(document.baseURI);
  const scope = new URL('reminders/', base);
  const planKey = 'vocabulary.reminders.plan:' + base.pathname;
  const shownKey = 'vocabulary.reminders.shown:' + base.pathname;
  const maxDelay = 2_147_483_647;
  const grace = 5 * 60_000;
  let timer;
  let registration;
  let currentPlan = [];

  function supportProblem() {
    if (!window.isSecureContext) return 'insecure';
    if (typeof window.Notification?.requestPermission === 'function' &&
        'serviceWorker' in navigator) return null;
    const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const installed = navigator.standalone ||
      matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    if (appleMobile && !installed) return 'ios-tab';
    return 'unsupported';
  }

  const allowed = () => supportProblem() === null && Notification.permission === 'granted';

  async function activeRegistration() {
    registration ??= navigator.serviceWorker.register(new URL('worker.js', scope))
      .then(async worker => {
        if (worker.active) return worker;
        const installing = worker.installing ?? worker.waiting;
        if (!installing) throw new Error('Reminder worker is unavailable');
        await new Promise((resolve, reject) => {
          function check() {
            if (installing.state === 'activated' || worker.active) {
              installing.removeEventListener('statechange', check);
              resolve();
            } else if (installing.state === 'redundant') {
              installing.removeEventListener('statechange', check);
              reject(new Error('Reminder worker could not activate'));
            }
          }
          installing.addEventListener('statechange', check);
          check();
        });
        return worker;
      }).catch(error => {
        registration = undefined;
        throw error;
      });
    return registration;
  }

  function storedPlan() {
    return JSON.parse(localStorage.getItem(planKey) ?? '[]');
  }

  function nextWake() {
    clearTimeout(timer);
    if (!allowed() || currentPlan.length === 0) return;
    const delay = currentPlan[0].time - Date.now();
    timer = setTimeout(checkDue, Math.max(0, Math.min(delay, maxDelay)));
  }

  async function checkDue() {
    const now = Date.now();
    let due;
    while (currentPlan.length && currentPlan[0].time <= now) {
      due = currentPlan.shift();
    }
    nextWake();
    if (!due || now - due.time > grace || !allowed()) return;
    try {
      const worker = await activeRegistration();
      async function showOnce() {
        const latest = Number(localStorage.getItem(shownKey) ?? 0);
        if (!allowed() || latest >= due.time ||
            !storedPlan().some(entry => entry.time === due.time)) return;
        const fields = due.fields ?? {};
        const word = String(fields.word ?? Object.values(fields)[0] ?? '').trim();
        const title = word || 'Ôn từ vựng';
        const body = [fields.ipa, fields.mean || fields.meaning].filter(Boolean).join(' · ');
        const stamp = String(due.time);
        localStorage.setItem(shownKey, stamp);
        try {
          await worker.showNotification(title, {
            body,
            tag: shownKey + ':' + due.time,
            data: { word: JSON.stringify({ section: due.section, fields }) },
          });
        } catch (error) {
          if (localStorage.getItem(shownKey) === stamp) {
            localStorage.setItem(shownKey, String(latest));
          }
          throw error;
        }
      }
      if (navigator.locks) await navigator.locks.request(shownKey, showOnce);
      else await showOnce();
    } catch (error) {
      console.warn('Vocabulary reminder could not be shown', error);
    }
  }

  function reloadPlan() {
    try {
      const latest = Number(localStorage.getItem(shownKey) ?? 0);
      const cutoff = Math.max(latest, Date.now() - grace);
      currentPlan = storedPlan().filter(entry => entry.time > cutoff);
      nextWake();
    } catch (error) {
      console.warn('Vocabulary reminder schedule could not be read', error);
    }
  }

  window.addEventListener('storage', event => {
    if (event.key === planKey || event.key === null) reloadPlan();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') reloadPlan();
  });

  globalThis.vocabularyReminders = {
    allowed,
    async request() {
      const problem = supportProblem();
      if (problem) return problem;
      if (Notification.permission !== 'default') return Notification.permission;
      try {
        return await Notification.requestPermission();
      } catch (_) {
        return 'failed';
      }
    },
    async sync(serialized) {
      const entries = JSON.parse(serialized);
      if (entries.length > 0 && allowed()) await activeRegistration();
      // If saving or refreshing around a due time, keep the just-due slot
      // until the worker can show it or the short grace period expires.
      const previous = entries.length > 0 ? storedPlan() : [];
      const now = Date.now();
      const due = previous.findLast(entry => entry.time <= now && now - entry.time <= grace);
      const scheduled = entries.length > 0 && due && due.time < entries[0].time
        ? [due, ...entries] : entries;
      localStorage.setItem(planKey, JSON.stringify(scheduled));
      reloadPlan();
    },
    takeWord() {
      const prefix = '#review-word=';
      if (!location.hash.startsWith(prefix)) return null;
      const hash = location.hash;
      history.replaceState(history.state, '', location.pathname + location.search);
      try { return decodeURIComponent(hash.slice(prefix.length)); }
      catch (_) { return null; }
    },
    listen(callback) {
      if (!('serviceWorker' in navigator)) return;
      navigator.serviceWorker.addEventListener('message', event => {
        if (event.origin === location.origin &&
            event.data?.type === 'vocabulary-reminder' &&
            typeof event.data.word === 'string') callback(event.data.word);
      });
    },
  };

  reloadPlan();
})();
