/**
// ===== EventTarget polyfill (MUST run at module load time, before VTable imports) =====
if (typeof globalThis.EventTarget === 'undefined') {
  globalThis.EventTarget = class EventTarget {
    constructor() { this._listeners = Object.create(null) }
    addEventListener(type, listener) {
      if (!this._listeners[type]) this._listeners[type] = []
      this._listeners[type].push(listener)
    }
    removeEventListener(type, listener) {
      if (this._listeners[type]) {
        this._listeners[type] = this._listeners[type].filter(l => l !== listener)
      }
    }
    dispatchEvent(event) {
      const list = this._listeners[event && event.type]
      if (list) { for (let i = 0; i < list.length; i++) { try { list[i](event) } catch(e) { console.error(e) } } }
      return true
    }
  }
}
if (typeof globalThis.Event === 'undefined') {
  globalThis.Event = class Event {
    constructor(type, opts = {}) { this.type = type; this.bubbles = !!opts.bubbles; this.cancelable = !!opts.cancelable }
  }
}
// ===== End polyfill ===== * vtable-mp-adapter.js
 * Mini Program environment bridge for @visactor/vtable (vrender).
 *
 * VTable/vrender depends on browser globals (window, document,
 * requestAnimationFrame, HTMLElement, etc.).  In a WeChat Mini Program
 * none of these exist.  This module injects the minimum viable shims
 * BEFORE the first import of VTable so the library initialises without
 * crashing, then exposes helpers for wiring a real wx Canvas node into
 * a VTable instance.
 *
 * Usage
 * -----
 *   import { initVTableEnv, mountVTable } from '@/utils/vtable-mp-adapter'
 *
 *   // call once at app startup (or before any VTable import)
 *   initVTableEnv()
 *
 *   // inside onMounted / onReady, after canvas node is ready:
 *   const table = await mountVTable(canvasNode, options)
 */

// ─── 1. Internal state ────────────────────────────────────────────────────────

let _initialised = false

// ─── 2. Environment shims ─────────────────────────────────────────────────────

/**
 * Inject browser-like globals into globalThis so that vrender / VTable can
 * import and initialise without throwing ReferenceError.
 *
 * Safe to call multiple times – subsequent calls are no-ops.
 */
export function initVTableEnv() {
  if (_initialised) return
  _initialised = true

  

  // ── window ──────────────────────────────────────────────────────────────────
  if (typeof globalThis.window === 'undefined') {
    globalThis.window = {
      devicePixelRatio: 2,          // WeChat default hi-dpi
      innerWidth: 375,
      innerHeight: 812,
      screen: { width: 375, height: 812 },
      navigator: {
        userAgent: 'MiniProgram/wx',
        platform: 'MiniProgram',
        language: 'zh-CN',
      },
      location: { href: '', protocol: 'https:' },
      // rAF – backed by setTimeout so rendering ticks still occur
      requestAnimationFrame:  (cb) => setTimeout(cb, 16),
      cancelAnimationFrame:   (id) => clearTimeout(id),
      // Passive event listeners – vrender registers these on window
      addEventListener:    () => {},
      removeEventListener: () => {},
      // Style/resize observers – stub them out
      ResizeObserver: class {
        observe()   {}
        unobserve() {}
        disconnect(){}
      },
      MutationObserver: class {
        observe()   {}
        disconnect(){}
      },
      // Misc browser APIs vrender may probe
      getComputedStyle: () => ({ getPropertyValue: () => '' }),
      performance: {
        now: () => Date.now(),
        mark: () => {},
        measure: () => {},
      },
    }
    // Make globalThis self-referential like a real browser window
    globalThis.window.window = globalThis.window
  }

  // ── document ─────────────────────────────────────────────────────────────────
  if (typeof globalThis.document === 'undefined') {
    /**
     * createElement returns a minimal element stub.
     * The canvas variant returns a node whose getContext() reports null so
     * vrender knows it must use an injected context rather than creating one.
     */
    const makeElement = (tag = 'div') => ({
      tagName:         tag.toUpperCase(),
      style:           {},
      dataset:         {},
      children:        [],
      childNodes:      [],
      parentNode:      null,
      ownerDocument:   null,       // filled below
      setAttribute:    () => {},
      getAttribute:    () => null,
      removeAttribute: () => {},
      addEventListener:    () => {},
      removeEventListener: () => {},
      appendChild:  (child) => { child && (child.parentNode = makeElement._doc); return child },
      removeChild:  () => {},
      insertBefore: (n) => n,
      cloneNode:    () => makeElement(tag),
      getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 }),
      getContext:   () => null,    // canvas stub – real ctx injected later
      width:  300,
      height: 150,
    })

    const doc = {
      documentElement: { style: {}, lang: 'zh', clientWidth: 375, clientHeight: 812 },
      body: Object.assign(makeElement('body'), {
        appendChild:  (c) => c,
        removeChild:  () => {},
        style:        {},
        clientWidth:  375,
        clientHeight: 812,
      }),
      head:              Object.assign(makeElement('head'), { appendChild: () => {} }),
      readyState:        'complete',
      compatMode:        'CSS1Compat',
      createElement:     (tag) => { const el = makeElement(tag); el.ownerDocument = doc; return el },
      createElementNS:   (_ns, tag) => { const el = makeElement(tag); el.ownerDocument = doc; return el },
      createTextNode:    (t) => ({ nodeType: 3, textContent: t }),
      createDocumentFragment: () => makeElement('fragment'),
      querySelector:     () => null,
      querySelectorAll:  () => [],
      getElementById:    () => null,
      getElementsByTagName:   () => [],
      getElementsByClassName: () => [],
      addEventListener:    () => {},
      removeEventListener: () => {},
    }
    makeElement._doc = doc
    globalThis.document = doc
  }

  // ── HTMLElement / Node stubs ──────────────────────────────────────────────────
  if (typeof globalThis.HTMLElement === 'undefined') {
    globalThis.HTMLElement = class HTMLElement {}
  }
  if (typeof globalThis.HTMLCanvasElement === 'undefined') {
    globalThis.HTMLCanvasElement = class HTMLCanvasElement {}
  }
  // Commented out – re-declaring Node causes SyntaxError in WeChat Mini Program env
  // if (typeof globalThis.Node === 'undefined') {
  //   globalThis.Node = class Node {}
  // }
  if (typeof globalThis.Event === 'undefined') {
    globalThis.Event = class Event { constructor(t) { this.type = t } }
  }

  // ── CSS / style stubs (vrender probes these at module load) ─────────────────
  if (typeof globalThis.CSS === 'undefined') {
    globalThis.CSS = { supports: () => false }
  }
  if (typeof globalThis.CSSStyleDeclaration === 'undefined') {
    globalThis.CSSStyleDeclaration = class {}
  }

  // ── requestAnimationFrame at global scope ────────────────────────────────────
  if (typeof globalThis.requestAnimationFrame === 'undefined') {
    globalThis.requestAnimationFrame  = (cb) => setTimeout(cb, 16)
    globalThis.cancelAnimationFrame   = (id) => clearTimeout(id)
  }

  // ── navigator ────────────────────────────────────────────────────────────────
  if (typeof globalThis.navigator === 'undefined') {
    globalThis.navigator = globalThis.window.navigator
  }

  
}

// ─── 3. Canvas bridge helpers ─────────────────────────────────────────────────

/**
 * Query a <canvas> node inside a uni-app component and return a Promise that
 * resolves to { canvas, ctx, width, height, dpr }.
 *
 * @param {string}       canvasId  – value of the `id` attribute on <canvas>
 * @param {object}       component – `this` (Options API) or ComponentInternalInstance (Composition)
 * @returns {Promise<{canvas, ctx, width, height, dpr}>}
 */
export function queryCanvas(canvasId, component) {
  return new Promise((resolve, reject) => {
    const dpr = (globalThis.wx && wx.getWindowInfo
      ? wx.getWindowInfo().pixelRatio
      : 2) || 2

    uni
      .createSelectorQuery()
      .in(component)
      .select(`#${canvasId}`)
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          return reject(new Error(`[vtable-mp-adapter] Canvas node #${canvasId} not found`))
        }
        const { node: canvas, width, height } = res[0]
        // Resize the backing store to the physical pixel size
        canvas.width  = Math.round(width  * dpr)
        canvas.height = Math.round(height * dpr)
        const ctx = canvas.getContext('2d')
        resolve({ canvas, ctx, width, height, dpr })
      })
  })
}

/**
 * Patch the VTable ListTable options so that vrender uses the real wx Canvas
 * context instead of trying to create a DOM element.
 *
 * Injects `canvas` and `context` into the container shim that VTable expects.
 *
 * @param {object} canvasInfo  – result from queryCanvas()
 * @param {object} vtableOpts  – plain options object (mutated in-place and returned)
 * @returns {object} patched options
 */
export function patchOptionsWithCanvas(canvasInfo, vtableOpts) {
  const { canvas, ctx, width, height, dpr } = canvasInfo

  // VTable uses `container` as the DOM element to mount into.
  // We replace it with a minimal shim that hands off the real wx context.
  vtableOpts.canvas  = canvas   // vrender picks this up when present
  vtableOpts.context = ctx      // fallback direct ctx injection
  vtableOpts.width   = width
  vtableOpts.height  = height
  vtableOpts.dpr     = dpr

  return vtableOpts
}

/**
 * High-level convenience: initialise the environment, query the canvas, and
 * return the patched options ready to pass to `new ListTable(opts)`.
 *
 * @param {string} canvasId
 * @param {object} component
 * @param {object} baseOptions  – VTable options (columns, records, etc.)
 * @returns {Promise<object>}   – merged, patched options object
 */
export async function buildVTableOptions(canvasId, component, baseOptions) {
  initVTableEnv()
  const canvasInfo = await queryCanvas(canvasId, component)
  return patchOptionsWithCanvas(canvasInfo, { ...baseOptions })
}

/**
 * Destroy a VTable instance safely (tolerates null / already-destroyed).
 *
 * @param {object|null} tableInstance
 */
export function destroyTable(tableInstance) {
  if (!tableInstance) return
  try {
    tableInstance.release ? tableInstance.release() : tableInstance.destroy?.()
  } catch (e) {
    console.warn('[vtable-mp-adapter] destroy error (ignored):', e)
  }
}
