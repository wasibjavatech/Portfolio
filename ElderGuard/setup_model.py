"""Download the exact MediaPipe files used by the demo."""
import hashlib
from pathlib import Path
from urllib.request import urlopen

BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/"
MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
ROOT = Path(__file__).resolve().parent / "vendor"
HASHES = {'pose.task': '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
          'vision_bundle.mjs': 'e77f281f9619150d937023c355bae170e9120e3b9e43f1e23a2a7bee07197669',
          'wasm/vision_wasm_internal.js': '9440cf0cc0cea21800e31581ec32aeedcc5fbf9df4509796bbc7d3f99e52ab9c',
          'wasm/vision_wasm_internal.wasm': 'f82a8e6c05e08a44cc9f9e7ec5f845935bcbb1b1500ebe8c2f4812fb4e2917dc',
          'wasm/vision_wasm_nosimd_internal.js': 'abe9b6fbeaf86fcb53a5edce3926c82ccb0619e18fed4d9d9ce561ee7f55e054',
          'wasm/vision_wasm_nosimd_internal.wasm': '38b61feab2fd7934e05cbe9f68baa308978a5e3b7f85c1913bb8ae89b8ef8b97'}

for name, expected in HASHES.items():
    path = ROOT / name
    if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == expected:
        continue
    print("Downloading", name)
    with urlopen(MODEL if name == "pose.task" else BASE + name, timeout=90) as response:
        data = response.read(12000000)
    if hashlib.sha256(data).hexdigest() != expected:
        raise SystemExit("Checksum mismatch: " + name)
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_bytes(data)
print("Verified", len(HASHES), "assets")
