/*! ConsentDock v0.1.0 - ultra-light cookie/privacy consent bar (BSD-3-Clause) */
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

    // ============================================================
    // Config
    // ============================================================
    var DEFAULTS = {
        version: 1,
        storageKey: 'consentdock',
        position: 'bottom', // 'bottom' | 'center'
        detailsUrl: '',     // optional (opens in new tab)
        theme: 'auto',      // 'auto' | 'light' | 'dark'
        colors: {
            light: {
                bg: 'rgba(255,255,255,.98)',
                text: 'rgba(15,15,18,.92)',
                primaryBg: 'rgba(30,100,240,.95)',
                primaryText: '#fff',
                ghostBorder: 'rgba(0,0,0,.2)',
                ghostText: 'rgba(15,15,18,.92)',
                linkText: 'rgba(15,15,18,.92)'
            },
            dark: {
                bg: 'rgba(20,20,22,.96)',
                text: 'rgba(255,255,255,.92)',
                primaryBg: 'rgba(30,100,240,.95)',
                primaryText: '#fff',
                ghostBorder: 'rgba(255,255,255,.25)',
                ghostText: 'rgba(255,255,255,.92)',
                linkText: 'rgba(255,255,255,.92)'
            }
        },
        cspNonce: '',       // optional: nonce for <style> to satisfy strict CSP

        // Google Consent Mode v2
        consentMode: {
            enabled: true,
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
            details: '詳細を見る'
        }
    };

    function hasOwn(obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    }

    function extend(target, src) {
        if (!src) return target;
        for (var k in src) {
            if (hasOwn(src, k)) target[k] = src[k];
        }
        return target;
    }

    function mergeTexts(base, extra) {
        var out = {};
        extend(out, base || {});
        if (extra && typeof extra === 'object') extend(out, extra);
        return out;
    }

    function mergeConfig() {
        var cfg = {};
        extend(cfg, DEFAULTS);

        // Shallow override (window.CONSENTDOCK_CONFIG)
        if (window.CONSENTDOCK_CONFIG && typeof window.CONSENTDOCK_CONFIG === 'object') {
            extend(cfg, window.CONSENTDOCK_CONFIG);
        }

        // merge nested objects
        cfg.texts = mergeTexts(DEFAULTS.texts, cfg.texts);
        if (cfg.colors && typeof cfg.colors === 'object') {
            var colors = {};
            extend(colors, DEFAULTS.colors);
            if (cfg.colors.light) {
                colors.light = {};
                extend(colors.light, DEFAULTS.colors.light);
                extend(colors.light, cfg.colors.light);
            }
            if (cfg.colors.dark) {
                colors.dark = {};
                extend(colors.dark, DEFAULTS.colors.dark);
                extend(colors.dark, cfg.colors.dark);
            }
            cfg.colors = colors;
        } else {
            cfg.colors = DEFAULTS.colors;
        }

        if (cfg.consentMode && typeof cfg.consentMode === 'object') {
            var cm = {};
            extend(cm, DEFAULTS.consentMode);
            extend(cm, cfg.consentMode);
            cm.denied = mergeTexts(DEFAULTS.consentMode.denied, cm.denied);
            cm.granted = mergeTexts(DEFAULTS.consentMode.granted, cm.granted);
            cfg.consentMode = cm;
        } else {
            cfg.consentMode = DEFAULTS.consentMode;
        }

        // normalize
        if (cfg.position !== 'bottom' && cfg.position !== 'center') cfg.position = 'bottom';
        if (cfg.theme !== 'auto' && cfg.theme !== 'light' && cfg.theme !== 'dark') cfg.theme = 'auto';

        return cfg;
    }

    var CONFIG = mergeConfig();

    // ============================================================
    // Storage
    // ============================================================
    function safeJsonParse(s) {
        try { return JSON.parse(s); } catch (e) { return null; }
    }

    function storageGet() {
        try {
            var raw = window.localStorage.getItem(CONFIG.storageKey);
            if (!raw) return null;
            var obj = safeJsonParse(raw);
            if (!obj || obj.v !== CONFIG.version || !obj.status) return null;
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

    // ============================================================
    // Google Consent Mode v2 (gtag / dataLayer)
    // ============================================================
    function gtag() {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(arguments);
    }

    function ensureDefaultDeniedOnce() {
        if (!CONFIG.consentMode || !CONFIG.consentMode.enabled) return;
        if (ensureDefaultDeniedOnce._done) return;
        ensureDefaultDeniedOnce._done = true;

        var denied = CONFIG.consentMode.denied || {};
        var waitMs = CONFIG.consentMode.waitForUpdateMs;
        var payload = {};
        for (var k in denied) {
            if (hasOwn(denied, k)) payload[k] = denied[k];
        }
        if (typeof waitMs === 'number') payload.wait_for_update = waitMs;

        gtag('consent', 'default', payload);
    }

    function applyConsent(status) {
        if (!CONFIG.consentMode || !CONFIG.consentMode.enabled) return;

        var map = (status === 'granted')
            ? (CONFIG.consentMode.granted || {})
            : (CONFIG.consentMode.denied || {});

        var payload = {};
        for (var k in map) {
            if (hasOwn(map, k)) payload[k] = map[k];
        }

        gtag('consent', 'update', payload);
    }

    // ============================================================
    // CSS / DOM injection (single-file)
    // ============================================================
    var STYLE_ID = 'consentdock-style';
    var ROOT_ID = 'consentdock-root';

    function injectStyleOnce() {
        if (document.getElementById(STYLE_ID)) return;

        var css =
            '#' + ROOT_ID + '{position:fixed;z-index:2147483647;left:0;right:0;bottom:0;pointer-events:none;font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;}' +
            '#' + ROOT_ID + ' .cd-wrap{pointer-events:auto;margin:12px;}' +
            '#' + ROOT_ID + ' .cd-bar{border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.15);padding:14px;display:flex;gap:10px;align-items:center;justify-content:space-between;}' +
            '#' + ROOT_ID + ' .cd-msg{font-size:14px;line-height:1.4;min-width:0;}' +
            '#' + ROOT_ID + ' .cd-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;}' +
            '#' + ROOT_ID + ' .cd-btn{appearance:none;border:1px solid transparent;border-radius:10px;padding:10px 12px;font-size:14px;line-height:1;cursor:pointer;text-align:center;}' +
            '#' + ROOT_ID + ' .cd-btn:focus{outline:2px solid rgba(100,150,250,.9);outline-offset:2px;}' +
            '#' + ROOT_ID + ' .cd-primary{background:rgba(30,100,240,.95);color:#fff;}' +
            '#' + ROOT_ID + ' .cd-ghost{background:transparent;border:1px solid rgba(0,0,0,.2);color:inherit;transition:background-color .2s,color .2s,border-color .2s;}' +
            '#' + ROOT_ID + ' .cd-ghost:hover{background:rgba(0,0,0,.05);}' +
            '#' + ROOT_ID + ' .cd-link{background:transparent;border-color:transparent;text-decoration:underline;color:inherit;}' +
            '#' + ROOT_ID + ' .cd-center{top:0;bottom:0;display:flex;align-items:center;justify-content:center;}' +
            '#' + ROOT_ID + ' .cd-center .cd-wrap{max-width:720px;width:calc(100% - 24px);}' +
            '@media (max-width:420px){' +
            '#' + ROOT_ID + ' .cd-bar{flex-direction:column;align-items:stretch;}' +
            '#' + ROOT_ID + ' .cd-actions{justify-content:stretch;}' +
            '#' + ROOT_ID + ' .cd-btn{width:100%;}' +
            '}' +
            '';

        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.type = 'text/css';
        if (CONFIG.cspNonce) style.setAttribute('nonce', CONFIG.cspNonce);
        style.appendChild(document.createTextNode(css));
        (document.head || document.documentElement).appendChild(style);
    }

    function computeAutoTheme() {
        try {
            if (CONFIG.theme === 'light') return 'light';
            if (CONFIG.theme === 'dark') return 'dark';
            if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
        } catch (e) {}
        return 'light';
    }

    function applyTheme(barEl) {
        var t = computeAutoTheme();
        var c = (t === 'dark') ? CONFIG.colors.dark : CONFIG.colors.light;

        barEl.style.background = c.bg;
        barEl.style.color = c.text;

        var primaries = barEl.querySelectorAll('.cd-primary');
        for (var k = 0; k < primaries.length; k++) {
            primaries[k].style.background = c.primaryBg;
            primaries[k].style.color = c.primaryText;
        }

        var ghosts = barEl.querySelectorAll('.cd-ghost');
        for (var i = 0; i < ghosts.length; i++) {
            ghosts[i].style.borderColor = c.ghostBorder;
            ghosts[i].style.color = c.ghostText;
            ghosts[i].onmouseenter = function () { this.style.background = (t === 'dark' ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.05)'); };
            ghosts[i].onmouseleave = function () { this.style.background = 'transparent'; };
        }

        var links = barEl.querySelectorAll('.cd-link');
        for (var j = 0; j < links.length; j++) {
            links[j].style.color = c.linkText;
        }
    }

    // ============================================================
    // UI
    // ============================================================
    var rootEl = null;

    function buildUI() {
        var existing = document.getElementById(ROOT_ID);
        if (existing) return existing;

        injectStyleOnce();

        rootEl = document.createElement('div');
        rootEl.id = ROOT_ID;
        if (CONFIG.position === 'center') rootEl.className = 'cd-center';

        var wrap = document.createElement('div');
        wrap.className = 'cd-wrap';

        var bar = document.createElement('div');
        bar.className = 'cd-bar';

        var msg = document.createElement('div');
        msg.className = 'cd-msg';
        msg.textContent = CONFIG.texts.message;

        var actions = document.createElement('div');
        actions.className = 'cd-actions';

        var btnAccept = document.createElement('button');
        btnAccept.type = 'button';
        btnAccept.className = 'cd-btn cd-primary';
        btnAccept.textContent = CONFIG.texts.accept;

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
            btnDetails.target = '_blank';
            btnDetails.rel = 'noopener noreferrer';
            actions.appendChild(btnDetails);
        }

        actions.appendChild(btnReject);

        bar.appendChild(msg);
        bar.appendChild(actions);
        wrap.appendChild(bar);
        rootEl.appendChild(wrap);

        applyTheme(bar);

        (document.body || document.documentElement).appendChild(rootEl);

        btnAccept.addEventListener('click', function () {
            setConsent('granted');
        });

        btnReject.addEventListener('click', function () {
            setConsent('denied');
        });

        // theme sync (auto)
        if (CONFIG.theme === 'auto' && window.matchMedia) {
            try {
                var mql = window.matchMedia('(prefers-color-scheme: dark)');
                var handler = function () { applyTheme(bar); };
                if (mql.addEventListener) mql.addEventListener('change', handler);
                else if (mql.addListener) mql.addListener(handler);
            } catch (e) {}
        }

        return rootEl;
    }

    function showUI() {
        var el = buildUI();
        el.style.display = '';
    }

    function hideUI() {
        var el = document.getElementById(ROOT_ID);
        if (el) el.style.display = 'none';
    }

    // ============================================================
    // Public API / Control
    // ============================================================
    function setConsent(status) {
        storageSet(status);
        hideUI();
        applyConsent(status);
    }

    function init() {
        // Public API
        window.ConsentDock = window.ConsentDock || {};
        window.ConsentDock.open = function () { showUI(); };
        window.ConsentDock.reset = function () { storageClear(); showUI(); ensureDefaultDeniedOnce(); };
        window.ConsentDock.getState = function () {
            var s = storageGet();
            return s ? s.status : 'unknown';
        };

        // Expose low-level hooks (optional)
        window.ConsentDock._gtag = gtag;

        var saved = storageGet();

        if (saved && (saved.status === 'granted' || saved.status === 'denied')) {
            hideUI();
            applyConsent(saved.status);
            return;
        }

        // unknown: default denied early, then show
        ensureDefaultDeniedOnce();
        showUI();
    }

    // DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})(window, document);
