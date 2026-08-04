import cv2
import imageio

src = "C:/Users/lenovo/Downloads/245930.mp4"

cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
frames = []
while True:
    ret, f = cap.read()
    if not ret: break
    frames.append(cv2.cvtColor(f, cv2.COLOR_BGR2RGB))
cap.release()

print(f"Read {len(frames)} frames @ {fps}fps")

# Write FORWARD video
w = imageio.get_writer(
    "bg-fwd.mp4", fps=fps, codec='libx264', pixelformat='yuv420p',
    macro_block_size=1,
    output_params=['-crf', '22', '-preset', 'fast', '-movflags', '+faststart']
)
for f in frames:
    w.append_data(f)
w.close()
print("Forward video: bg-fwd.mp4")

# Write REVERSE video
w = imageio.get_writer(
    "bg-rev.mp4", fps=fps, codec='libx264', pixelformat='yuv420p',
    macro_block_size=1,
    output_params=['-crf', '22', '-preset', 'fast', '-movflags', '+faststart']
)
for f in reversed(frames):
    w.append_data(f)
w.close()
print("Reverse video: bg-rev.mp4")

import os
sf = os.path.getsize("bg-fwd.mp4") / 1024 / 1024
sr = os.path.getsize("bg-rev.mp4") / 1024 / 1024
print(f"Sizes: fwd={sf:.1f}MB  rev={sr:.1f}MB")
