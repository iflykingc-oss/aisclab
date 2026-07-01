import { defineStore } from "pinia"
import { store } from "@/store"
import {
  removeBackground,
  upscaleImage,
  pollTaskStatus,
  listTasks,
  listPrompts,
  createPrompt,
  updatePrompt,
  deletePrompt,
  toggleFavorite,
  sharePrompt
} from "@/api/ai-toolbox"

export type TaskStatus = "queued" | "processing" | "completed" | "failed" | "retrying"
export type TaskType = "remove_bg" | "upscale"

export interface AiTask {
  _id: string
  type: TaskType
  status: TaskStatus
  input: { imageUrl: string; scale?: number; bgColor?: string }
  output: { resultUrl?: string; scale?: number; bgColor?: string } | null
  error?: string
  retryCount: number
  createdAt: number
  updatedAt: number
}

export interface PromptTemplate {
  _id: string
  title: string
  content: string
  category: string
  tags: string[]
  isPublic: boolean
  isFavorite: boolean
  userId: string
  username: string
  useCount: number
  createdAt: number
  updatedAt: number
}

export interface ToolboxState {
  tasks: AiTask[]
  taskTotal: number
  prompts: PromptTemplate[]
  promptTotal: number
  currentTask: AiTask | null
  loading: boolean
  taskPage: number
  promptPage: number
  promptCategory: string
  promptKeyword: string
  pollingTimers: Record<string, ReturnType<typeof setInterval>>
}

export const useAiToolboxStore = defineStore("ai-toolbox", {
  state: (): ToolboxState => ({
    tasks: [],
    taskTotal: 0,
    prompts: [],
    promptTotal: 0,
    currentTask: null,
    loading: false,
    taskPage: 1,
    promptPage: 1,
    promptCategory: "",
    promptKeyword: "",
    pollingTimers: {}
  }),

  getters: {
    processingTasks: (state): AiTask[] =>
      state.tasks.filter(t => t.status === "processing" || t.status === "queued" || t.status === "retrying"),

    completedTasks: (state): AiTask[] =>
      state.tasks.filter(t => t.status === "completed"),

    failedTasks: (state): AiTask[] =>
      state.tasks.filter(t => t.status === "failed"),

    favoritePrompts: (state): PromptTemplate[] =>
      state.prompts.filter(p => p.isFavorite),

    publicPrompts: (state): PromptTemplate[] =>
      state.prompts.filter(p => p.isPublic),

    categories(): string[] {
      const cats = new Set(this.prompts.map(p => p.category))
      return Array.from(cats)
    }
  },

  actions: {
    async fetchRemoveBg(imageUrl: string, bgColor?: string) {
      this.loading = true
      try {
        const res: any = await removeBackground({ imageUrl, bgColor })
        if (res?.code === 0 && res?.data?.taskId) {
          const task: AiTask = {
            _id: res.data.taskId,
            type: "remove_bg",
            status: res.data.status || "processing",
            input: { imageUrl, bgColor },
            output: res.data.resultUrl ? { resultUrl: res.data.resultUrl, bgColor } : null,
            retryCount: 0,
            createdAt: Date.now(),
            updatedAt: Date.now()
          }
          this.tasks.unshift(task)
          this.currentTask = task

          if (task.status === "processing") {
            this.startPolling(task._id)
          }
          return task
        }
        return null
      } finally {
        this.loading = false
      }
    },

    async fetchUpscale(imageUrl: string, scale: 2 | 4 = 2) {
      this.loading = true
      try {
        const res: any = await upscaleImage({ imageUrl, scale })
        if (res?.code === 0 && res?.data?.taskId) {
          const task: AiTask = {
            _id: res.data.taskId,
            type: "upscale",
            status: res.data.status || "processing",
            input: { imageUrl, scale },
            output: res.data.resultUrl ? { resultUrl: res.data.resultUrl, scale } : null,
            retryCount: 0,
            createdAt: Date.now(),
            updatedAt: Date.now()
          }
          this.tasks.unshift(task)
          this.currentTask = task

          if (task.status === "processing") {
            this.startPolling(task._id)
          }
          return task
        }
        return null
      } finally {
        this.loading = false
      }
    },

    startPolling(taskId: string) {
      if (this.pollingTimers[taskId]) return

      this.pollingTimers[taskId] = setInterval(async () => {
        try {
          const res: any = await pollTaskStatus({ taskId })
          if (res?.code === 0) {
            const idx = this.tasks.findIndex(t => t._id === taskId)
            if (idx !== -1) {
              this.tasks[idx] = { ...this.tasks[idx], ...res.data }
              if (this.currentTask?._id === taskId) {
                this.currentTask = this.tasks[idx]
              }
            }

            if (res.data.status === "completed" || res.data.status === "failed") {
              this.stopPolling(taskId)
            }
          }
        } catch {
          this.stopPolling(taskId)
        }
      }, 2000)
    },

    stopPolling(taskId: string) {
      if (this.pollingTimers[taskId]) {
        clearInterval(this.pollingTimers[taskId])
        delete this.pollingTimers[taskId]
      }
    },

    stopAllPolling() {
      Object.keys(this.pollingTimers).forEach(id => this.stopPolling(id))
    },

    async fetchTasks(params?: { page?: number; status?: string; type?: string }) {
      this.loading = true
      try {
        const res: any = await listTasks({
          page: params?.page || this.taskPage,
          pageSize: 20,
          status: params?.status,
          type: params?.type
        })
        if (res?.code === 0) {
          this.tasks = res.data.list || []
          this.taskTotal = res.data.total || 0
          this.taskPage = res.data.page || 1
        }
      } finally {
        this.loading = false
      }
    },

    async fetchPrompts(params?: { page?: number; category?: string; keyword?: string; onlyFavorites?: boolean; onlyMine?: boolean }) {
      this.loading = true
      try {
        const res: any = await listPrompts({
          page: params?.page || this.promptPage,
          pageSize: 20,
          category: params?.category || this.promptCategory || undefined,
          keyword: params?.keyword || this.promptKeyword || undefined,
          onlyFavorites: params?.onlyFavorites,
          onlyMine: params?.onlyMine
        })
        if (res?.code === 0) {
          this.prompts = res.data.list || []
          this.promptTotal = res.data.total || 0
          this.promptPage = res.data.page || 1
        }
      } finally {
        this.loading = false
      }
    },

    async addPrompt(data: { title: string; content: string; category?: string; tags?: string[]; isPublic?: boolean }) {
      const res: any = await createPrompt(data)
      if (res?.code === 0) {
        this.prompts.unshift(res.data)
        this.promptTotal++
        return res.data
      }
      return null
    },

    async editPrompt(data: { id: string; title?: string; content?: string; category?: string; tags?: string[]; isPublic?: boolean }) {
      const res: any = await updatePrompt(data)
      if (res?.code === 0) {
        const idx = this.prompts.findIndex(p => p._id === data.id)
        if (idx !== -1) {
          this.prompts[idx] = { ...this.prompts[idx], ...res.data }
        }
        return res.data
      }
      return null
    },

    async removePrompt(id: string) {
      const res: any = await deletePrompt({ id })
      if (res?.code === 0) {
        this.prompts = this.prompts.filter(p => p._id !== id)
        this.promptTotal--
        return true
      }
      return false
    },

    async togglePromptFavorite(id: string) {
      const res: any = await toggleFavorite({ id })
      if (res?.code === 0) {
        const idx = this.prompts.findIndex(p => p._id === id)
        if (idx !== -1) {
          this.prompts[idx].isFavorite = res.data.isFavorite
        }
        return res.data.isFavorite
      }
      return null
    },

    async sharePromptToTeam(id: string) {
      const res: any = await sharePrompt({ id })
      if (res?.code === 0) {
        const idx = this.prompts.findIndex(p => p._id === id)
        if (idx !== -1) {
          this.prompts[idx].isPublic = true
        }
        return true
      }
      return false
    }
  }
})

export function useAiToolboxStoreHook() {
  return useAiToolboxStore(store)
}
