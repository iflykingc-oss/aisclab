import { getPluginsList } from "./build/plugins";
import { include, exclude } from "./build/optimize";
import { type UserConfigExport, type ConfigEnv, loadEnv } from "vite";
import {
  root,
  alias,
  wrapperEnv,
  pathResolve,
  __APP_INFO__
} from "./build/utils";

export default async ({ mode }: ConfigEnv): Promise<UserConfigExport> => {
  const { VITE_CDN, VITE_PORT, VITE_COMPRESSION, VITE_PUBLIC_PATH } =
    wrapperEnv(loadEnv(mode, root));
  return {
    base: VITE_PUBLIC_PATH,
    root,
    resolve: {
      alias
    },
    // 服务端渲染
    server: {
      // 端口号
      port: VITE_PORT,
      host: "0.0.0.0",
      // 本地跨域代理 https://cn.vitejs.dev/config/server-options.html#server-proxy
      proxy: {
      '/tcb-api': {
        target: 'https://cloudbase-8gq37b77786d5313.ap-shanghai.tcb-api.tencentcloudapi.com',
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/tcb-api/, '')
      }
    },
      // 预热文件以提前转换和缓存结果，降低启动期间的初始页面加载时长并防止转换瀑布
      warmup: {
        clientFiles: ["./index.html", "./src/{views,components}/*"]
      }
    },
    plugins: await getPluginsList(VITE_CDN, VITE_COMPRESSION),
    // https://cn.vitejs.dev/config/dep-optimization-options.html#dep-optimization-options
    optimizeDeps: {
      include,
      exclude
    },
    build: {
      // https://cn.vitejs.dev/guide/build.html#browser-compatibility
      target: "es2015",
      sourcemap: false,
      // 消除打包大小超过500kb警告
      chunkSizeWarningLimit: 4000,
      rollupOptions: {
        input: {
          index: pathResolve("./index.html", import.meta.url)
        },
        // 静态资源分类打包
        output: {
          chunkFileNames: "static/js/[name]-[hash].js",
          entryFileNames: "static/js/[name]-[hash].js",
          assetFileNames: "static/[ext]/[name]-[hash].[ext]",
          // 手动分包，减少首屏加载体积
          manualChunks(id) {
            // Vue 运行时单独分包，避免被合并进 element-plus 导致 ref is not defined
            if (id.includes("node_modules/vue/") || id.includes("vue/dist/vue") || id.includes("vue@")) {
              return "vue";
            }
            // PDF 相关库懒加载，不打进主包
            if (
              id.includes("pdfjs-dist") ||
              id.includes("vue-pdf-embed")
            ) {
              return "pdf";
            }
            // Element Plus 单独分包
            if (id.includes("element-plus") || id.includes("element-plus/")) {
              return "element-plus";
            }
            // 图表库单独分包
            if (id.includes("echarts") || id.includes("zrender")) {
              return "echarts";
            }
            // 富文本编辑器单独分包
            if (
              id.includes("@wangeditor") ||
              id.includes("slate") ||
              id.includes("is-hotkey")
            ) {
              return "wangeditor";
            }
            // 视频播放器单独分包
            if (id.includes("xgplayer") || id.includes("wavesurfer")) {
              return "media-player";
            }
            // LogicFlow 图编辑单独分包
            if (id.includes("@logicflow")) {
              return "logicflow";
            }
            // deep-chat 单独分包
            if (id.includes("deep-chat")) {
              return "deep-chat";
            }
            // 代码编辑器单独分包
            if (id.includes("codemirror") || id.includes("cm6-adapter")) {
              return "codemirror";
            }
            // Markdown 编辑器单独分包
            if (id.includes("vditor")) {
              return "vditor";
            }
            // 表格库单独分包
            if (id.includes("vxe-table")) {
              return "vxe-table";
            }
            // 云开发 SDK 单独分包
            if (id.includes("@cloudbase")) {
              return "cloudbase";
            }
          }
        },
        checks: {
          pluginTimings: false,
          toleratedTransform: false
        }
      }
    },
    define: {
      __INTLIFY_PROD_DEVTOOLS__: false,
      __APP_INFO__: JSON.stringify(__APP_INFO__)
    }
  };
};
