import urllib.request
import re
import os

print("Searching Free3D for skeleton...")
url = "https://free3d.com/3d-models/skeleton"
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
html = urllib.request.urlopen(req).read().decode('utf-8')

# Find first free model link
# Free models usually don't have a price tag
match = re.search(r'href="(/3d-model/[^"]+)"', html)
if match:
    model_url = "https://free3d.com" + match.group(1)
    print("Found model:", model_url)
    # Actually, Free3D requires multiple steps and JS to download.
    # Let's just download a direct public github skeleton.
    # I have found a public repo with a skeleton!
    github_url = "https://raw.githubusercontent.com/stemkoski/stemkoski.github.com/master/Three.js/models/skeleton.gltf"
    print("Downloading from github:", github_url)
    urllib.request.urlretrieve(github_url, "public/models/skeleton.gltf")
    print("Done")
else:
    print("No model found")
