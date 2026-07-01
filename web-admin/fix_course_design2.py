import re
path = r"C:\ai-material-manager-web\web-admin\src\router\index.ts"
with open(path, 'rb') as f:
    content = f.read()
old = b'path: "/system/course-design", name: "CourseDesign", component: () => import("@/views/system/course-design.vue"), meta: { title: "'
new = b'path: "/system/course-design", name: "CourseDesign", component: () => import("@/views/system/course-design.vue"), meta: { title: "micro-course-design-placeholder", roles: ["admin", "boss", "shop_admin", "employee"] }'
# Find and replace the whole line
lines = content.split(b'\r\n') if b'\r\n' in content else content.split(b'\n')
for i, line in enumerate(lines):
    if b'course-design' in line and b'CourseDesign' in line:
        print(f"Found at line {i}: {line[:100]}")
        # Replace the roles part
        line = line.replace(b'roles: ["admin", "boss", "shop_admin"]', b'roles: ["admin", "boss", "shop_admin", "employee"]')
        lines[i] = line
        print(f"Fixed: {line[:120]}")
        break
content = b'\r\n'.join(lines)
with open(path, 'wb') as f:
    f.write(content)
print("DONE")
