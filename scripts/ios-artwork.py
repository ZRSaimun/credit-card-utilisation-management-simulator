"""Regenerate original iOS artwork: python -m pip install Pillow; python scripts/ios-artwork.py."""
from pathlib import Path
from PIL import Image, ImageDraw

assets = Path(__file__).resolve().parents[1] / "ios/App/App/Assets.xcassets"
icon = Image.new("RGB", (1024, 1024), "#102239")
draw = ImageDraw.Draw(icon)
draw.rounded_rectangle((170, 235, 854, 745), radius=90, fill="#153E4B", outline="#79EFBC", width=16)
draw.rounded_rectangle((235, 325, 345, 410), radius=20, fill="#79EFBC")
for left, top in [(425, 515), (535, 440), (645, 350)]:
    draw.rounded_rectangle((left, top, left + 65, 650), radius=15, fill="#79EFBC")
draw.line((235, 650, 345, 650), fill="#79EFBC", width=16)
icon.save(assets / "AppIcon.appiconset/AppIcon-512@2x.png")
splash = Image.new("RGB", (2732, 2732), "#102239")
splash.paste(icon.resize((600, 600)), (1066, 1066))
for path in (assets / "Splash.imageset").glob("*.png"):
    splash.save(path)
