import dayjs from "dayjs";
import { ref, reactive, onMounted, computed } from "vue";
import { message } from "@/utils/message";
import type { PaginationProps } from "@pureadmin/table";
import { storageLocal } from "@pureadmin/utils";
import { userKey, type DataInfo } from "@/utils/auth";
import {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
  updateUserRole,
  toggleUserStatus
} from "@/api/user";

import {
  ElTag,
  ElSwitch,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElSelect,
  ElOption,
  ElButton,
  ElSwitch as SwitchComponent,
  ElMessageBox
} from "element-plus";

export function useUser(_tableRef?: any) {
  const userInfo = storageLocal().getItem<DataInfo<number>>(userKey);
  const isBoss = computed(() => (userInfo?.roles ?? []).includes("boss"));

  const form = reactive({
    username: "",
    phone: "",
    status: ""
  });

  const formRef = ref();
  const loading = ref(false);
  const dialogVisible = ref(false);
  const dialogTitle = ref("新增");
  const dialogForm = ref({
    _id: "",
    username: "",
    nickname: "",
    password: "",
    phone: "",
    role: "employee",
    is_pro: false,
    status: 1
  });

  const passwordDialogVisible = ref(false);
  const passwordForm = ref({ _id: "", username: "", newPwd: "" });
  const passwordLoading = ref(false);

  const roleDialogVisible = ref(false);
  const roleForm = ref({ _id: "", username: "", role: "employee" });
  const roleOptions = [
    { label: "管理员", value: "boss" },
    { label: "员工", value: "employee" },
    { label: "超级管理员", value: "admin" }
  ];

  const dataList = ref([]);
  const selectedNum = ref(0);
  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 10,
    currentPage: 1,
    background: true
  });

  const columns: TableColumnList = [
    {
      label: "用户名",
      prop: "username",
      minWidth: 120
    },
    {
      label: "昵称",
      prop: "nickname",
      minWidth: 120
    },
    {
      label: "角色",
      prop: "role",
      minWidth: 100,
      cellRenderer: ({ row }: any) => {
        const map: Record<string, { label: string; type: string }> = {
          boss: { label: "管理员", type: "warning" },
          employee: { label: "员工", type: "" },
          admin: { label: "超管", type: "danger" }
        };
        const info = map[row.role] || { label: row.role, type: "info" };
        return (
          <ElTag type={info.type as any} effect="plain" size="small">
            {info.label}
          </ElTag>
        );
      }
    },
    {
      label: "版本",
      prop: "is_pro",
      minWidth: 80,
      cellRenderer: ({ row }: any) => (
        <ElTag type={row.is_pro ? "success" : "info"} effect="plain" size="small">
          {row.is_pro ? "专业版" : "免费版"}
        </ElTag>
      )
    },
    {
      label: "手机号",
      prop: "phone",
      minWidth: 120
    },
    {
      label: "状态",
      prop: "status",
      minWidth: 100,
      cellRenderer: ({ row }: any) => (
        <ElSwitch
          v-model={row.status}
          active-value={1}
          inactive-value={0}
          active-text="开启"
          inactive-text="禁用"
          inline-prompt
          onChange={() => onStatusChange(row)}
        />
      )
    },
    {
      label: "创建时间",
      prop: "created_at",
      minWidth: 160,
      formatter: ({ created_at }: any) =>
        created_at ? dayjs(created_at).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "操作",
      fixed: "right",
      width: 220,
      slot: "operation"
    }
  ];

  async function onSearch() {
    loading.value = true;
    try {
      const params: Record<string, any> = {
        currentPage: pagination.currentPage,
        pageSize: pagination.pageSize
      };
      if (form.username) params.username = form.username.trim();
      if (form.phone) params.phone = form.phone.trim();
      if (form.status !== "") params.status = Number(form.status);

      const res = await listUsers(params);
      if (res.code === 0 && res.data) {
        dataList.value = res.data.list || [];
        pagination.total = res.data.total || 0;
      } else {
        message(res.message || "获取用户列表失败", { type: "error" });
      }
    } catch (e: any) {
      message(e.message || "网络错误", { type: "error" });
    } finally {
      loading.value = false;
    }
  }

  function resetForm(el: any) {
    if (!el) return;
    el.resetFields();
    form.username = "";
    form.phone = "";
    form.status = "";
    onSearch();
  }

  function openDialog(title = "新增", row?: any) {
    dialogTitle.value = title;
    if (row) {
      dialogForm.value = {
        _id: row._id || "",
        username: row.username || "",
        nickname: row.nickname || "",
        password: "",
        phone: row.phone || "",
        role: isBoss.value ? "employee" : (row.role || "employee"),
        is_pro: isBoss.value ? false : (row.is_pro || false),
        status: row.status ?? 1
      };
    } else {
      dialogForm.value = {
        _id: "",
        username: "",
        nickname: "",
        password: "",
        phone: "",
        role: "employee",
        is_pro: false,
        status: 1
      };
    }
    dialogVisible.value = true;
  }

  async function onSubmitDialog() {
    try {
      if (!dialogForm.value.username.trim()) {
        message("用户名不能为空", { type: "warning" });
        return;
      }
      if (dialogTitle.value === "新增" && !dialogForm.value.password) {
        message("创建用户必须设置密码", { type: "warning" });
        return;
      }

      if (dialogTitle.value === "新增") {
        const res = await createUser(dialogForm.value);
        if (res.code === 0) {
          message("用户创建成功", { type: "success" });
        } else {
          message(res.message || "创建失败", { type: "error" });
          return;
        }
      } else {
        const res = await updateUser(dialogForm.value);
        if (res.code === 0) {
          message("用户更新成功", { type: "success" });
        } else {
          message(res.message || "更新失败", { type: "error" });
          return;
        }
      }
      dialogVisible.value = false;
      onSearch();
    } catch (e: any) {
      message(e.message || "操作失败", { type: "error" });
    }
  }

  async function handleDelete(row: any) {
    try {
      await ElMessageBox.confirm(`确定要禁用用户「${row.username}」吗？`, "确认操作", { type: "warning" });
      const res = await deleteUser({ _id: row._id });
      if (res.code === 0) {
        message("用户已禁用", { type: "success" });
        onSearch();
      } else {
        message(res.message || "操作失败", { type: "error" });
      }
    } catch (e: any) {
      message(e.message || "网络错误", { type: "error" });
    }
  }

  function openPasswordDialog(row: any) {
    passwordForm.value = { _id: row._id, username: row.username, newPwd: "" };
    passwordDialogVisible.value = true;
  }

  async function onSubmitPassword() {
    if (!passwordForm.value.newPwd || passwordForm.value.newPwd.length < 6) {
      message("密码至少 6 位", { type: "warning" });
      return;
    }
    passwordLoading.value = true;
    try {
      const res = await resetPassword({
        _id: passwordForm.value._id,
        password: passwordForm.value.newPwd
      });
      if (res.code === 0) {
        message("密码重置成功", { type: "success" });
        passwordDialogVisible.value = false;
      } else {
        message(res.message || "重置失败", { type: "error" });
      }
    } catch (e: any) {
      message(e.message || "网络错误", { type: "error" });
    } finally {
      passwordLoading.value = false;
    }
  }

  function openRoleDialog(row: any) {
    roleForm.value = { _id: row._id, username: row.username, role: row.role || "employee" };
    roleDialogVisible.value = true;
  }

  async function onSubmitRole() {
    try {
      const res = await updateUserRole({ _id: roleForm.value._id, role: roleForm.value.role });
      if (res.code === 0) {
        message("角色修改成功", { type: "success" });
        roleDialogVisible.value = false;
        onSearch();
      } else {
        message(res.message || "操作失败", { type: "error" });
      }
    } catch (e: any) {
      message(e.message || "网络错误", { type: "error" });
    }
  }

  async function onStatusChange(row: any) {
    try {
      const res = await toggleUserStatus({ _id: row._id });
      if (res.code === 0) {
        message(`用户${row.status === 1 ? "启用" : "禁用"}`, { type: "success" });
        onSearch();
      } else {
        row.status = row.status === 1 ? 0 : 1;
        message(res.message || "操作失败", { type: "error" });
      }
    } catch (e: any) {
      row.status = row.status === 1 ? 0 : 1;
      message(e.message || "网络错误", { type: "error" });
    }
  }

  function handleSizeChange(val: number) {
    pagination.pageSize = val;
    pagination.currentPage = 1;
    onSearch();
  }

  function handleCurrentChange(val: number) {
    pagination.currentPage = val;
    onSearch();
  }

  onMounted(() => {
    onSearch();
  });

  return {
    form,
    formRef,
    loading,
    dataList,
    selectedNum,
    pagination,
    columns,
    isBoss,
    onSearch,
    resetForm,
    dialogVisible,
    dialogTitle,
    dialogForm,
    openDialog,
    onSubmitDialog,
    handleDelete,
    passwordDialogVisible,
    passwordForm,
    passwordLoading,
    openPasswordDialog,
    onSubmitPassword,
    roleDialogVisible,
    roleForm,
    roleOptions,
    openRoleDialog,
    onSubmitRole,
    handleSizeChange,
    handleCurrentChange
  };
}