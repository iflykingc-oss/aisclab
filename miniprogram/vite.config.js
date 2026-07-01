import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// Web API polyfills to inject at the VERY TOP of vendor.js
// These must run BEFORE any VTable/vrender module code evaluates.
const POLYFILL_BANNER = [
  '(function(){',
  'if(typeof globalThis.EventTarget==="undefined"){',
  'globalThis.EventTarget=function(){this._l={}};',
  'globalThis.EventTarget.prototype.addEventListener=function(t,c){(this._l[t]=this._l[t]||[]).push(c)};',
  'globalThis.EventTarget.prototype.removeEventListener=function(t,c){this._l[t]=(this._l[t]||[]).filter(function(l){return l!==c})};',
  'globalThis.EventTarget.prototype.dispatchEvent=function(e){(this._l[e.type]||[]).forEach(function(c){c(e)});return true}',
  '}',
  'if(typeof globalThis.Event==="undefined"){globalThis.Event=function(t,o){this.type=t;this.bubbles=!!(o&&o.bubbles);this.cancelable=!!(o&&o.cancelable)}}',
  'if(typeof globalThis.Node==="undefined"){globalThis.Node=function(){this.childNodes=[];this.parentNode=null};globalThis.Node.ELEMENT_NODE=1;globalThis.Node.TEXT_NODE=3}',
  'if(typeof globalThis.Element==="undefined"){globalThis.Element=function(){this.tagName="";this.attributes={};this.style={}};globalThis.Element.prototype.setAttribute=function(n,v){this.attributes[n]=v};globalThis.Element.prototype.getAttribute=function(n){return this.attributes[n]||null}}',
  'if(typeof globalThis.document==="undefined"){globalThis.document={createElement:function(t){return{tagName:t.toUpperCase(),style:{},attributes:{},addEventListener:function(){},removeEventListener:function(){},getContext:function(){return null}}},querySelector:function(){return null},querySelectorAll:function(){return []},body:{style:{}},documentElement:{style:{}}}}',
  'if(typeof globalThis.window==="undefined"){globalThis.window=globalThis}',
  'if(typeof globalThis.requestAnimationFrame==="undefined"){globalThis.requestAnimationFrame=function(cb){return setTimeout(cb,16)};globalThis.cancelAnimationFrame=function(id){return clearTimeout(id)}}',
  'if(typeof globalThis.navigator==="undefined"){globalThis.navigator={userAgent:"MiniProgram/WeChat",platform:"Win32",language:"zh-CN"}}',
  'if(typeof globalThis.location==="undefined"){globalThis.location={href:"https://miniprogram/",hostname:"miniprogram",pathname:"/"}}',
  'if(typeof globalThis.CSS==="undefined"){globalThis.CSS={supports:function(){return false}}}',
  'if(typeof globalThis.MutationObserver==="undefined"){globalThis.MutationObserver=function(){this.observe=function(){};this.disconnect=function(){}}}',
  'if(typeof globalThis.CSSStyleDeclaration==="undefined"){globalThis.CSSStyleDeclaration=function(){}}',
  '})();',
].join('')

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    uni(),
  ],

  define: {
    'globalThis.process': JSON.stringify({ env: {} }),
  },

  resolve: {
    alias: {
      stream: 'stream-browserify',
    },
  },

  optimizeDeps: {
    include: ['xlsx', 'uview-plus'],
  },

  build: {
    rollupOptions: {
      output: {
        // Inject polyfill banner at the TOP of every generated JS chunk
        banner: POLYFILL_BANNER,
      },
      treeshake: {
        moduleSideEffects: (id) => {
          if (id.includes('polyfills')) return true
          return 'no-external'
        },
      },
      onwarn(warning, defaultHandler) {
        if (warning.code === 'EVAL' && warning.id && warning.id.includes('xlsx')) return
        if (warning.code === 'CIRCULAR_DEPENDENCY') return
        defaultHandler(warning)
      },
    },
  },
})
