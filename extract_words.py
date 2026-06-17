import re

all_words = set()

files = [
    'data/vocabulary/beginner-a1.js',
    'data/vocabulary/elementary-a2.js',
    'data/vocabulary/intermediate-b1.js',
    'data/vocabulary/upper-intermediate-b2.js',
    'data/vocabulary/advanced-c1.js',
    'data/vocabulary/mastery-c2.js',
    'vocab-data.js',
]

for f in files:
    try:
        with open(f, 'r', encoding='utf-8') as fh:
            content = fh.read()
        # Match word: "xxx" pattern (used by most files)
        matches = re.findall(r'word:\s*"([^"]+)"', content)
        # Also match "word":"xxx" pattern (used by vocab-data.js)
        matches2 = re.findall(r'"word":"([^"]+)"', content)
        all_matches = matches + matches2
        for w in all_matches:
            all_words.add(w.lower())
        print(f'{f}: {len(all_matches)} words found')
    except Exception as e:
        print(f'Error reading {f}: {e}')

sorted_words = sorted(all_words)
print(f'\nTotal unique words: {len(sorted_words)}')

with open('data/vocabulary/temp/existing_words.txt', 'w', encoding='utf-8') as out:
    for w in sorted_words:
        out.write(w + '\n')

print('Written to data/vocabulary/temp/existing_words.txt')
