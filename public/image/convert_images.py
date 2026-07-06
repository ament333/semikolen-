import os
# pyrefly: ignore [missing-import]
from PIL import Image

src_dir = r"c:\semikolen\public\image\extracted"
dest_dir = r"c:\semikolen\public\image\webp"

if not os.path.exists(dest_dir):
    os.makedirs(dest_dir)

print(f"Starting conversion from {src_dir} to {dest_dir}...")
count = 0
for file in sorted(os.listdir(src_dir)):
    if file.endswith('.jpg'):
        name = os.path.splitext(file)[0]
        src_path = os.path.join(src_dir, file)
        dest_path = os.path.join(dest_dir, name + '.webp')
        
        try:
            img = Image.open(src_path)
            img.save(dest_path, 'WEBP', quality=75)
            count += 1
            if count % 20 == 0:
                print(f"Converted {count} frames...")
        except Exception as e:
            print(f"Error converting {file}: {e}")

print(f"Conversion complete! Converted {count} files.")
