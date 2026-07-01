import os
import sys

src_dir = r"C:\ai-material-manager-web\web-admin\src"
bad_files = []
good_files = []

for root, dirs, files in os.walk(src_dir):
    for fn in files:
        if fn.endswith(('.vue', '.ts')):
            fpath = os.path.join(root, fn)
            try:
                with open(fpath, 'r', encoding='utf-8') as f:
                    content = f.read()
                good_files.append(fpath)
            except UnicodeDecodeError as e:
                bad_files.append((fpath, str(e)))
            except Exception as e:
                bad_files.append((fpath, str(e)))

print(f"Good files: {len(good_files)}")
print(f"Bad files: {len(bad_files)}")
for fpath, err in bad_files:
    print(f"BAD: {fpath} - {err}")
