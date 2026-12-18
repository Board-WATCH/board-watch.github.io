// ==UserScript==
// @name         BoardWatch
// @namespace    https://board-watch.github.io/
// @version      1.0.0
// @description  Tracks your matters on the Bombay High Court, Delhi High Court and Supreme Court display boards. Starts by itself on a board and always runs the latest BoardWatch.
// @author       Adv. Virendrasinh V. Tapkir
// @homepageURL  https://board-watch.github.io/
// @icon         https://board-watch.github.io/icon-192.png
// @match        https://bombayhighcourt.gov.in/*
// @match        https://*.bombayhighcourt.gov.in/*
// @match        https://delhihighcourt.nic.in/*
// @match        https://*.delhihighcourt.nic.in/*
// @match        https://cdb.sci.gov.in/*
// @match        https://wdb.sci.gov.in/*
// @grant        GM.xmlHttpRequest
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @inject-into  content
// @run-at       document-end
// @noframes
// @updateURL    https://board-watch.github.io/boardwatch.meta.js
// @downloadURL  https://board-watch.github.io/boardwatch.user.js
// ==/UserScript==
// For iPhone Safari (Userscripts app) and Android/desktop script managers (Violentmonkey, Tampermonkey).
// This small script never changes: each time it loads the court's latest BoardWatch tracker from GitHub
// (at most every 10 minutes, otherwise the copy saved on this phone), so fixes arrive without reinstalling.
(function () {
  'use strict';
  if (window.top !== window.self) return;
  const R = 'https://raw.githubusercontent.com/virenvtapkir-lgtm/court-board-trackers/main/';
  const h = location.hostname, p = location.pathname;
  let x = null, auto = false;
  if (/(^|\.)bombayhighcourt\.gov\.in$/.test(h)) { x = ['bhc-tracker.js', 'bhcTrackerCode', '/*! BHC Board Tracker']; auto = /^\/bhc\/displayboard/i.test(p); }
  else if (/(^|\.)delhihighcourt\.nic\.in$/.test(h)) { x = ['dhc-tracker.js', 'dhcTrackerCode', '/*! DHC Board Tracker']; auto = /^\/app\/physical-display-board/i.test(p); }
  else if (h === 'cdb.sci.gov.in') { x = ['sc-tracker.js', 'scTrackerCode', '/*! SC Board Tracker']; auto = true; }
  else if (h === 'wdb.sci.gov.in') { x = ['sc-tracker.js', 'scTrackerCode', '/*! SC Board Tracker']; auto = /display_original\.php$/i.test(p) || location.hash.startsWith('#bwsc='); }
  if (!x) return;
  const [F, K, H] = x, TK = K + 'At', FRESH = 10 * 60 * 1000;
  const ok = t => typeof t == 'string' && t.startsWith(H);
  const xhr = (typeof GM !== 'undefined' && GM.xmlHttpRequest) || (typeof GM_xmlhttpRequest !== 'undefined' && GM_xmlhttpRequest);
  const download = () => new Promise((resolve, reject) => {
    if (!xhr) { reject(Error('no GM.xmlHttpRequest')); return; }
    xhr({
      method: 'GET', url: R + F + '?t=' + Date.now(), timeout: 15000,
      headers: { 'Cache-Control': 'no-cache' },
      onload: r => (r.status == 200 && ok(r.responseText) ? resolve(r.responseText) : reject(Error('bad ' + r.status))),
      onerror: reject, ontimeout: reject,
    });
  });
  const get = async () => {
    let c = null, at = 0;
    try { c = localStorage.getItem(K); at = +localStorage.getItem(TK) || 0; } catch (e) { /* storage blocked */ }
    if (ok(c) && Date.now() - at < FRESH) return c;
    try {
      const n = await download();
      try { localStorage.setItem(K, n); localStorage.setItem(TK, String(Date.now())); } catch (e) { /* storage full */ }
      return n;
    } catch (e) { return ok(c) ? c : null; }
  };
  const inject = c => {
    const s = document.createElement('script');
    s.textContent = c;
    (document.head || document.documentElement).appendChild(s);
    s.remove();
  };
  const run = async () => {
    if (location.hash.startsWith('#bwsc=')) {
      // The main Supreme Court board hands its state over in the address; this script downloads the code itself.
      try {
        const o = JSON.parse(decodeURIComponent(location.hash.slice(6)));
        sessionStorage.setItem('scHandoff', JSON.stringify((o && o.s) || {}));
      } catch (e) { /* ignore a damaged link */ }
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* keep the hash */ }
    }
    const c = await get();
    if (!c) { alert("BoardWatch couldn't load. Check your internet connection and reload the page."); return; }
    inject(c);
  };
  if (auto) { run(); return; }
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'BoardWatch';
  b.style.cssText = 'position:fixed;z-index:2147483646;right:14px;bottom:14px;padding:11px 16px;border:0;border-radius:999px;background:#1B2A41;color:#F6F3EE;font:600 15px/1 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);cursor:pointer';
  b.addEventListener('click', () => { b.remove(); run(); });
  (document.body || document.documentElement).appendChild(b);
})();
