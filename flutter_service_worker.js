'use strict';
const MANIFEST = 'flutter-app-manifest';
const TEMP = 'flutter-temp-cache';
const CACHE_NAME = 'flutter-app-cache';

const RESOURCES = {"flutter_bootstrap.js": "121e7bb5055336cba3864c915f06c655",
"version.json": "fe51211692fd31dd3d961ddf97cc1576",
"splash/iphone-air-landscape-dark.png": "8ec7d18b1d31c458f258fa95b0044e3d",
"splash/iphone-air-portrait-light.png": "d2a5d191ee55ae80941208813463c628",
"splash/iphone-air-landscape-light.png": "798858f844771d50e47d3ead9afb9521",
"splash/iphone-air-portrait-dark.png": "16eac104d4d2c0e4beded4301a1fbd61",
"index.html": "ce3b46c4ea1054ed72d05b19fa8afe96",
"/": "ce3b46c4ea1054ed72d05b19fa8afe96",
"main.dart.js": "7c380c6743e4585a160a4a8a347021f4",
"pronunciation_worker.js": "6a3f498a8b1007a59f6214e1e68fbfb6",
"notes_pen_guard.js": "53e191904bd71debf17cd12a943db751",
"flutter.js": "76f08d47ff9f5715220992f993002504",
"pronunciation_audio.js": "b5292576fcdadc7bb11b494b2d1699ce",
"pronunciation-check.html": "3583d62e0bd6af7a51abd35b5c067c62",
"icons/book-180.png": "fcb10bdac306558664ed36ba776c46c9",
"icons/icon-192.png": "bfdb1bf1ffa47e617a199fc98c85d503",
"icons/book-32.png": "cfd1d9cf9b12a95181f28492e89fe6c3",
"icons/icon-512.png": "de4d3a684664c1a05a23af8ead32ed65",
"manifest.json": "5ffd5013985880c4d952a0288f79d4d8",
"assets/AssetManifest.json": "f1d729c7f2cf0a5afd3afbae7216ebe2",
"assets/NOTICES": "fe014153c53bceeaa929491b44492b50",
"assets/FontManifest.json": "7b2a36307916a9721811788013e65289",
"assets/AssetManifest.bin.json": "3b5e15f0a9ee283cdafbb8413f0e5e30",
"assets/shaders/ink_sparkle.frag": "ecc85a2e95f5e9f53123dcaf8cb9b6ce",
"assets/AssetManifest.bin": "d36b0e372431c3cefa3fdc4ed3fbd245",
"assets/fonts/MaterialIcons-Regular.otf": "c91228b639597a23ed8b190f09512e96",
"assets/assets/navigation/notes.svg": "5fd176f8d7c944fffd70f64626b33935",
"assets/assets/navigation/vocabulary_race.png": "6c6ae918bf6a88439f37ab61adb5f4ee",
"assets/assets/navigation/back.svg": "910deba299ab85631617a92b6d42bec9",
"assets/assets/navigation/vocabulary_writing.png": "f221546ec773641d3e03b0509b7b4d39",
"assets/assets/navigation/vocabulary.svg": "eb9b3b49b0d657236711ab2a5c425255",
"assets/assets/notes/eraser.svg": "24ea43cb626c48333b871cd127b1a972",
"assets/assets/notes/add-folder.svg": "f1545001ae6a15d06ab3e83d3c141941",
"assets/assets/notes/stroke.svg": "a1a050a30cc7d409f3215075ec29784c",
"assets/assets/notes/download.svg": "4c7ee5ae583fc74600f25ad237340dad",
"assets/assets/notes/add.svg": "7915d3ad59d8a3fb85f240034496f44e",
"assets/assets/notes/signature.svg": "7a3a03f5bf135c18831efd9da1f30fd1",
"assets/assets/notes/eraser-1.svg": "5170157f0ad1ca9e4f774b91c3f41f2f",
"assets/assets/notes/create-file.svg": "4603783600468942172ffee31ab5db8e",
"assets/assets/notes/undo.svg": "ccb0494d9b2f4e2e6f2c60f27a5a7f63",
"assets/assets/notes/color.svg": "4b4d02527ca97699dc5477e4abfadf44",
"assets/assets/notes/import-file.svg": "2dc02d9d1d24f8b45fb7cc4d9851a912",
"assets/assets/race/gathered.png": "08691bc9e8c34200d7fece58c91830e4",
"assets/assets/race/additional_animals.png": "0538a6ec92766c4059941f7bf41c9fd8",
"assets/assets/race/extended.png": "50cd80e7c3ff3c84ec93de4a6725a5b8",
"assets/assets/data/vocabularies.json": "405dc4ed59cf7991fed8cafcfa3ea908",
"vocabulary_reminders.js": "125a2951ed86af05b149d836c08cd9c3",
"reminders/worker.js": "aaaab7ed9d4df728177361b19e143787",
"favicon.svg": "93cac06361ca25f304d27c56e312ec08",
"notes_pdf.js": "46994b70b76923da1f8bde3f13baa544",
"canvaskit/skwasm_st.js": "d1326ceef381ad382ab492ba5d96f04d",
"canvaskit/skwasm.js": "f2ad9363618c5f62e813740099a80e63",
"canvaskit/skwasm.js.symbols": "80806576fa1056b43dd6d0b445b4b6f7",
"canvaskit/canvaskit.js.symbols": "68eb703b9a609baef8ee0e413b442f33",
"canvaskit/skwasm.wasm": "f0dfd99007f989368db17c9abeed5a49",
"canvaskit/chromium/canvaskit.js.symbols": "5a23598a2a8efd18ec3b60de5d28af8f",
"canvaskit/chromium/canvaskit.js": "34beda9f39eb7d992d46125ca868dc61",
"canvaskit/chromium/canvaskit.wasm": "64a386c87532ae52ae041d18a32a3635",
"canvaskit/skwasm_st.js.symbols": "c7e7aac7cd8b612defd62b43e3050bdd",
"canvaskit/canvaskit.js": "86e461cf471c1640fd2b461ece4589df",
"canvaskit/canvaskit.wasm": "efeeba7dcc952dae57870d4df3111fad",
"canvaskit/skwasm_st.wasm": "56c3973560dfcbf28ce47cebe40f3206"};
// The application shell files that are downloaded before a service worker can
// start.
const CORE = ["main.dart.js",
"index.html",
"flutter_bootstrap.js",
"assets/AssetManifest.bin.json",
"assets/FontManifest.json"];

// During install, the TEMP cache is populated with the application shell files.
self.addEventListener("install", (event) => {
  self.skipWaiting();
  return event.waitUntil(
    caches.open(TEMP).then((cache) => {
      return cache.addAll(
        CORE.map((value) => new Request(value, {'cache': 'reload'})));
    })
  );
});
// During activate, the cache is populated with the temp files downloaded in
// install. If this service worker is upgrading from one with a saved
// MANIFEST, then use this to retain unchanged resource files.
self.addEventListener("activate", function(event) {
  return event.waitUntil(async function() {
    try {
      var contentCache = await caches.open(CACHE_NAME);
      var tempCache = await caches.open(TEMP);
      var manifestCache = await caches.open(MANIFEST);
      var manifest = await manifestCache.match('manifest');
      // When there is no prior manifest, clear the entire cache.
      if (!manifest) {
        await caches.delete(CACHE_NAME);
        contentCache = await caches.open(CACHE_NAME);
        for (var request of await tempCache.keys()) {
          var response = await tempCache.match(request);
          await contentCache.put(request, response);
        }
        await caches.delete(TEMP);
        // Save the manifest to make future upgrades efficient.
        await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
        // Claim client to enable caching on first launch
        self.clients.claim();
        return;
      }
      var oldManifest = await manifest.json();
      var origin = self.location.origin;
      for (var request of await contentCache.keys()) {
        var key = request.url.substring(origin.length + 1);
        if (key == "") {
          key = "/";
        }
        // If a resource from the old manifest is not in the new cache, or if
        // the MD5 sum has changed, delete it. Otherwise the resource is left
        // in the cache and can be reused by the new service worker.
        if (!RESOURCES[key] || RESOURCES[key] != oldManifest[key]) {
          await contentCache.delete(request);
        }
      }
      // Populate the cache with the app shell TEMP files, potentially overwriting
      // cache files preserved above.
      for (var request of await tempCache.keys()) {
        var response = await tempCache.match(request);
        await contentCache.put(request, response);
      }
      await caches.delete(TEMP);
      // Save the manifest to make future upgrades efficient.
      await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
      // Claim client to enable caching on first launch
      self.clients.claim();
      return;
    } catch (err) {
      // On an unhandled exception the state of the cache cannot be guaranteed.
      console.error('Failed to upgrade service worker: ' + err);
      await caches.delete(CACHE_NAME);
      await caches.delete(TEMP);
      await caches.delete(MANIFEST);
    }
  }());
});
// The fetch handler redirects requests for RESOURCE files to the service
// worker cache.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== 'GET') {
    return;
  }
  var origin = self.location.origin;
  var key = event.request.url.substring(origin.length + 1);
  // Redirect URLs to the index.html
  if (key.indexOf('?v=') != -1) {
    key = key.split('?v=')[0];
  }
  if (event.request.url == origin || event.request.url.startsWith(origin + '/#') || key == '') {
    key = '/';
  }
  // If the URL is not the RESOURCE list then return to signal that the
  // browser should take over.
  if (!RESOURCES[key]) {
    return;
  }
  // If the URL is the index.html, perform an online-first request.
  if (key == '/') {
    return onlineFirst(event);
  }
  event.respondWith(caches.open(CACHE_NAME)
    .then((cache) =>  {
      return cache.match(event.request).then((response) => {
        // Either respond with the cached resource, or perform a fetch and
        // lazily populate the cache only if the resource was successfully fetched.
        return response || fetch(event.request).then((response) => {
          if (response && Boolean(response.ok)) {
            cache.put(event.request, response.clone());
          }
          return response;
        });
      })
    })
  );
});
self.addEventListener('message', (event) => {
  // SkipWaiting can be used to immediately activate a waiting service worker.
  // This will also require a page refresh triggered by the main worker.
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
    return;
  }
  if (event.data === 'downloadOffline') {
    downloadOffline();
    return;
  }
});
// Download offline will check the RESOURCES for all files not in the cache
// and populate them.
async function downloadOffline() {
  var resources = [];
  var contentCache = await caches.open(CACHE_NAME);
  var currentContent = {};
  for (var request of await contentCache.keys()) {
    var key = request.url.substring(origin.length + 1);
    if (key == "") {
      key = "/";
    }
    currentContent[key] = true;
  }
  for (var resourceKey of Object.keys(RESOURCES)) {
    if (!currentContent[resourceKey]) {
      resources.push(resourceKey);
    }
  }
  return contentCache.addAll(resources);
}
// Attempt to download the resource online before falling back to
// the offline cache.
function onlineFirst(event) {
  return event.respondWith(
    fetch(event.request).then((response) => {
      return caches.open(CACHE_NAME).then((cache) => {
        cache.put(event.request, response.clone());
        return response;
      });
    }).catch((error) => {
      return caches.open(CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((response) => {
          if (response != null) {
            return response;
          }
          throw error;
        });
      });
    })
  );
}
