// Muestra los avisos de la agenda aunque la página esté cerrada.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Un cliente necesita atención', {
    body: d.body || 'Abre la agenda para ver el chat.', tag: d.tag, icon: 'icon-192.png', lang: 'es'
  }));
});

// Al tocar el aviso se abre la agenda, o se trae al frente si ya estaba abierta.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    return open ? open.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
