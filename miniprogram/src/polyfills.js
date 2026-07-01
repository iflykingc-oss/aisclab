/**
 * DOM / Web API polyfills for WeChat Mini-Program runtime.
 *
 * IMPORTANT: Uses function/prototype syntax (NOT class syntax) for maximum
 * compatibility with WeChat's JS engine.
 *
 * This file must have NO import statements so it is evaluated
 * synchronously and unconditionally before any ESM module code.
 * It is imported as the very first statement in main.js so that
 * Vite/Rollup hoists the side-effect before every other import.
 */

/* ── EventTarget ─────────────────────────────────────────────────────────── */
if (typeof globalThis.EventTarget === 'undefined') {
  function EventTargetPolyfill() { this._listeners = {}; }
  EventTargetPolyfill.prototype.addEventListener = function(type, cb) {
    (this._listeners[type] = this._listeners[type] || []).push(cb);
  };
  EventTargetPolyfill.prototype.removeEventListener = function(type, cb) {
    this._listeners[type] = (this._listeners[type] || []).filter(function(l) { return l !== cb; });
  };
  EventTargetPolyfill.prototype.dispatchEvent = function(event) {
    (this._listeners[event.type] || []).forEach(function(cb) { cb(event); });
    return true;
  };
  globalThis.EventTarget = EventTargetPolyfill;
}

/* ── Event ────────────────────────────────────────────────────────────────── */
if (typeof globalThis.Event === 'undefined') {
  function EventPolyfill(type, opts) {
    this.type = type;
    this.bubbles = !!(opts && opts.bubbles);
    this.cancelable = !!(opts && opts.cancelable);
  }
  globalThis.Event = EventPolyfill;
}

/* ── Node ─────────────────────────────────────────────────────────────────── */
if (typeof globalThis.Node === 'undefined') {
  function NodePolyfill() { this.childNodes = []; this.parentNode = null; }
  NodePolyfill.prototype.appendChild = function(child) { this.childNodes.push(child); return child; };
  NodePolyfill.prototype.removeChild = function(child) {
    this.childNodes = this.childNodes.filter(function(c) { return c !== child; });
    return child;
  };
  NodePolyfill.ELEMENT_NODE = 1;
  NodePolyfill.TEXT_NODE = 3;
  NodePolyfill.COMMENT_NODE = 8;
  NodePolyfill.DOCUMENT_NODE = 9;
  globalThis.Node = NodePolyfill;
}

/* ── Element ──────────────────────────────────────────────────────────────── */
if (typeof globalThis.Element === 'undefined') {
  function ElementPolyfill() {
    globalThis.Node.call(this);
    this.tagName = '';
    this.attributes = {};
    this.style = {};
    var _cls = [];
    this.classList = {
      _cls: _cls,
      add: function(c) { if (_cls.indexOf(c) === -1) _cls.push(c); },
      remove: function(c) { _cls.splice(_cls.indexOf(c), 1); },
      contains: function(c) { return _cls.indexOf(c) !== -1; },
      toggle: function(c) { this.contains(c) ? this.remove(c) : this.add(c); }
    };
    this.children = [];
  }
  ElementPolyfill.prototype = Object.create(globalThis.Node.prototype);
  ElementPolyfill.prototype.constructor = ElementPolyfill;
  ElementPolyfill.prototype.setAttribute = function(n, v) { this.attributes[n] = v; };
  ElementPolyfill.prototype.getAttribute = function(n) { return this.attributes[n] !== undefined ? this.attributes[n] : null; };
  ElementPolyfill.prototype.removeAttribute = function(n) { delete this.attributes[n]; };
  ElementPolyfill.prototype.hasAttribute = function(n) { return Object.prototype.hasOwnProperty.call(this.attributes, n); };
  ElementPolyfill.prototype.addEventListener = function() {};
  ElementPolyfill.prototype.removeEventListener = function() {};
  ElementPolyfill.prototype.dispatchEvent = function() { return true; };
  ElementPolyfill.prototype.getBoundingClientRect = function() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; };
  globalThis.Element = ElementPolyfill;
}

/* ── Document ─────────────────────────────────────────────────────────────── */
if (typeof globalThis.Document === 'undefined') {
  function DocumentPolyfill() {
    globalThis.Node.call(this);
    this.body = new globalThis.Element();
    this.head = new globalThis.Element();
  }
  DocumentPolyfill.prototype = Object.create(globalThis.Node.prototype);
  DocumentPolyfill.prototype.constructor = DocumentPolyfill;
  DocumentPolyfill.prototype.createElement = function(tag) {
    var el = new globalThis.Element();
    el.tagName = tag.toUpperCase();
    return el;
  };
  DocumentPolyfill.prototype.createElementNS = function(_ns, tag) { return this.createElement(tag); };
  DocumentPolyfill.prototype.createTextNode = function(text) { return { nodeType: 3, textContent: text, data: text }; };
  DocumentPolyfill.prototype.createComment = function(data) { return { nodeType: 8, data: data }; };
  DocumentPolyfill.prototype.querySelector = function() { return null; };
  DocumentPolyfill.prototype.querySelectorAll = function() { return []; };
  DocumentPolyfill.prototype.getElementById = function() { return null; };
  DocumentPolyfill.prototype.getElementsByTagName = function() { return []; };
  DocumentPolyfill.prototype.addEventListener = function() {};
  DocumentPolyfill.prototype.removeEventListener = function() {};
  globalThis.Document = DocumentPolyfill;
  try { globalThis.document = new globalThis.Document(); } catch(e) { /* DevTools: document may be read-only getter */ }
}

/* ── window ───────────────────────────────────────────────────────────────── */
if (typeof globalThis.window === 'undefined') {
  globalThis.window = globalThis;
}

/* ── rAF / cAF ───────────────────────────────────────────────────────────── */
if (typeof globalThis.requestAnimationFrame === 'undefined') {
  globalThis.requestAnimationFrame = function(cb) { return setTimeout(cb, 16); };
}
if (typeof globalThis.cancelAnimationFrame === 'undefined') {
  globalThis.cancelAnimationFrame = function(id) { return clearTimeout(id); };
}

/* ── navigator ────────────────────────────────────────────────────────────── */
if (typeof globalThis.navigator === 'undefined') {
  globalThis.navigator = {
    userAgent: 'MiniProgram/WeChat',
    platform: 'Win32',
    language: 'zh-CN',
    onLine: true
  };
}

/* ── location ─────────────────────────────────────────────────────────────── */
if (typeof globalThis.location === 'undefined') {
  globalThis.location = {
    href: 'https://miniprogram/',
    hostname: 'miniprogram',
    pathname: '/',
    search: '',
    hash: ''
  };
}

/* ── CSS ──────────────────────────────────────────────────────────────────── */
if (typeof globalThis.CSS === 'undefined') {
  globalThis.CSS = { supports: function() { return false; } };
}

/* ── CSSStyleDeclaration ──────────────────────────────────────────────────── */
if (typeof globalThis.CSSStyleDeclaration === 'undefined') {
  globalThis.CSSStyleDeclaration = function() {};
}

/* ── MutationObserver stub ────────────────────────────────────────────────── */
if (typeof globalThis.MutationObserver === 'undefined') {
  function MutationObserverPolyfill() {}
  MutationObserverPolyfill.prototype.observe = function() {};
  MutationObserverPolyfill.prototype.disconnect = function() {};
  MutationObserverPolyfill.prototype.takeRecords = function() { return []; };
  globalThis.MutationObserver = MutationObserverPolyfill;
}

/* ── CustomEvent ──────────────────────────────────────────────────────────── */
if (typeof globalThis.CustomEvent === 'undefined') {
  function CustomEventPolyfill(type, init) {
    init = init || {};
    this.type = type;
    this.detail = init.detail !== undefined ? init.detail : null;
    this.bubbles = init.bubbles !== undefined ? init.bubbles : false;
    this.cancelable = init.cancelable !== undefined ? init.cancelable : false;
  }
  globalThis.CustomEvent = CustomEventPolyfill;
}
