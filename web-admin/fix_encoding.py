import os
import sys

src_dir = r"src"
bad = []
for root, dirs, files in os.walk(src_dir):
    for fn in files:
        if fn.endswith(('.vue', '.ts')):
            fpath = os.path.join(root, fn)
            try:
                with open(fpath, encoding='utf-8') as f:
                    f.read()
            except Exception as e:
                bad.append((fpath, str(e)))

print("CORRUPTED FILES:")
for f, e in bad:
    print(f)
    print(f"  Error: {e}")

# Fix each corrupted file
for fpath, err in bad:
    # Try to read with different encodings
    for enc in ['latin-1', 'gbk', 'gb2312', 'cp1252']:
        try:
            with open(fpath, encoding=enc) as f:
                content = f.read()
            # Save as UTF-8
            with open(fpath, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"FIXED: {fpath} (was {enc})")
            break
        except:
            continue

print("\nDone fixing encoding")
