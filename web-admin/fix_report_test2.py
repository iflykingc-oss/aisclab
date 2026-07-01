import re
path = r"C:\ai-material-manager-web\web-admin\tests\e2e-full-pipeline.spec.ts"
with open(path, 'rb') as f:
    content = f.read()
# Replace path in test array (ASCII only)
content = content.replace(
    b"path: '/reports/index', title:",
    b"path: '/system/report-center', title:"
)
# Replace nav path
content = content.replace(
    b"nav(page, '/#/reports/index')",
    b"nav(page, '/#/system/report-center')"
)
# Replace URL string
content = content.replace(
    b"'/#/reports/index',",
    b"'/#/system/report-center',"
)
with open(path, 'wb') as f:
    f.write(content)
print("DONE")
