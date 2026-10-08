"""Build the original, editable Japanese application examples used in the guide.

Requires python-docx. Run with the bundled artifact Python runtime.
No downloaded forms, macros, embedded objects, personal data or external images.
After changes, render both outputs and inspect every page before publishing.
"""
from pathlib import Path
from datetime import datetime, timezone
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from zipfile import ZipFile
from lxml import etree

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'assets' / 'downloads'
FONT = 'Calibri'
EAST_ASIA = 'Yu Gothic UI'


def text(p, value, bold=False, size=None, gray=False):
    run = p.add_run(value)
    run.bold = bold
    run.font.name = FONT
    run._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'), EAST_ASIA)
    run.font.color.rgb = RGBColor.from_string('595959' if gray else '000000')
    if size:
        run.font.size = Pt(size)
    return run


def paragraph(doc, value, size=None, gray=False, after=5):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(after)
    text(p, value, size=size, gray=gray)
    return p


def heading(doc, value):
    p = doc.add_paragraph(style='Heading 1')
    text(p, value, bold=True)
    return p


def field(doc, label, value, sample):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_together = True
    text(p, label + '  ', bold=True, size=10.5)
    text(p, value, size=10.5, gray=not sample)


def table(doc, headers, rows, widths):
    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for col, width in zip(t.columns, widths):
        col.width = Inches(width)
    borders = OxmlElement('w:tblBorders')
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        elem = OxmlElement('w:' + edge)
        for attr, val in [('val', 'single'), ('sz', '4'), ('color', 'D9D9D9')]:
            elem.set(qn('w:' + attr), val)
        borders.append(elem)
    t._tbl.tblPr.append(borders)
    for index, values in enumerate([headers, *rows]):
        row = t.rows[0] if index == 0 else t.add_row()
        no_split = OxmlElement('w:cantSplit')
        row._tr.get_or_add_trPr().append(no_split)
        if index == 0:
            row._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
        for j, (cell, value, width) in enumerate(zip(row.cells, values, widths)):
            cell.width = Inches(width)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            margins = OxmlElement('w:tcMar')
            for edge in ('top', 'left', 'bottom', 'right'):
                elem = OxmlElement('w:' + edge)
                elem.set(qn('w:w'), '75' if edge in ('top', 'bottom') else '105')
                elem.set(qn('w:type'), 'dxa')
                margins.append(elem)
            cell._tc.get_or_add_tcPr().append(margins)
            if index == 0:
                shade = OxmlElement('w:shd')
                shade.set(qn('w:fill'), 'E8EDF2')
                cell._tc.get_or_add_tcPr().append(shade)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.1
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if j == 0 else WD_ALIGN_PARAGRAPH.LEFT
            text(p, value, bold=index == 0, size=10)


def instructions(doc, sample):
    doc.add_paragraph('Японское резюме', style='Title')
    paragraph(doc, 'Заполненный пример' if sample else 'Шаблон для заполнения', size=15)
    paragraph(doc, 'Файл помогает подготовить общие сведения и описание опыта для отклика на работу в Японии. Сначала уточни у работодателя язык, форму и формат подачи. Это самостоятельный учебный материал Japan Start Guide, а не официальный бланк MHLW или обязательная форма для всех компаний.')
    if sample:
        paragraph(doc, 'Все имена, организации, даты, квалификации и обстоятельства кандидата ниже вымышлены. Пример показывает структуру и не должен отправляться от твоего имени. Контакт example.com предназначен только для демонстрации.', after=9)
    else:
        paragraph(doc, 'Сохрани отдельную копию файла и замени текст в квадратных скобках своими сведениями. Это обычный редактируемый Word-документ без макросов и отправки данных на сайт.', after=9)
    heading(doc, 'Что находится в файле')
    paragraph(doc, '履歴書 (rirekisho) — общие сведения, образование, работа, квалификации и мотивация. Заполняй даты последовательно и сверяй написание имени с документами.')
    paragraph(doc, '職務経歴書 (shokumu keirekisho) — опыт подробнее. Покажи задачи, свою роль, инструменты и результат. Учебный проект обозначай как учебный, а не как работу в компании.')
    heading(doc, 'Как заполнить')
    for n, value in enumerate([
        'Собери факты: даты учёбы и работы, сертификаты и контакты. Не указывай паспортные номера, My Number или чужие контактные данные без согласия.',
        'Заполни японские поля. Подсказки ниже помогают понять смысл: 氏名 (shimei) — имя; 学歴 (gakureki) — образование; 職歴 (shokureki) — работа; 免許 資格 (menkyo shikaku) — лицензии и квалификации.',
        'Адаптируй объяснение под вакансию. 志望動機 (shibō dōki) — почему интересна работа; 自己PR (jiko pīāru) — сильная сторона с примером; 本人希望 (honnin kibō) — пожелания к условиям.',
        'Удали эту страницу и русские подсказки из копии для работодателя. Проверь японский, даты и вёрстку после правок. Сохрани DOCX или PDF в формате, который запросила компания.',
    ], 1):
        paragraph(doc, f'{n}. {value}', after=7)
    heading(doc, 'Перед отправкой')
    paragraph(doc, 'Проверь требования к фотографии, дополнительным полям и количеству страниц. Не заявляй сданный экзамен, если только готовишься к нему. Если места не хватает, добавь строки или страницу; не уменьшай текст до нечитаемого размера.')
    paragraph(doc, 'Официальные рекомендации Hello Work и формы MHLW доступны отдельно. Материал ниже составлен самостоятельно и не воспроизводит их брошюры.', size=9.5, gray=True)
    paragraph(doc, 'https://www.hellowork.mhlw.go.jp/member/career_doc01.html', size=9, gray=True)
    paragraph(doc, 'Версия 1   Оформление проверено 8 октября 2026 года   Japan Start Guide', size=9, gray=True)


def rirekisho(doc, sample):
    title = doc.add_paragraph('履歴書', style='Title')
    title.paragraph_format.page_break_before = True
    paragraph(doc, '記入例  架空の人物と組織' if sample else 'Rirekisho   Общие сведения', size=10, gray=True)
    field(doc, '作成日', '2026年10月4日' if sample else '[дата составления]', sample)
    field(doc, '氏名', 'ALEXEY IVANOV' if sample else '[имя как в документах]', sample)
    field(doc, 'フリガナ', 'アレクセイ イワノフ' if sample else '[чтение имени катаканой]', sample)
    field(doc, '現住所', '京都府京都市  以下は記載省略（架空の例）' if sample else '[текущий адрес]', sample)
    field(doc, '電話', '記載省略（架空の例）' if sample else '[доступный номер телефона]', sample)
    field(doc, 'メール', 'alexey.ivanov@example.com' if sample else '[рабочий адрес электронной почты]', sample)
    heading(doc, '学歴と職歴')
    rows = [
        ['2017年9月', '学歴  サンプル大学 情報学部 入学（架空）'],
        ['2021年6月', '同大学 卒業'],
        ['2025年4月', 'サンプル日本語学院 入学（架空）'],
        ['2027年3月', '同学院 卒業見込み'],
        ['2021年9月', '職歴  サンプル販売株式会社 入社（架空）'],
        ['2024年12月', '同社 退職'],
    ] if sample else [
        ['[год и месяц]', '学歴  [учебное заведение и поступление]'],
        ['[год и месяц]', '[окончание или ожидаемый выпуск]'],
        ['[год и месяц]', '[другая учёба при наличии]'],
        ['[год и месяц]', '職歴  [работодатель, роль, начало работы]'],
        ['[год и месяц]', '[окончание работы или по настоящее время]'],
        ['[год и месяц]', '[добавь или удали строку по необходимости]'],
    ]
    table(doc, ['年月', '内容'], rows, [1.05, 5.95])
    heading(doc, '免許と資格')
    table(doc, ['年月', '名称'], [
        ['2026年7月', '日本語能力試験 N3 合格（架空の例）'],
        ['—', '英語 B1相当（自己評価  資格証明なし）'],
    ] if sample else [
        ['[год и месяц]', '[точное название сданного экзамена или квалификации]'],
        ['[год и месяц]', '[при необходимости  подготовку укажи отдельно]'],
    ], [1.05, 5.95])
    heading(doc, '志望動機')
    paragraph(doc, '学習プロジェクトでWebフォームを制作し、利用者に分かりやすい画面づくりに関心を持ちました。貴社のWeb制作職で、入力確認の実装経験と接客経験を活かしたいと考えています。' if sample else '[Почему интересна конкретная работа и какой опыт к ней относится. Замени эту подсказку своим текстом на языке вакансии.]', size=10.5)
    heading(doc, '本人希望')
    paragraph(doc, '入社時期は2027年4月を希望します。勤務条件は面談で相談させていただければ幸いです。' if sample else '[Желаемая дата начала и существенные условия. Не заявляй согласие с условиями, которых ещё не видел.]', size=10.5)
    paragraph(doc, '写真や追加項目は応募先の指定に従ってください。' if sample else 'Фотографию и дополнительные поля добавь по требованиям вакансии. Удали русские подсказки перед отправкой.', size=9, gray=True)


def career(doc, sample):
    title = doc.add_paragraph('職務経歴書', style='Title')
    title.paragraph_format.page_break_before = True
    paragraph(doc, '記入例  架空の人物と組織' if sample else 'Shokumu keirekisho   Описание опыта', size=10, gray=True)
    field(doc, '氏名と作成日', 'ALEXEY IVANOV   2026年10月4日' if sample else '[имя и дата]', sample)
    heading(doc, '職務要約')
    paragraph(doc, '小売店で約3年間、接客、レジ対応、商品管理を担当しました。現在は日本語学校に在籍し、Web制作を学習しています。Web制作の初級職を志望しています。' if sample else '[Кратко: основной опыт, текущая деятельность и целевая роль. Только факты, которые сможешь объяснить.]')
    heading(doc, '職務経歴')
    paragraph(doc, '2021年9月から2024年12月  サンプル販売株式会社（架空）\n雇用形態は正社員。店舗での商品案内、レジ対応、品出しと在庫確認を担当しました。問い合わせ内容を記録し、必要に応じて担当者へ引き継ぎました。' if sample else '[Период, компания, формат занятости, должность. Затем конкретные задачи и твоя ответственность. Нет опыта работы — честно укажи это; проекты опиши ниже.]')
    heading(doc, '学習プロジェクト')
    paragraph(doc, '2026年5月から8月  旅行情報サイト（個人の学習課題）\nHTML、CSS、JavaScriptを使用しました。自分で画面を作成し、問い合わせフォームの必須項目チェックとスマートフォン表示を確認しました。公開サービスの業務経験ではありません。' if sample else '[Название, период, учебный или личный характер проекта. Какие задачи решал сам, какие инструменты использовал, что проверил. Укажи публичную ссылку только при наличии права её показать.]')
    heading(doc, '活かせる知識とスキル')
    paragraph(doc, 'HTMLとCSSによる基本的な画面作成、JavaScriptによる簡単な入力確認。Gitで個人の学習コードを管理しています。日本語はN3合格で、業務上の会話は引き続き学習中です。英語はB1相当の自己評価です。' if sample else '[Навыки и инструменты с конкретным уровнем применения. Языковые сертификаты отдели от самооценки и текущего обучения.]')
    heading(doc, '自己PR')
    paragraph(doc, '相手の質問を確認し、分からない点をそのままにしないことを大切にしています。接客では対応内容をメモし、学習プロジェクトでは入力エラーの条件を整理して確認しました。入社後も不明点を相談しながら、確実に業務を覚えていきたいと考えています。' if sample else '[Одна сильная сторона и конкретная ситуация, где она проявилась. Расскажи о своём действии и результате без выдуманных цифр. Объясни, чем это полезно для вакансии.]')
    paragraph(doc, 'この例の経験や資格は架空です。実際の応募には本人の事実と応募先の指定を用いてください。' if sample else 'Перед отправкой: удали инструкции, проверь даты и контакты, получи проверку японского и открой итоговый файл заново.', size=9, gray=True)


def build(sample=False):
    doc = Document()
    s = doc.sections[0]
    s.page_width, s.page_height = Inches(8.5), Inches(11)
    s.top_margin = s.bottom_margin = Inches(0.65)
    s.left_margin = s.right_margin = Inches(0.75)
    # The default Word template brings a title rule and a Japanese line grid.
    # Neither belongs in this form: the grid creates oversized line spacing and
    # pushes the final fields onto an otherwise empty page.
    for parent in (doc.styles.element, doc._element):
        for border in list(parent.iter(qn('w:pBdr'))):
            border.getparent().remove(border)
    for grid in list(s._sectPr.findall(qn('w:docGrid'))):
        s._sectPr.remove(grid)
    for name in ('Normal', 'Title', 'Subtitle', 'Heading 1', 'Heading 2'):
        style = doc.styles[name]
        style.font.name = FONT
        style.font.color.rgb = RGBColor(0, 0, 0)
        fonts = style.element.get_or_add_rPr().rFonts
        for attr in ('asciiTheme', 'hAnsiTheme', 'eastAsiaTheme', 'cstheme'):
            fonts.attrib.pop(qn('w:' + attr), None)
        fonts.set(qn('w:eastAsia'), EAST_ASIA)
        snap = OxmlElement('w:snapToGrid')
        snap.set(qn('w:val'), '0')
        style.element.get_or_add_pPr().append(snap)
    doc.styles['Normal'].font.size = Pt(11)
    doc.styles['Normal'].paragraph_format.line_spacing = 1.12
    doc.styles['Normal'].paragraph_format.space_after = Pt(6)
    doc.styles['Title'].font.size = Pt(22)
    doc.styles['Title'].font.bold = True
    doc.styles['Title'].paragraph_format.space_after = Pt(8)
    doc.styles['Heading 1'].font.size = Pt(12)
    doc.styles['Heading 1'].font.bold = True
    doc.styles['Heading 1'].paragraph_format.space_before = Pt(9)
    doc.styles['Heading 1'].paragraph_format.space_after = Pt(5)
    doc.styles['Heading 1'].paragraph_format.keep_with_next = True
    doc.core_properties.title = 'Японское резюме ' + ('Заполненный пример' if sample else 'Шаблон для заполнения')
    doc.core_properties.subject = 'Rirekisho and shokumu keirekisho with Russian guidance'
    doc.core_properties.author = 'Japan Start Guide'
    doc.core_properties.last_modified_by = 'Japan Start Guide'
    doc.core_properties.created = datetime(2026, 10, 4, tzinfo=timezone.utc)
    doc.core_properties.modified = datetime(2026, 10, 8, tzinfo=timezone.utc)
    instructions(doc, sample)
    rirekisho(doc, sample)
    career(doc, sample)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    path = OUTPUT / ('japan-resume-example-v1.docx' if sample else 'japan-resume-template-v1.docx')
    doc.save(path)
    with ZipFile(path) as package:
        assert package.testzip() is None
        assert not any('vba' in name.lower() for name in package.namelist())
        for name in package.namelist():
            if name.endswith(('.xml', '.rels')):
                xml = etree.fromstring(package.read(name))
                if name.endswith('.rels'):
                    assert not xml.xpath('//*[@TargetMode="External"]')
        xml = etree.fromstring(package.read('word/document.xml'))
        assert len(xml.xpath('//w:pageBreakBefore', namespaces={'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'})) == 2
    print(f'{path.name}: {path.stat().st_size} bytes; OOXML valid; no macros or external resources')


if __name__ == '__main__':
    build()
    build(sample=True)
