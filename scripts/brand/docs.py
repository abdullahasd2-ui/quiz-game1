"""Writes the glyph register for ORIGINAL_ASSETS.md: every glyph of «حروف بادل», its SVG, and where the game uses it
(counted from the source; category icons come from the database)."""
import glob, json, os, re, unicodedata
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
listing = json.load(open(os.path.join(ROOT, 'apps/web/src/brand/glyphs.json')))
files = [f for f in glob.glob(os.path.join(ROOT, 'apps/web/src/**/*.ts*'), recursive=True) + glob.glob(os.path.join(ROOT, 'packages/shared/src/*.ts')) + glob.glob(os.path.join(ROOT, 'apps/server/src/**/*.ts'), recursive=True) if '.test.' not in f]
src = {f: open(f).read() for f in files}
DB = {'1F3FA': 'فئة «تاريخ»', '1F5FA': 'فئة «جغرافيا»', '26BD': 'فئة «كرة قدم»', '1F697': 'فئة «سيارات»', '1F6A9': 'فئة «أعلام دول»', '1F50D': 'فئة «اكتشف الصورة»', '1F45C': 'فئة «براندات»', '1F9E9': 'فئة «مسيرة لاعب»', '1F50E': 'فئة «اكتشف الزوم»'}
AR = {'1F504': 'بادل (تبديل)', '2705': 'جاوب / صح', '21A9': 'اعكس', '1F500': 'اقلب', '274C': 'غلط', '1F525': 'سلسلة / دبل', '23F1': 'المؤقت', '1F3C6': 'الفوز', '1F451': 'الرئيس', '1F465': 'الفريقين',
      '1F981': 'الفريق الأول (الصقور)', '1F42F': 'الفريق الثاني (النمور)', '1F511': 'المفتاح (خبّي أو اكشف)', '1F4E6': 'الصندوق', '1F3AF': 'اختر سؤال', '1F635': 'بدّول: انزرف', '1F605': 'بدّول: تعادل/محرج', '1F914': 'بدّول: يفكر', '1F92B': 'بدّول: قرار سري', 'E000': 'بدّول: سعيد', 'E001': 'البلاطة المقسومة (علامة اللعبة)'}
rows = []
unused = []
for g in listing:
    ch = g['char']
    where = sorted({os.path.relpath(f, ROOT).replace('apps/web/src/', '') for f, s in src.items() if ch in s})
    n = sum(s.count(ch) for s in src.values())
    if g['codepoint'] in DB:
        where.append(DB[g['codepoint']] + ' (قاعدة البيانات)')
    if g['codepoint'] in ('E000', 'E001'):
        where = ['brand/Mascot.tsx']
    if not where:
        unused.append(g['codepoint'])
    name = AR.get(g['codepoint']) or unicodedata.name(ch, '').title()
    rows.append(f"| `{g['codepoint']}` | ![]({g['svg']}) | {name} | `{g['svg']}` | {n or '—'} | {', '.join(f'`{w}`' if '/' in w or '.' in w else w for w in where[:4])}{' …' if len(where) > 4 else ''} |")
open(os.path.join(ROOT, 'docs/brand/glyph-register.md'), 'w').write('\n'.join(['| الرمز | الشكل | المعنى في اللعبة | ملف SVG | مرات الاستخدام في الكود | أين يُستخدم |', '|---|---|---|---|---|---|'] + rows) + '\n')
print(len(rows), 'rows; unused:', unused)
