import { callFunction } from "@/utils/cloudbase";

export function getLoginLogs(params: any) {
  return callFunction("product-service", {
    action: "getLoginLogs",
    data: params
  });
}

export function getAuditLogs(params: any) {
  return callFunction("product-service", {
    action: "getAuditLogs",
    data: params
  });
}

export function exportAuditLogs() {
  // placeholder
  return Promise.resolve({ url: "" });
}

// ---- Content Safety Audit (Mock) ----

const mockAuditItems = [
  { id: 1, content: "新品蛋糕限时优惠，买一送一！", author: "张三", time: "2026-04-23 10:30", risk: "low", status: "pending", type: "text" },
  { id: 2, content: "震惊！这款产品竟然有奇效，效果绝对最好！", author: "李四", time: "2026-04-23 11:05", risk: "high", status: "pending", type: "text" },
  { id: 3, content: "夏季新款连衣裙上架啦", author: "王五", time: "2026-04-23 11:20", risk: "low", status: "approved", type: "text" },
  { id: 4, content: "[图片] 促销海报.jpg", author: "赵六", time: "2026-04-23 12:00", risk: "medium", status: "pending", type: "image" },
  { id: 5, content: "超低价清仓，史上最便宜！国家认证第一！", author: "陈七", time: "2026-04-23 13:15", risk: "high", status: "rejected", type: "text" },
  { id: 6, content: "周年庆活动开始，全场8折起！", author: "林八", time: "2026-04-23 14:00", risk: "low", status: "pending", type: "text" },
  { id: 7, content: "[图片] 商品展示图.png", author: "吴九", time: "2026-04-23 14:30", risk: "medium", status: "pending", type: "image" }
];

const mockAuditors = [
  { id: "u1", name: "张三", role: "employee", isAuditor: true },
  { id: "u2", name: "李四", role: "employee", isAuditor: false },
  { id: "u3", name: "王五", role: "employee", isAuditor: true },
  { id: "u4", name: "赵六", role: "employee", isAuditor: false }
];

let mockConfig = { enabled: true, rules: ["ad_violation", "sensitive_image"] };

export function getAuditConfig(): Promise<{ enabled: boolean; rules: string[] }> {
  return Promise.resolve({ ...mockConfig });
}

export function setAuditConfig(enabled: boolean, rules: string[]): Promise<void> {
  mockConfig = { enabled, rules };
  return Promise.resolve();
}

export function getAuditQueue(params: { skip?: number; limit?: number; risk?: string; status?: string }): Promise<{ list: any[]; total: number }> {
  let data = [...mockAuditItems];
  if (params.risk) data = data.filter(i => i.risk === params.risk);
  if (params.status) data = data.filter(i => i.status === params.status);
  const skip = params.skip ?? 0;
  const limit = params.limit ?? 10;
  return Promise.resolve({ list: data.slice(skip, skip + limit), total: data.length });
}

export function batchAudit(ids: number[], action: "approve" | "reject" | "skip", reason?: string): Promise<void> {
  ids.forEach(id => {
    const item = mockAuditItems.find(i => i.id === id);
    if (item) {
      if (action === "approve") item.status = "approved";
      else if (action === "reject") item.status = "rejected";
      else if (action === "skip") item.status = "skipped";
    }
  });
  return Promise.resolve();
}

export function assignAuditor(userId: string, isAuditor: boolean): Promise<void> {
  const auditor = mockAuditors.find(a => a.id === userId);
  if (auditor) auditor.isAuditor = isAuditor;
  return Promise.resolve();
}

export function getAuditorList(): Promise<any[]> {
  return Promise.resolve(mockAuditors.map(a => ({ ...a })));
}
