from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
root=Path(__file__).resolve().parent
out=root.parent/'outputs'
out.mkdir(exist_ok=True)
html=re.sub(r'<script src="(\w+.js)"></script>',lambda m:'<script>\n'+(root/m[1]).read_text()+'\n</script>',(root/'index.html').read_text())
(out/'SHIFT-Desktop-v06.html').write_text(html)
with ZipFile(out/'SHIFT-Source-v06.zip','w',ZIP_DEFLATED) as z:
 for p in root.iterdir():
  if p.is_file() and p.suffix in ['.js','.html','.md','.py','.cjs']:z.write(p,'shift-desktop/'+p.name)
