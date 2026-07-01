path = r"C:\ai-material-manager-web\web-admin\src\router\index.ts"
with open(path, 'rb') as f:
    raw = f.read()
# Fix: Change the parent /reports redirect so it doesn't conflict with /reports/index
# The parent redirect causes a loop when navigating to /reports/index
old = b'path: "/reports",\r\n    redirect: "/system/report-center",'
new = b'path: "/reports",\r\n    redirect: "/reports/index",'
raw = raw.replace(old, new)
with open(path, 'wb') as f:
    f.write(raw)
print("FIXED")
