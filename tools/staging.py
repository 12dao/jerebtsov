"""Keep the GitHub Pages preview out of search results after regeneration."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
ROBOTS = re.compile(r'<meta\b[^>]*\bname=["\']robots["\'][^>]*>', re.I)
PREVIEW = '<meta name="robots" content="noindex, nofollow">'


def protect_preview():
    for path in sorted(ROOT.rglob('*.html')):
        with path.open(encoding='utf-8', newline='') as source:
            markup = source.read()
        # The two SVG fragments in tools/ are included inside other pages.
        if not re.search(r'<head\b', markup, re.I):
            continue
        tag = ROBOTS.search(markup)
        if tag and 'noindex' in tag[0].lower():
            continue
        if tag:
            new = ROBOTS.sub(PREVIEW, markup, count=1)
        else:
            new = re.sub(r'(<head\b[^>]*>)', r'\1' + '\n' + PREVIEW, markup, count=1, flags=re.I)
        if new != markup:
            with path.open('w', encoding='utf-8', newline='') as dest:
                dest.write(new)


if __name__ == '__main__':
    protect_preview()
