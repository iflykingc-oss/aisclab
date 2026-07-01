import { defineStore } from "pinia";
import { store } from "@/store";

interface PendingUploadState {
  files: File[];
  source: string;
}

export const usePendingUploadStore = defineStore("pending-upload", {
  state: (): PendingUploadState => ({
    files: [],
    source: ""
  }),

  actions: {
    setFiles(files: File[], source: string) {
      this.files = files;
      this.source = source;
    },
    clearFiles() {
      this.files = [];
      this.source = "";
    }
  }
});

export function usePendingUploadStoreHook() {
  return usePendingUploadStore(store);
}
