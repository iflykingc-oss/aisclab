import sys
path = r"C:\ai-material-manager-web\web-admin\src\router\index.ts"
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()
old = 'path: "/system/course-design", name: "CourseDesign", component: () => import("@/views/system/course-design.vue"), meta: { title: "微课程设计", roles: ["admin", "boss", "shop_admin"] }'
new = 'path: "/system/course-design", name: "CourseDesign", component: () => import("@/views/system/course-design.vue"), meta: { title: "微课程设计", roles: ["admin", "boss", "shop_admin", "employee"] }'
if old in content:
    content = content.replace(old, new)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("FIXED")
else:
    # Try to find the line
    for i, line in enumerate(content.split('\n')):
        if 'course-design' in line:
            print(f"Line {i}: {line}")
    print("NOT_FOUND")
