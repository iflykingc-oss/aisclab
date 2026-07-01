import { callFunction } from "@/utils/cloudbase"
export function getMarketItems(params: any) { return callFunction("material-service", { action: "getMarketItems", data: params }) }
export function downloadItem(id: string) { return callFunction("material-service", { action: "downloadMarketItem", data: { id } }) }
