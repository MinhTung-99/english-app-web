(() => {
  let audio;
  let worker;
  let active;
  let cached;
  let sequence = 0;

  // A short silent WAV opens the same media element during the tap while
  // the worker is preparing the word.
  const silence = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

  function finish(status) {
    const request = active;
    if (!request) return;
    active = null;
    clearTimeout(request.timeout);
    audio.onended = audio.onerror = null;
    audio.pause();
    if (request.url) URL.revokeObjectURL(request.url);
    request.resolve(status);
  }

  function reset(status) {
    finish(status);
    if (audio) {
      audio.removeAttribute('src');
      audio.load();
      audio = null;
    }
    worker?.terminate();
    worker = null;
  }

  function play(request, wave) {
    request.url = URL.createObjectURL(wave);
    audio.src = request.url;
    audio.onended = () => {
      if (active === request && audio.ended) finish('ok');
    };
    audio.onerror = () => {
      if (active === request && audio.error) finish('failed');
    };
    audio.play().catch(error => {
      if (active !== request) return;
      finish(error.name === 'NotAllowedError' ? 'not-allowed' : 'failed');
    });
  }

  function createWorker() {
    const instance = new Worker(new URL('pronunciation_worker.js', document.baseURI), { type: 'module' });
    instance.onmessage = ({data}) => {
      const request = active;
      if (worker !== instance || !request || request.id !== data.id) return;
      if (data.error) {
        finish('failed');
        return;
      }
      const wave = new Blob([data.bytes], {type: 'audio/wav'});
      cached = {text: request.text, wave};
      play(request, wave);
    };
    instance.onerror = () => {
      if (worker === instance) reset('failed');
    };
    return instance;
  }

  // A media element or worker suspended by iOS can remain stalled on return.
  // Keep the last WAV in memory and recreate playback on the next tap.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset('ok');
  });
  window.addEventListener('pagehide', () => reset('ok'));

  globalThis.vocabularyPronunciation = {
    play(text) {
      if (document.hidden) return Promise.resolve('ok');
      finish('ok');
      audio ??= new Audio();
      return new Promise(resolve => {
        const request = {id: ++sequence, text, resolve};
        active = request;
        request.timeout = setTimeout(() => reset('failed'), 35000);
        try {
          if (cached?.text === text) {
            play(request, cached.wave);
            return;
          }
          audio.src = silence;
          audio.play().catch(() => {});
          worker ??= createWorker();
          worker.postMessage({id: request.id, text});
        } catch (_) {
          finish('failed');
        }
      });
    },
  };
})();
