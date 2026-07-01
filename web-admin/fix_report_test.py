path = r"C:\ai-material-manager-web\web-admin\tests\e2e-full-pipeline.spec.ts"
with open(path, 'rb') as f:
    content = f.read()
# Update the report center test to use the new path
content = content.replace(
    b"await nav(page, '/#/reports/index')\n    await page.waitForTimeout(2000)\n    expect(await hasContent(page)).toBeTruthy()",
    b"await nav(page, '/#/system/report-center')\n    await page.waitForTimeout(2000)\n    expect(await hasContent(page)).toBeTruthy()"
)
# Also update the test array at line 119 to use new path
content = content.replace(
    b"{ path: '/reports/index', title: '报表中心' },",
    b"{ path: '/system/report-center', title: '报表中心' },"
)
# Also update line 507 if it exists
content = content.replace(
    b"'/#/reports/index',",
    b"'/#/system/report-center',"
)
with open(path, 'wb') as f:
    f.write(content)
print("DONE")
