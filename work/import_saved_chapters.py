"""Import only saved chapter images in HTML order, never the page's scripts or ads."""
import json
import shutil
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
DOWNLOADS = Path.home() / 'Downloads'
TITLES = {
    'Ван Пис': ('one-piece', '1-том · 0-тарау'),
    'Клинок, рассекающий демонов': ('demon-slayer', '1-том · 1-тарау'),
    'Всеведущий читатель': ('omniscient-reader', '1-том · 0-тарау'),
    'Я - монстр': ('i-am-monster', '1-том · 0-тарау'),
}

class SavedPages(HTMLParser):
    def __init__(self):
        super().__init__()
        self.pages = []

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        classes = data.get('class', '')
        if tag == 'img' and 'align-top' in classes and 'data-status' in classes:
            self.pages.append(data)


manifest = WEB / 'reading-chapters.js'
existing = manifest.read_text(encoding='utf-8').split('window.MORI_READING_CHAPTERS = ', 1)[1].split(';', 1)[0]
chapters = json.loads(existing)
info = {'naruto': {'label': '1-том · 1-тарау', 'total': len(chapters['naruto'])}}
prepared = []
for title, (book_id, label) in TITLES.items():
    matches = list(DOWNLOADS.glob(f'Читать * {title} *ReManga.html'))
    assert len(matches) == 1, (title, len(matches))
    source = matches[0]
    parser = SavedPages()
    parser.feed(source.read_text(encoding='utf-8'))
    assert parser.pages, title
    pages, copies, missing = [], [], []
    for number, attrs in enumerate(parser.pages, 1):
        src = attrs.get('src', '')
        # Remote-only images are not saved content. Do not download or silently hotlink them.
        if urlsplit(src).scheme:
            missing.append(number)
            continue
        local = (source.parent / unquote(src)).resolve()
        assert local.is_relative_to(source.parent.resolve()), 'Unexpected asset path'
        assert local.is_file(), local
        with Image.open(local) as image:
            image.verify()
        with Image.open(local) as image:
            width, height = image.size
        target = WEB / 'content' / book_id / f'page-{number:03d}{local.suffix.lower()}'
        pages.append({'src': target.relative_to(WEB).as_posix(), 'width': width, 'height': height})
        copies.append((local, target))
    assert pages, title
    # Current saved chapters contain a contiguous opening, not gaps in the story.
    assert not missing or missing == list(range(len(pages)+1, len(parser.pages)+1)), (title, missing)
    prepared.append((book_id, label, pages, copies, len(parser.pages)))

for book_id, label, pages, copies, total in prepared:
    for source, target in copies:
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
    chapters[book_id] = pages
    info[book_id] = {'label': label, 'total': total}
    print(f'{book_id}: {len(pages)}/{total} saved pages')
manifest.write_text('// Ordered local chapter pages, with intrinsic dimensions for lazy loading.\n'
                    'window.MORI_READING_CHAPTERS = '+json.dumps(chapters, ensure_ascii=False, indent=2)+';\n'
                    'window.MORI_READING_INFO = '+json.dumps(info, ensure_ascii=False, indent=2)+';\n', encoding='utf-8')
