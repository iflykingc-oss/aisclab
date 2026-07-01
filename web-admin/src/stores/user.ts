import { defineStore } from "pinia";
import { login as apiLogin, getUserInfo as apiGetUserInfo } from "@/api/auth";
import { store } from "@/store";

export interface UserInfo {
  id: string;
  username: string;
  role: "boss" | "employee" | "admin" | "shop_admin";
  shop_id: string;
  [key: string]: any;
}

interface UserState {
  token: string;
  userInfo: UserInfo | null;
  roles: string[];
}

export const useUserStore = defineStore("user", {
  state: (): UserState => ({
    token: localStorage.getItem("token") || "",
    userInfo: null,
    roles: []
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    isBoss: (state) => state.userInfo?.role === "boss",
    isAdmin: (state) => state.userInfo?.role === "admin",
    isShopAdmin: (state) => state.userInfo?.role === "shop_admin",
    shopId: (state) => state.userInfo?.shop_id || ""
  },

  actions: {
    setToken(token: string) {
      this.token = token;
      try {
        if (token) {
          localStorage.setItem("token", token);
        } else {
          localStorage.removeItem("token");
        }
      } catch {
        // localStorage may be unavailable
      }
    },

    async login(username: string, password: string) {
      const result = await apiLogin(username, password);
      if (result.code !== 0) {
        throw new Error(result.message || "登录失败");
      }
      const { accessToken, roles, username: uname } = result.data;
      this.setToken(accessToken);
      this.roles = roles ?? [];
      this.userInfo = {
        id: "",
        username: uname,
        role: (roles?.[0] as UserInfo["role"]) || "employee",
        shop_id: ""
      };
      return result;
    },

    async logout() {
      this.token = "";
      this.userInfo = null;
      this.roles = [];
      try {
        localStorage.removeItem("token");
      } catch {
        // ignore
      }
    },

    async getUserInfo() {
      if (!this.userInfo?.username) return null;
      try {
        const info = await apiGetUserInfo(this.userInfo.username);
        if (info) {
          this.userInfo = {
            id: info.username,
            username: info.username,
            role: info.role as UserInfo["role"],
            shop_id: info.shop_id || ""
          };
          this.roles = [info.role];
        }
        return this.userInfo;
      } catch {
        return this.userInfo;
      }
    }
  }
});

export function useUserStoreLocal() {
  return useUserStore(store);
}

export function useUserStoreHook() {
  return useUserStore(store);
}
