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
    request.resolve(status);
  }

  function play(request, url) {
    audio.src = url;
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
      if (!request || request.id !== data.id) return;
      if (data.error) {
        finish('failed');
        return;
      }
      const url = URL.createObjectURL(new Blob([data.bytes], {type: 'audio/wav'}));
      if (cached) URL.revokeObjectURL(cached.url);
      cached = {text: request.text, url};
      play(request, url);
    };
    instance.onerror = () => {
      instance.terminate();
      worker = null;
      finish('failed');
    };
    return instance;
  }

  globalThis.vocabularyPronunciation = {
    play(text) {
      finish('ok');
      audio ??= new Audio();
      return new Promise(resolve => {
        const request = {id: ++sequence, text, resolve};
        active = request;
        request.timeout = setTimeout(() => finish('failed'), 35000);
        try {
          if (cached?.text === text) {
            play(request, cached.url);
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
