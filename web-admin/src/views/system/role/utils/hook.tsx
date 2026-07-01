import dayjs from "dayjs";
import editForm from "../form.vue";
import { handleTree } from "@/utils/tree";
import { message } from "@/utils/message";
import { ElMessageBox } from "element-plus";
import { usePublicHooks } from "../../hooks";
import { transformI18n } from "@/plugins/i18n";
import { addDialog } from "@/components/ReDialog";
import type { FormItemProps } from "../utils/types";
import type { PaginationProps } from "@pureadmin/table";
import { getKeyList, deviceDetection } from "@pureadmin/utils";
import { getRoleList, getRoleMenu, getRoleMenuIds } from "@/api/system";
import { callFunction } from "@/utils/cloudbase";
import { type Ref, reactive, ref, onMounted, h, toRaw, watch } from "vue";

export function useRole(treeRef: Ref) {
  const form = reactive({
    name: "",
    code: "",
    status: ""
  });
  const curRow = ref();
  const formRef = ref();
  const dataList = ref([]);
  const treeIds = ref([]);
  const treeData = ref([]);
  const isShow = ref(false);
  const loading = ref(true);
  const isLinkage = ref(false);
  const treeSearchValue = ref();
  const switchLoadMap = ref({});
  const isExpandAll = ref(false);
  const isSelectAll = ref(false);
  const { switchStyle } = usePublicHooks();
  const treeProps = {
    value: "id",
    label: "title",
    children: "children"
  };
  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 10,
    currentPage: 1,
    background: true
  });
  const columns: TableColumnList = [
    {
      label: "角色编号",
      prop: "_id"
    },
    {
      label: "角色名称",
      prop: "name"
    },
    {
      label: "角色标识",
      prop: "code"
    },
    {
      label: "状态",
      cellRenderer: scope => (
        <el-switch
          size={scope.props.size === "small" ? "small" : "default"}
          loading={switchLoadMap.value[scope.index]?.loading}
          v-model={scope.row.status}
          active-value={1}
          inactive-value={0}
          active-text="已启用"
          inactive-text="已停用"
          inline-prompt
          style={switchStyle.value}
          onChange={() => onChange(scope as any)}
        />
      ),
      minWidth: 90
    },
    {
      label: "备注",
      prop: "remark",
      minWidth: 160
    },
    {
      label: "创建时间",
      prop: "created_at",
      minWidth: 160,
      formatter: ({ created_at }) =>
        created_at ? dayjs(created_at).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "操作",
      fixed: "right",
      width: 210,
      slot: "operation"
    }
  ];

  async function onChange({ row, index }: any) {
    try {
      await ElMessageBox.confirm(
        `确认要<strong>${
          row.status === 0 ? "停用" : "启用"
        }</strong><strong style='color:var(--el-color-primary)'>${
          row.name
        }</strong>吗?`,
        "系统提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          type: "warning",
          dangerouslyUseHTMLString: true,
          draggable: true
        }
      );

      switchLoadMap.value[index] = Object.assign(
        {},
        switchLoadMap.value[index],
        { loading: true }
      );

      const res = await callFunction("auth-service", {
        action: "updateRole",
        data: { _id: row._id, status: row.status }
      });

      switchLoadMap.value[index] = Object.assign(
        {},
        switchLoadMap.value[index],
        { loading: false }
      );

      if (res.code === 0) {
        message(`已${row.status === 0 ? "停用" : "启用"}${row.name}`, {
          type: "success"
        });
      } else {
        row.status = row.status === 0 ? 1 : 0;
        message(res.message || "操作失败", { type: "error" });
      }
    } catch {
      row.status = row.status === 0 ? 1 : 0;
    }
  }

  async function handleDelete(row: any) {
    try {
      await ElMessageBox.confirm(`确定要删除角色「${row.name}」吗？`, "确认删除", { type: "warning" });
      const res = await callFunction("auth-service", {
        action: "deleteRole",
        data: { _id: row._id }
      });
      if (res.code === 0) {
        message(`已删除角色${row.name}`, { type: "success" });
        onSearch();
      } else {
        message(res.message || "删除失败", { type: "error" });
      }
    } catch (e: any) {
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

  function handleSelectionChange(val) {
    console.log("handleSelectionChange", val);
  }

  async function onSearch() {
    loading.value = true;
    try {
      const params: Record<string, any> = {
        currentPage: pagination.currentPage,
        pageSize: pagination.pageSize
      };
      if (form.name) params.name = form.name.trim();
      if (form.code) params.code = form.code.trim();
      if (form.status !== "") params.status = Number(form.status);

      const res = await getRoleList(params);
      if (res.code === 0) {
        dataList.value = res.data.list;
        pagination.total = res.data.total;
        pagination.pageSize = res.data.pageSize;
        pagination.currentPage = res.data.currentPage;
      }
    } catch (e: any) {
      message(e.message || "获取角色列表失败", { type: "error" });
    } finally {
      loading.value = false;
    }
  }

  const resetForm = formEl => {
    if (!formEl) return;
    formEl.resetFields();
    onSearch();
  };

  function openDialog(title = "新增", row?: FormItemProps) {
    addDialog({
      title: `${title}角色`,
      props: {
        formInline: {
          name: row?.name ?? "",
          code: row?.code ?? "",
          remark: row?.remark ?? "",
          _id: (row as any)?._id ?? ""
        }
      },
      width: "40%",
      draggable: true,
      fullscreen: deviceDetection(),
      fullscreenIcon: true,
      closeOnClickModal: false,
      contentRenderer: () => h(editForm, { ref: formRef, formInline: null }),
      beforeSure: async (done, { options }) => {
        const FormRef = formRef.value.getRef();
        const curData = options.props.formInline as any;
        FormRef.validate(async (valid: boolean) => {
          if (!valid) return;
          try {
            let res;
            if (title === "新增") {
              res = await callFunction("auth-service", {
                action: "createRole",
                data: { name: curData.name, code: curData.code, remark: curData.remark }
              });
            } else {
              res = await callFunction("auth-service", {
                action: "updateRole",
                data: { _id: curData._id, name: curData.name, code: curData.code, remark: curData.remark }
              });
            }
            if (res.code === 0) {
              message(`${title === "新增" ? "新增" : "修改"}角色成功`, { type: "success" });
              done();
              onSearch();
            } else {
              message(res.message || "操作失败", { type: "error" });
            }
          } catch (e: any) {
            message(e.message || "操作失败", { type: "error" });
          }
        });
      }
    });
  }

  /** 菜单权限 */
  async function handleMenu(row?: any) {
    const { _id } = row;
    if (_id) {
      curRow.value = row;
      isShow.value = true;
      const { code, data } = await getRoleMenuIds({ id: _id });
      if (code === 0) {
        treeRef.value.setCheckedKeys(data);
      }
    } else {
      curRow.value = null;
      isShow.value = false;
    }
  }

  /** 高亮当前权限选中行 */
  function rowStyle({ row: { _id } }) {
    return {
      cursor: "pointer",
      background: _id === curRow.value?._id ? "var(--el-fill-color-light)" : ""
    };
  }

  /** 菜单权限-保存 */
  async function handleSave() {
    if (!curRow.value) return;
    const { _id, name } = curRow.value;
    try {
      const res = await callFunction("auth-service", {
        action: "saveRoleMenu",
        data: { roleId: _id, menuIds: treeRef.value.getCheckedKeys() }
      });
      if (res.code === 0) {
        message(`角色${name}的菜单权限保存成功`, { type: "success" });
      } else {
        message(res.message || "保存失败", { type: "error" });
      }
    } catch (e: any) {
      message(e.message || "保存失败", { type: "error" });
    }
  }

  const onQueryChanged = (query: string) => {
    treeRef.value!.filter(query);
  };

  const filterMethod = (query: string, node) => {
    return transformI18n(node.title)!.includes(query);
  };

  onMounted(async () => {
    onSearch();
    const { code, data } = await getRoleMenu();
    if (code === 0) {
      treeIds.value = getKeyList(data, "id");
      treeData.value = handleTree(data);
    }
  });

  watch(isExpandAll, val => {
    val
      ? treeRef.value.setExpandedKeys(treeIds.value)
      : treeRef.value.setExpandedKeys([]);
  });

  watch(isSelectAll, val => {
    val
      ? treeRef.value.setCheckedKeys(treeIds.value)
      : treeRef.value.setCheckedKeys([]);
  });

  return {
    form,
    isShow,
    curRow,
    loading,
    columns,
    rowStyle,
    dataList,
    treeData,
    treeProps,
    isLinkage,
    pagination,
    isExpandAll,
    isSelectAll,
    treeSearchValue,
    onSearch,
    resetForm,
    openDialog,
    handleMenu,
    handleSave,
    handleDelete,
    filterMethod,
    transformI18n,
    onQueryChanged,
    handleSizeChange,
    handleCurrentChange,
    handleSelectionChange
  };
}
