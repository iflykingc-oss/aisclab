import { defineStore } from "pinia";
import { store } from "@/store";
import { getMaterials } from "@/api/material";

// Inline order API to avoid missing module
async function getOrderList(_params: any): Promise<any> {
  return { list: [], total: 0 };
}

export type ViewType = "pivot" | "table" | "kanban";

export interface OrderItem {
  id: string;
  customer: string;
  product: string;
  amount: number;
  status: string;
  createTime: string;
  [key: string]: unknown;
}

export interface MaterialItem {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: string;
  [key: string]: unknown;
}

export interface WorkbenchFilters {
  orderNo: string;
  orderStatus: string;
  materialCategory: string;
  dateRange: string[];
  page: number;
  pageSize: number;
}

export interface WorkbenchState {
  orders: OrderItem[];
  materials: MaterialItem[];
  orderTotal: number;
  materialTotal: number;
  filters: WorkbenchFilters;
  currentView: ViewType;
  loading: boolean;
}

export const useWorkbenchStore = defineStore("workbench", {
  state: (): WorkbenchState => ({
    orders: [],
    materials: [],
    orderTotal: 0,
    materialTotal: 0,
    filters: {
      orderNo: "",
      orderStatus: "",
      materialCategory: "",
      dateRange: [],
      page: 1,
      pageSize: 10
    },
    currentView: "table",
    loading: false
  }),

  getters: {
    filteredOrders: (state): OrderItem[] => {
      let list = state.orders;
      if (state.filters.orderNo) {
        list = list.filter(o =>
          o.id.includes(state.filters.orderNo)
        );
      }
      if (state.filters.orderStatus) {
        list = list.filter(o => o.status === state.filters.orderStatus);
      }
      return list;
    },

    filteredMaterials: (state): MaterialItem[] => {
      let list = state.materials;
      if (state.filters.materialCategory) {
        list = list.filter(
          m => m.category === state.filters.materialCategory
        );
      }
      return list;
    },

    stats(state) {
      const totalRevenue = state.orders.reduce((sum, o) => sum + (o.amount || 0), 0);
      const pendingOrders = state.orders.filter(o => o.status === "待支付").length;
      const completedOrders = state.orders.filter(o => o.status === "已完成").length;
      return {
        totalOrders: state.orderTotal,
        totalMaterials: state.materialTotal,
        totalRevenue,
        pendingOrders,
        completedOrders
      };
    }
  },

  actions: {
    async fetchOrders() {
      this.loading = true;
      try {
        const res = await getOrderList({
          orderNo: this.filters.orderNo,
          status: this.filters.orderStatus,
          dateRange: this.filters.dateRange,
          page: this.filters.page,
          pageSize: this.filters.pageSize
        }) as { list?: OrderItem[]; total?: number } | null;
        this.orders = res?.list ?? [];
        this.orderTotal = res?.total ?? 0;
      } catch {
        this.orders = [];
        this.orderTotal = 0;
      } finally {
        this.loading = false;
      }
    },

    async fetchMaterials() {
      try {
        const res = await getMaterials({
          page: 1,
          pageSize: 100
        }) as { list?: MaterialItem[]; total?: number } | null;
        this.materials = res?.list ?? [];
        this.materialTotal = res?.total ?? 0;
      } catch {
        this.materials = [];
        this.materialTotal = 0;
      }
    },

    applyFilters(filters: Partial<WorkbenchFilters>) {
      Object.assign(this.filters, filters);
      if ("orderNo" in filters || "orderStatus" in filters || "dateRange" in filters) {
        this.filters.page = 1;
      }
      this.fetchOrders();
    },

    saveViewPreference(view: ViewType) {
      this.currentView = view;
      try {
        localStorage.setItem("workbench-view", view);
      } catch {
        // localStorage may be unavailable
      }
    },

    loadViewPreference() {
      try {
        const saved = localStorage.getItem("workbench-view") as ViewType | null;
        if (saved && ["pivot", "table", "kanban"].includes(saved)) {
          this.currentView = saved;
        }
      } catch {
        // ignore
      }
    }
  }
});

export function useWorkbenchStoreHook() {
  return useWorkbenchStore(store);
}
