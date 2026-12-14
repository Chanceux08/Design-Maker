# Inlines core.js into page.html -> index.html (the single file to upload to GitHub Pages).
import os
here = os.path.dirname(os.path.abspath(__file__))
page = open(os.path.join(here, 'page.html'), encoding='utf8').read()
core = open(os.path.join(here, 'core.js'), encoding='utf8').read()
assert '/*__CORE__*/' in page
open(os.path.join(here, 'index.html'), 'w', encoding='utf8', newline='\n').write(page.replace('/*__CORE__*/', core))
print('index.html', os.path.getsize(os.path.join(here, 'index.html')))
