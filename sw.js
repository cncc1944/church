/* 새 파일을 먼저 받고, 인터넷이 끊겼을 때만 저장해 둔 파일을 보여 줘요. */
self.window = self; importScripts('js/api-url.js?v=30');
var CACHE = 'church-v30';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(['./', 'index.html', 'css/style.css?v=30', 'js/api-url.js?v=30', 'js/season.js?v=30', 'js/words.js?v=30', 'js/app.js?v=30', 'img/hero.jpg?v=30', 'manifest.json', 'icons/icon-192.png']);
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('church-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () {
    return caches.match(e.request).then(function (m) { return m || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()); });
  }));
});

/* 긴급 공지 알림: 신호를 받으면 공지 제목을 가져와 보여 줘요. 못 가져와도 알림은 꼭 떠요. */
self.addEventListener('push', function (e) {
  var late = new Promise(function (ok) { setTimeout(ok, 12000); });
  var get = fetch(self.CHURCH_API + '?action=urgent').then(function (r) { return r.json(); }).then(function (d) { return d.row; });
  e.waitUntil(Promise.race([get, late]).catch(function () {}).then(function (n) {
    return self.registration.showNotification(n ? '긴급 공지: ' + n.title : '창녕중앙교회 긴급 공지', {
      body: n ? n.body : '눌러서 공지를 확인해 주세요.', icon: 'icons/icon-192.png?v=cross1', badge: 'icons/badge.png', tag: n ? n.id : 'urgent', renotify: true, requireInteraction: true, data: n ? '#/news/' + encodeURIComponent(n.id) : '#/news'
    });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL('./?n=' + Date.now() + (e.notification.data || '#/'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (cs) {
    var c = cs.filter(function (x) { return x.url.indexOf(self.registration.scope) === 0 && x.url.indexOf('admin.html') < 0; })[0];
    return c && c.navigate ? c.navigate(url).then(function (w) { return (w || c).focus(); }).catch(function () { return self.clients.openWindow(url); }) : self.clients.openWindow(url);
  }));
});
