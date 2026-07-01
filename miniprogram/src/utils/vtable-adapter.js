/**
 * VTable Mini-Program Adapter
 * 浣滅敤锛氬湪灏忕▼搴忕幆澧冧腑 Mock 娴忚鍣?API锛岄槻姝?VTable (vrender) 鍚姩宕╂簝銆? * 浣滆€咃細Hermes (鐩存帴缂栧啓)
 */
export function initVTableEnv() {
  if (typeof globalThis.window !== 'undefined') return; // 闃叉閲嶅鎵ц

  

  // 1. Mock Window
  globalThis.window = {
    devicePixelRatio: 2, // 寮哄埗 2 鍊嶅浘锛岄槻姝㈡ā绯?    innerWidth: 375,
    innerHeight: 800,
    navigator: {
      userAgent: 'MiniProgram/Mock',
      platform: 'MiniProgram'
    },
    requestAnimationFrame: (cb) => setTimeout(cb, 16), // 鐢?setTimeout 妯℃嫙甯у惊鐜?    cancelAnimationFrame: (id) => clearTimeout(id),
    addEventListener: () => {}, // 蹇界暐鍏ㄥ眬浜嬩欢鐩戝惉
    removeEventListener: () => {}
  };

  // 2. Mock Document (闃叉 VTable 灏濊瘯鎿嶄綔 DOM)
  globalThis.document = {
    documentElement: { style: {} },
    body: { style: {}, appendChild: () => {}, removeChild: () => {} },
    head: { appendChild: () => {} },
    createElement: () => ({ getContext: () => null, style: {} }),
    createElementNS: () => ({ style: {}, addEventListener: () => {} }),
    querySelector: () => null,
    querySelectorAll: () => []
  };

  // 3. 鎷︽埅鍙兘鐨?DOM 鎿嶄綔
  if (!globalThis.HTMLElement) {
    globalThis.HTMLElement = class {};
  }
  
  
}
