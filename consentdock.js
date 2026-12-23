/*! ConsentDock v0.2.0 - ultra-light cookie/privacy consent bar (BSD-3-Clause) */
/*!
 * ConsentDock
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice,
 *    this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */

(function (window, document) {
    'use strict';

    // Guard against double inclusion of the script
    if (window.ConsentDock && window.ConsentDock._loaded) return;

    var VERSION = '0.2.0';

    // ============================================================
    // Config
    // ============================================================
    var DEFAULTS = {
        version: 1,         // bump to ask everyone for consent again
        storageKey: 'consentdock',
        expiresDays: 0,     // re-ask after N days (0 = never expires)
        position: 'bottom', // 'bottom' | 'center'
        detailsUrl: '',     // optional
        detailsNewTab: true,
        theme: 'auto',      // 'auto' | 'light' | 'dark'
        htmlClass: true,    // add consent-granted / consent-denied / consent-unknown to <html>
        colors: {
            light: {
                bg: 'rgba(255,255,255,.98)',
                text: 'rgba(15,15,18,.92)',
                primaryBg: 'rgba(30,100,240,.95)',
                primaryText: '#fff',
                ghostBorder: 'rgba(0,0,0,.2)',
                ghostText: 'rgba(15,15,18,.92)',
                ghostHoverBg: 'rgba(0,0,0,.05)',
                linkText: 'rgba(15,15,18,.92)'
            },
            dark: {
                bg: 'rgba(20,20,22,.96)',
                text: 'rgba(255,255,255,.92)',
                primaryBg: 'rgba(30,100,240,.95)',
                primaryText: '#fff',
                ghostBorder: 'rgba(255,255,255,.25)',
                ghostText: 'rgba(255,255,255,.92)',
                ghostHoverBg: 'rgba(255,255,255,.1)',
                linkText: 'rgba(255,255,255,.92)'
            }
        },
        cspNonce: '',       // optional: nonce for <style> / activated <script> to satisfy strict CSP

        // Callbacks (optional)
        onAccept: null,     // function () {}
        onReject: null,     // function () {}
        onChange: null,     // function (status) {}  status: 'granted' | 'denied' | 'unknown'

        // Google Consent Mode v2
        consentMode: {
            enabled: true,
            setDefault: true,   // push gtag('consent','default',denied) on load
            waitForUpdateMs: 500,
            denied: {
                ad_storage: 'denied',
                analytics_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
            },
            granted: {
                ad_storage: 'granted',
                analytics_storage: 'granted',
                ad_user_data: 'granted',
                ad_personalization: 'granted'
            }
        },

        texts: {
            message: '当サイトでは、利用状況の分析等のためCookie等を使用する場合があります。',
            accept: '同意する',
            reject: '拒否する',
            details: '詳細を見る',
            ariaLabel: 'Cookie の利用に関する同意'
        }
    };

    var STATUS_GRANTED = 'granted';
    var STATUS_DENIED = 'denied';
    var STATUS_UNKNOWN = 'unknown';

    function hasOwn(obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    }

    function isObject(v) {
        return !!v && typeof v === 'object';
    }

    function extend(target, src) {
        if (!isObject(src)) return target;
        for (var k in src) {
            if (hasOwn(src, k)) target[k] = src[k];
        }
        return target;
    }

    function merge(base, extra) {
        return extend(extend({}, base), extra);
    }

    function isValidStatus(s) {
        return s === STATUS_GRANTED || s === STATUS_DENIED;
    }

    // Allow only relative URLs and http(s)/mailto (blocks javascript:, data:, etc.)
    function safeUrl(u) {
        if (typeof u !== 'string') return '';
        u = u.replace(/^\s+|\s+$/g, '');
        if (!u) return '';
        // browsers ignore control chars / whitespace when parsing the scheme
        var probe = u.replace(/[\u0000- \u007f]/g, '');
        var m = /^([a-zA-Z][a-zA-Z0-9+.\-]*):/.exec(probe);
        if (m && !/^(https?|mailto)$/i.test(m[1])) return '';
        return u;
    }

    function mergeConfig() {
        var user = isObject(window.CONSENTDOCK_CONFIG) ? window.CONSENTDOCK_CONFIG : {};
        var cfg = merge(DEFAULTS, user);

        // nested objects
        cfg.texts = merge(DEFAULTS.texts, user.texts);

        var uc = isObject(user.colors) ? user.colors : {};
        cfg.colors = {
            light: merge(DEFAULTS.colors.light, uc.light),
            dark: merge(DEFAULTS.colors.dark, uc.dark)
        };

        if (user.consentMode === false) {
            cfg.consentMode = merge(DEFAULTS.consentMode, { enabled: false });
        } else {
            var cm = merge(DEFAULTS.consentMode, user.consentMode);
            var ucm = isObject(user.consentMode) ? user.consentMode : {};
            cm.denied = merge(DEFAULTS.consentMode.denied, ucm.denied);
            cm.granted = merge(DEFAULTS.consentMode.granted, ucm.granted);
            cfg.consentMode = cm;
        }

        // normalize
        if (cfg.position !== 'bottom' && cfg.position !== 'center') cfg.position = 'bottom';
        if (cfg.theme !== 'auto' && cfg.theme !== 'light' && cfg.theme !== 'dark') cfg.theme = 'auto';
        if (typeof cfg.storageKey !== 'string' || !cfg.storageKey) cfg.storageKey = DEFAULTS.storageKey;
        cfg.expiresDays = Number(cfg.expiresDays) > 0 ? Number(cfg.expiresDays) : 0;
        cfg.detailsUrl = safeUrl(cfg.detailsUrl);

        return cfg;
    }

    var CONFIG = mergeConfig();

    // ============================================================
    // Storage
    // ============================================================
    function storageGet() {
        try {
            var raw = window.localStorage.getItem(CONFIG.storageKey);
            if (!raw) return null;
            var obj = JSON.parse(raw);
            if (!isObject(obj) || obj.v !== CONFIG.version || !isValidStatus(obj.status)) return null;
            if (CONFIG.expiresDays > 0) {
                if (typeof obj.ts !== 'number') return null;
                if (Date.now() - obj.ts > CONFIG.expiresDays * 86400000) return null;
            }
            return obj;
        } catch (e) {
            return null;
        }
    }

    function storageSet(status) {
        try {
            var obj = { v: CONFIG.version, status: status, ts: Date.now() };
            window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(obj));
            return obj;
        } catch (e) {
            return null;
        }
    }

    function storageClear() {
        try { window.localStorage.removeItem(CONFIG.storageKey); } catch (e) {}
    }

    // Current status (kept in memory so it works even when localStorage is unavailable)
    var currentStatus = STATUS_UNKNOWN;

    // ============================================================
    // Google Consent Mode v2 (gtag / dataLayer)
    // ============================================================
    function gtag() {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(arguments);
    }

    function copy(map) {
        var out = {};
        for (var k in map) {
            if (hasOwn(map, k)) out[k] = map[k];
        }
        return out;
    }

    var defaultPushed = false;

    function pushDefaultOnce() {
        if (!CONFIG.consentMode.enabled || !CONFIG.consentMode.setDefault) return;
        if (defaultPushed) return;
        defaultPushed = true;

        var payload = copy(CONFIG.consentMode.denied || {});
        var waitMs = CONFIG.consentMode.waitForUpdateMs;
        if (typeof waitMs === 'number' && waitMs > 0) payload.wait_for_update = waitMs;

        gtag('consent', 'default', payload);
    }

    function pushUpdate(status) {
        if (!CONFIG.consentMode.enabled) return;
        var map = (status === STATUS_GRANTED) ? CONFIG.consentMode.granted : CONFIG.consentMode.denied;
        gtag('consent', 'update', copy(map || {}));
    }

    // ============================================================
    // <html> class / events / callbacks
    // ============================================================
    var CLASS_PREFIX = 'consent-';

    function setHtmlClass(status) {
        if (!CONFIG.htmlClass) return;
        var el = document.documentElement;
        if (!el) return;
        var list = (' ' + (el.className || '') + ' ')
            .replace(/\sconsent-(granted|denied|unknown)(?=\s)/g, ' ');
        el.className = (list + ' ' + CLASS_PREFIX + status).replace(/^\s+|\s+$/g, '').replace(/\s+/g, ' ');
    }

    function safeCall(fn, arg) {
        if (typeof fn !== 'function') return;
        try { fn(arg); } catch (e) {
            if (window.console && console.error) console.error('[ConsentDock] callback error:', e);
        }
    }

    function dispatch(name, status) {
        var ev;
        try {
            ev = new CustomEvent(name, { detail: { status: status } });
        } catch (e) {
            try {
                ev = document.createEvent('CustomEvent');
                ev.initCustomEvent(name, false, false, { status: status });
            } catch (e2) { return; }
        }
        document.dispatchEvent(ev);
    }

    function notifyChange(status) {
        if (status === STATUS_GRANTED) safeCall(CONFIG.onAccept);
        if (status === STATUS_DENIED) safeCall(CONFIG.onReject);
        safeCall(CONFIG.onChange, status);
        dispatch('consentdock:change', status);
    }

    // ============================================================
    // Consent-gated scripts / iframes
    //   <script type="text/plain" data-consentdock="granted">...</script>
    //   <script type="text/plain" data-consentdock="granted" src="..."></script>
    //   <iframe data-consentdock-src="https://..."></iframe>
    // ============================================================
    function getNonce(el) {
        return el.nonce || el.getAttribute('nonce') || CONFIG.cspNonce || '';
    }

    function activateGated() {
        if (currentStatus !== STATUS_GRANTED) return;

        var scripts = document.querySelectorAll('script[type="text/plain"][data-consentdock="granted"]');
        for (var i = 0; i < scripts.length; i++) {
            var old = scripts[i];
            if (!old.parentNode) continue;
            var s = document.createElement('script');
            var attrs = old.attributes;
            for (var a = 0; a < attrs.length; a++) {
                var name = attrs[a].name;
                if (name === 'type' || name === 'data-consentdock' || name === 'nonce') continue;
                s.setAttribute(name, attrs[a].value);
            }
            var nonce = getNonce(old);
            if (nonce) s.nonce = nonce;
            if (old.hasAttribute('data-type')) s.type = old.getAttribute('data-type');
            if (!old.src) s.text = old.text;
            else if (!old.hasAttribute('async')) s.async = false; // keep execution order
            old.parentNode.replaceChild(s, old);
        }

        var frames = document.querySelectorAll('[data-consentdock-src]');
        for (var j = 0; j < frames.length; j++) {
            var src = safeUrl(frames[j].getAttribute('data-consentdock-src'));
            frames[j].removeAttribute('data-consentdock-src');
            if (src) frames[j].setAttribute('src', src);
        }
    }

    // ============================================================
    // CSS / DOM injection (single-file)
    // ============================================================
    var STYLE_ID = 'consentdock-style';
    var ROOT_ID = 'consentdock-root';

    function injectStyleOnce() {
        if (document.getElementById(STYLE_ID)) return;

        var R = '#' + ROOT_ID;
        var css =
            R + '{position:fixed;z-index:2147483647;left:0;right:0;bottom:0;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;}' +
            R + ',' + R + ' *{box-sizing:border-box;}' +
            R + ' .cd-wrap{pointer-events:auto;margin:12px;}' +
            R + ' .cd-bar{background:var(--cd-bg);color:var(--cd-text);border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.15);padding:14px;display:flex;gap:10px;align-items:center;justify-content:space-between;}' +
            R + ' .cd-msg{font-size:14px;line-height:1.5;min-width:0;margin:0;}' +
            R + ' .cd-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;flex-shrink:0;}' +
            R + ' .cd-btn{appearance:none;-webkit-appearance:none;margin:0;font:inherit;font-size:14px;line-height:1.2;border:1px solid transparent;border-radius:10px;padding:10px 12px;cursor:pointer;text-align:center;}' +
            R + ' .cd-btn:focus-visible{outline:2px solid rgba(100,150,250,.9);outline-offset:2px;}' +
            R + ' .cd-primary{background:var(--cd-primary-bg);color:var(--cd-primary-text);}' +
            R + ' .cd-ghost{background:transparent;border-color:var(--cd-ghost-border);color:var(--cd-ghost-text);transition:background-color .2s,color .2s,border-color .2s;}' +
            R + ' .cd-ghost:hover{background:var(--cd-ghost-hover-bg);}' +
            R + ' .cd-link{background:transparent;text-decoration:underline;color:var(--cd-link-text);}' +
            R + '.cd-center{top:0;display:flex;align-items:center;justify-content:center;}' +
            R + '.cd-center .cd-wrap{max-width:720px;width:calc(100% - 24px);}' +
            '@media (max-width:600px){' +
            R + ' .cd-bar{flex-direction:column;align-items:stretch;}' +
            R + ' .cd-actions{justify-content:stretch;}' +
            R + ' .cd-btn{flex:1 1 auto;}' +
            '}' +
            '@media (max-width:420px){' + R + ' .cd-btn{width:100%;}}' +
            '@media (prefers-reduced-motion:reduce){' + R + ' *{transition:none!important;}}' +
            '@media print{' + R + '{display:none!important;}}';

        var style = document.createElement('style');
        style.id = STYLE_ID;
        if (CONFIG.cspNonce) style.setAttribute('nonce', CONFIG.cspNonce);
        style.appendChild(document.createTextNode(css));
        (document.head || document.documentElement).appendChild(style);
    }

    function currentTheme() {
        if (CONFIG.theme === 'light' || CONFIG.theme === 'dark') return CONFIG.theme;
        try {
            if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
        } catch (e) {}
        return 'light';
    }

    var COLOR_VARS = {
        bg: '--cd-bg',
        text: '--cd-text',
        primaryBg: '--cd-primary-bg',
        primaryText: '--cd-primary-text',
        ghostBorder: '--cd-ghost-border',
        ghostText: '--cd-ghost-text',
        ghostHoverBg: '--cd-ghost-hover-bg',
        linkText: '--cd-link-text'
    };

    function applyTheme(el) {
        var c = CONFIG.colors[currentTheme()];
        for (var k in COLOR_VARS) {
            if (hasOwn(COLOR_VARS, k) && c[k] != null) el.style.setProperty(COLOR_VARS[k], String(c[k]));
        }
    }

    // ============================================================
    // UI
    // ============================================================
    var rootEl = null;
    var btnAcceptEl = null;
    var returnFocusEl = null;

    function buildUI() {
        if (rootEl && rootEl.parentNode) return rootEl;
        var existing = document.getElementById(ROOT_ID);
        if (existing) { rootEl = existing; return rootEl; }

        injectStyleOnce();

        rootEl = document.createElement('div');
        rootEl.id = ROOT_ID;
        if (CONFIG.position === 'center') rootEl.className = 'cd-center';

        var wrap = document.createElement('div');
        wrap.className = 'cd-wrap';

        var bar = document.createElement('div');
        bar.className = 'cd-bar';
        bar.setAttribute('role', 'dialog');
        bar.setAttribute('aria-modal', 'false');
        bar.setAttribute('aria-label', CONFIG.texts.ariaLabel);
        bar.setAttribute('aria-describedby', 'consentdock-msg');

        var msg = document.createElement('p');
        msg.className = 'cd-msg';
        msg.id = 'consentdock-msg';
        msg.textContent = CONFIG.texts.message;

        var actions = document.createElement('div');
        actions.className = 'cd-actions';

        var btnAccept = document.createElement('button');
        btnAccept.type = 'button';
        btnAccept.className = 'cd-btn cd-primary';
        btnAccept.textContent = CONFIG.texts.accept;
        btnAcceptEl = btnAccept;

        var btnReject = document.createElement('button');
        btnReject.type = 'button';
        btnReject.className = 'cd-btn cd-ghost';
        btnReject.textContent = CONFIG.texts.reject;

        actions.appendChild(btnAccept);

        if (CONFIG.detailsUrl) {
            var btnDetails = document.createElement('a');
            btnDetails.className = 'cd-btn cd-link';
            btnDetails.textContent = CONFIG.texts.details;
            btnDetails.href = CONFIG.detailsUrl;
            if (CONFIG.detailsNewTab) {
                btnDetails.target = '_blank';
                btnDetails.rel = 'noopener noreferrer';
            }
            actions.appendChild(btnDetails);
        }

        actions.appendChild(btnReject);

        bar.appendChild(msg);
        bar.appendChild(actions);
        wrap.appendChild(bar);
        rootEl.appendChild(wrap);

        applyTheme(rootEl);

        (document.body || document.documentElement).appendChild(rootEl);

        btnAccept.addEventListener('click', function () { setConsent(STATUS_GRANTED); });
        btnReject.addEventListener('click', function () { setConsent(STATUS_DENIED); });

        // theme sync (auto)
        if (CONFIG.theme === 'auto' && window.matchMedia) {
            try {
                var mql = window.matchMedia('(prefers-color-scheme: dark)');
                var handler = function () { applyTheme(rootEl); };
                if (mql.addEventListener) mql.addEventListener('change', handler);
                else if (mql.addListener) mql.addListener(handler);
            } catch (e) {}
        }

        return rootEl;
    }

    function showUI(focus) {
        if (!document.body) {
            onReady(function () { showUI(focus); });
            return;
        }
        var el = buildUI();
        el.style.display = '';
        if (focus && btnAcceptEl) {
            returnFocusEl = document.activeElement;
            try { btnAcceptEl.focus(); } catch (e) {}
        }
    }

    function hideUI() {
        var el = rootEl || document.getElementById(ROOT_ID);
        if (!el) return;
        var hadFocus = el.contains(document.activeElement);
        el.style.display = 'none';
        if (hadFocus && returnFocusEl && returnFocusEl.focus) {
            try { returnFocusEl.focus(); } catch (e) {}
        }
        returnFocusEl = null;
    }

    // ============================================================
    // Control
    // ============================================================
    function setConsent(status) {
        if (!isValidStatus(status)) return;
        currentStatus = status;
        storageSet(status);
        hideUI();
        pushUpdate(status);
        setHtmlClass(status);
        activateGated();
        notifyChange(status);
    }

    function reset() {
        var wasKnown = currentStatus !== STATUS_UNKNOWN;
        storageClear();
        currentStatus = STATUS_UNKNOWN;
        // revoke: tags must stop using granted consent immediately
        if (wasKnown) pushUpdate(STATUS_DENIED);
        setHtmlClass(STATUS_UNKNOWN);
        showUI(true);
        if (wasKnown) notifyChange(STATUS_UNKNOWN);
    }

    function onReady(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn);
        } else {
            fn();
        }
    }

    // ============================================================
    // Public API (defined synchronously so it is usable right away)
    // ============================================================
    var api = isObject(window.ConsentDock) ? window.ConsentDock : {};
    api._loaded = true;
    api.version = VERSION;
    api.open = function () { showUI(true); };
    api.reset = reset;
    api.accept = function () { setConsent(STATUS_GRANTED); };
    api.reject = function () { setConsent(STATUS_DENIED); };
    api.getState = function () { return currentStatus; };
    api._gtag = gtag; // low-level hook (optional)
    window.ConsentDock = api;

    // ============================================================
    // Boot
    // ============================================================
    // 1) Consent signals immediately (do not wait for DOM) so tags see them as early as possible
    var saved = storageGet();
    if (saved) currentStatus = saved.status;

    pushDefaultOnce();
    if (saved) pushUpdate(saved.status);
    setHtmlClass(currentStatus);

    // 2) UI / gated content after DOM is ready
    onReady(function () {
        if (currentStatus === STATUS_UNKNOWN) showUI(false);
        else activateGated();
        dispatch('consentdock:ready', currentStatus);
    });
})(window, document);
