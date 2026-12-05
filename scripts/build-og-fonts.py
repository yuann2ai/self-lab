"""OG 이미지용 한글 폰트 생성.

Satori(next/og)는 가변 폰트와 woff2 를 지원하지 않으므로 Noto Sans KR 가변 폰트를
정적 굵기로 고정하고, 한글 음절·라틴·앱에서 쓰는 한자만 남겨 용량을 줄인다.

사용법: python scripts/build-og-fonts.py <NotoSansKR[wght].ttf 경로>
원본: https://github.com/google/fonts/tree/main/ofl/notosanskr (SIL OFL 1.1)
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HANJA = "甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥木火土金水"
SYMBOLS = "→←↔·×✦▸•…—–%°'\"“”‘’①②③○△□✓"
OUT = Path(__file__).resolve().parent.parent / "assets" / "fonts"

def build(src: Path, weight: int, name: str) -> None:
    font = TTFont(src)
    static = instancer.instantiateVariableFont(font, {"wght": weight})
    opts = subset.Options()
    opts.layout_features = ["kern", "liga"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    unicodes = set(range(0x20, 0x7F)) | set(range(0xAC00, 0xD7A4)) | set(range(0x3131, 0x318F))
    unicodes |= {ord(c) for c in HANJA + SYMBOLS}
    sub.populate(unicodes=unicodes)
    sub.subset(static)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    static.save(path)
    print(f"{path.name}: {path.stat().st_size / 1024:.0f} KB")

if __name__ == "__main__":
    src = Path(sys.argv[1])
    build(src, 500, "NotoSansKR-Medium.ttf")
    build(src, 900, "NotoSansKR-Black.ttf")
