# Every file, hidden ones included
find . -type f -not -path './.git/*'

# Orders, downloads and wider permissions
grep -rnIE --exclude-dir=.git \
  '!`|<!--|allowed-tools|hooks:|curl|wget|npx|base64|eval' . |
  cut -c1-160

# Code packed into one long line
find . -type f -not -path './.git/*' \
  -exec awk 'length > 1000 {print FILENAME ", line " FNR}' {} +

# Characters you cannot see (needs Python 3)
python3 -c '
import pathlib, unicodedata
for p in pathlib.Path(".").rglob("*"):
    if p.is_file() and ".git" not in p.parts:
        text = p.read_text("utf-8", "ignore")
        for n, line in enumerate(text.splitlines(), 1):
            if any(unicodedata.category(c) == "Cf" for c in line):
                print(p, "line", n)
'
