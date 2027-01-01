"""Makes the icons of all hosts from assets/icon/icon.svg. Run it by hand after changing the drawing.

Needs Chrome, or any Chromium, whose path may be given in CHROME. The results are in Git, so that the builds
need neither. The Android icon is a vector of its own in hosts/android/app/res, because its edge is cut by the phone.
"""
import base64, json, os, pathlib, re, shutil, struct, subprocess, tempfile

root = pathlib.Path(__file__).resolve().parent.parent
svg = (root / "assets/icon/icon.svg").read_text(encoding="utf-8")
# Without rounded corners, for places that round them by themselves.
full = re.sub(r'<rect id="edge".*?/>', "", svg).replace('rx="50"', "").replace(
    'x="10" y="10" width="236" height="236"', 'width="256" height="256"')
ICO = [16, 20, 24, 32, 40, 48, 64, 256]


def draw(jobs):
    """PNG bytes for every (drawing, size)."""
    page = """<body><script>
    (async () => { const out = []
      for (const [svg, size] of %s) {
        const i = new Image(); i.src = 'data:image/svg+xml;base64,' + svg; i.width = i.height = size; await i.decode()
        const c = document.createElement('canvas'); c.width = c.height = size
        c.getContext('2d').drawImage(i, 0, 0, size, size); out.push(c.toDataURL('image/png').split(',')[1]) }
      document.body.textContent = 'ICONS ' + out.join(' ') + ' END' })()</script>"""
    jobs = [[base64.b64encode(s.replace("<svg ", f'<svg width="{n}" height="{n}" ', 1).encode()).decode(), n] for s, n in jobs]
    chrome = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium") or \
        r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        file = pathlib.Path(tmp, "icons.html")
        file.write_text(page % json.dumps(jobs), encoding="utf-8")
        dom = subprocess.run([chrome, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp}/profile",
                              "--virtual-time-budget=5000", "--dump-dom", file.as_uri()],
                             capture_output=True, text=True, encoding="utf-8", timeout=60).stdout
    return [base64.b64decode(x) for x in re.search(r"ICONS (.*?) END", dom, re.S).group(1).split()]


images = draw([(svg, n) for n in ICO] + [(full, 180), (full, 1024)])
offset, table = 6 + 16 * len(ICO), b""
for size, png in zip(ICO, images):
    table += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(png), offset)
    offset += len(png)
(root / "hosts/windows/assets/dots.ico").write_bytes(struct.pack("<HHH", 0, 1, len(ICO)) + table + b"".join(images[:len(ICO)]))
(root / "hosts/web/shell/icon.svg").write_text(svg, encoding="utf-8", newline="\n")
(root / "hosts/web/shell/icon-180.png").write_bytes(images[-2])
(root / "assets/icon/icon-1024.png").write_bytes(images[-1])
print("icons: done")
