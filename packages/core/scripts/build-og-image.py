"""Builds a share image (Open Graph / Twitter Card, 1200 x 630 px) in the Hostelgames colours:
gold ground, the name in Fredoka Bold, a line of text in Manrope ExtraBold, a red bar. Text in graphics is English.

  hub      hub/assets/og-image.png          default image of hostelgames.com and of every game without its own
  kniffel  games/kniffel/assets/og-image.png

Usage (from the repo root):
  pip install fonttools brotli pillow
  npm pack @fontsource/fredoka @fontsource/manrope --pack-destination /tmp/fonts
  (unpack both, then pass the two folders' files/ directories)
  python3 packages/core/scripts/build-og-image.py <fredoka-700.woff2> <manrope-800.woff2> hub|kniffel|all
"""
import io
import sys

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
GOLD, INK, RED, CREAM = "#f4cf71", "#171a1f", "#D2452F", "#fff8e6"

IMAGES = {
    "hub": ("hub/assets/og-image.png", "Hostelgames", "Rules for card, dice and drinking games"),
    "kniffel": ("games/kniffel/assets/og-image.png", "Kniffel", "Rules, strategy and a free online score sheet"),
}


def load(path, size):
    font = TTFont(path)
    font.flavor = None
    buffer = io.BytesIO()
    font.save(buffer)
    buffer.seek(0)
    return ImageFont.truetype(buffer, size)


def fit(path, text, size, width):
    while True:
        font = load(path, size)
        if font.getlength(text) <= width or size < 40:
            return font
        size -= 4


def build(name, headline_font, text_font):
    target, title, line = IMAGES[name]
    image = Image.new("RGB", (W, H), GOLD)
    draw = ImageDraw.Draw(image)
    # a card and a die behind the text, tilted a little: the world of the games
    card = Image.new("RGBA", (300, 420), (0, 0, 0, 0))
    cd = ImageDraw.Draw(card)
    cd.rounded_rectangle((0, 0, 299, 419), 24, fill=CREAM, outline=INK, width=8)
    cd.rounded_rectangle((36, 36, 100, 100), 10, fill=RED)
    card = card.rotate(14, expand=True, resample=Image.BICUBIC)
    image.paste(card, (795, 110), card)
    die = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
    dd = ImageDraw.Draw(die)
    dd.rounded_rectangle((0, 0, 219, 219), 34, fill=CREAM, outline=INK, width=8)
    for x, y in ((60, 60), (160, 60), (110, 110), (60, 160), (160, 160)):
        dd.ellipse((x - 17, y - 17, x + 17, y + 17), fill=INK)
    die = die.rotate(-12, expand=True, resample=Image.BICUBIC)
    image.paste(die, (880, 350), die)
    # text
    title_font = fit(headline_font, title, 190, 680)
    draw.text((80, 190), title, font=title_font, fill=INK, anchor="ls")
    draw.rounded_rectangle((84, 232, 84 + 150, 246), 7, fill=RED)
    line_font = fit(text_font, line, 48, 700)
    draw.text((84, 330), line, font=line_font, fill=INK, anchor="ls")
    draw.text((84, 560), "hostelgames.com", font=load(text_font, 36), fill=INK, anchor="ls")
    image.save(target, optimize=False)
    print("written", target)


if __name__ == "__main__":
    which = sys.argv[3]
    for n in IMAGES if which == "all" else [which]:
        build(n, sys.argv[1], sys.argv[2])
