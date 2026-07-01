import { useAuthStoreHook } from "@/store/modules/auth";
import type { Directive, DirectiveBinding } from "vue";

/**
 * v-perm-field 鎸囦护锛氭牴鎹瓧娈电骇鏉冮檺鎺у埗鍏冪礌鏄剧ず
 * 鐢ㄦ硶锛歷-perm-field="'material:cost_price'"
 * 濡傛灉鐢ㄦ埛娌℃湁璇ュ瓧娈电殑 view 鏉冮檺锛屽厓绱犱細琚Щ闄? */
export const permField: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding<string>) {
    const { value } = binding;
    if (value) {
      try {
        const authStore = useAuthStoreHook();
        if (!authStore.canViewField(value)) {
          el.parentNode?.removeChild(el);
        }
      } catch (_) {}
    } else {
      throw new Error(
        "[Directive: permField]: need field permission! Like v-perm-field=\"'material:cost_price'\""
      );
    }
  }
};
