export interface ListItem {
  avatar: string
  title: string
  datetime: string
  type: string
  description: string
  status?: "primary" | "success" | "warning" | "info" | "danger"
  extra?: string
  link?: string
  is_read?: boolean
  _id?: string
}

export interface TabItem {
  key: string
  name: string
  list: ListItem[]
  emptyText: string
}
