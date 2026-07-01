path = r"C:\ai-material-manager-web\web-admin\src\router\index.ts"
with open(path, 'rb') as f:
    raw = f.read()
# Find and replace using bytes to avoid encoding issues
old = b'roles: ["admin", "boss", "shop_admin"] } },\n      { path: "/system/course-design"'
new = b'roles: ["admin", "boss", "shop_admin", "employee"] } },\n      { path: "/system/course-design"'
# Actually let's find the course-design line more precisely
idx = raw.find(b'course-design')
if idx >= 0:
    # Find the start of this line (look backwards for { path:)
    start = raw.rfind(b'{ path:', 0, idx)
    # Find the end of this line
    end = raw.find(b'}', idx) + 1
    # Check if there's another }
    if raw[end:end+1] == b'}':
        end += 1
    line = raw[start:end]
    print(f"Found line: {line}")
    # Replace roles in this line
    new_line = line.replace(b'roles: ["admin", "boss", "shop_admin"]', b'roles: ["admin", "boss", "shop_admin", "employee"]')
    print(f"New line: {new_line}")
    # Replace in content
    raw = raw[:start] + new_line + raw[end:]
    with open(path, 'wb') as f:
        f.write(raw)
    print("FIXED")
else:
    print("NOT FOUND")
