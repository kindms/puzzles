"""把 mobile-mode.js 內嵌進拼圖頁面（可重複執行：會先換掉舊的一段）。
用法：py add_mobile.py <來源 html> <輸出 html>
"""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).parent
JS = (HERE / "mobile-mode.js").read_text(encoding="utf-8")
START, END = "<!--MOBILE-MODE-START-->", "<!--MOBILE-MODE-END-->"
BLOCK = f"{START}\n<script>\n{JS}</script>\n{END}\n"

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
s = src.read_text(encoding="utf-8")
s = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", s, flags=re.S)
i = s.rfind("</body>")
assert i > 0, "找不到 </body>"
s = s[:i] + BLOCK + s[i:]
dst.write_text(s, encoding="utf-8", newline="")
print("ok", dst)
