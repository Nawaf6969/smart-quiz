# كويز ذكي | Smart Quiz

**Made by [Nawaf](https://github.com/Nawaf6969)**

حوّل محاضراتك (PDF أو Word أو PowerPoint أو نص) إلى اختبار بالذكاء الاصطناعي، واعرف وين تحتاج تراجع.

Turn lecture files into AI-written exams, practice and flashcards. Arabic and English.

![Home](docs/home.png)

![Question](docs/question.png)

![Fill in the blank](docs/blank.png)

![Match the pairs](docs/match.png)

## التشغيل | Run

### ويندوز | Windows

1. [نزّل التطبيق](https://github.com/Nawaf6969/smart-quiz/archive/refs/heads/main.zip).
2. كلك يمين على الملف، ثم **استخراج الكل**.
3. افتح المجلد واضغط مرتين على **Install.bat**.

ينزّل كل المطلوب لحاله، يحط أيقونة «كويز ذكي» على سطح المكتب، ويفتح التطبيق. ما تحتاج تثبّت بايثون. بعدها افتحه من
الأيقونة، ويقفل لحاله بعد عشر دقائق من تسكير الصفحة.

إذا طلعت لك شاشة زرقا من ويندوز: **مزيد من المعلومات** ثم **تشغيل على أي حال**. تطلع لأي برنامج ما له شهادة مدفوعة.

*[Download](https://github.com/Nawaf6969/smart-quiz/archive/refs/heads/main.zip), right-click the file and choose
**Extract All**, then double-click **Install.bat**. It downloads what it needs, puts an icon on the desktop and opens
the app. You do not need Python. If Windows shows a blue warning, choose **More info**, then **Run anyway**: it appears
for programs without a paid certificate.*

للتحديث: نزّل النسخة الجديدة وافتح Install.bat مرة ثانية، واختباراتك تبقى. للحذف: احذف الأيقونة والمجلد
`%LOCALAPPDATA%\SmartQuiz`. *To update, download again and open Install.bat; your quizzes stay. To remove the app, delete
the icon and that folder.*

### ماك ولينكس | macOS and Linux

يحتاج بايثون 3.10 أو أحدث. *Needs Python 3.10 or newer.*

```bash
pip install -r requirements.txt
python app.py
```

يفتح على http://localhost:8600. جرّب الاختبار الجاهز بدون أي مفتاح. *Opens by itself. The ready-made quiz needs no key.*

Generating questions needs an [Anthropic API key](https://console.anthropic.com). Type it on the last step or set
`ANTHROPIC_API_KEY`. The key stays in the browser tab and is never written to disk. Without a key, choose
“No key? Use any chatbot” on that step.

## الميزات | Features

- **خطوة خطوة:** نوع الاختبار، المادة، الصعوبة، شكل الأسئلة، ثم المفتاح. *One question per page.*
- **اختبار حقيقي، مذاكرة، بطاقات.** *Timed exam, practice with explanations, flashcards.*
- **خمسة أنواع أسئلة:** اختيار من متعدد، صح أو خطأ، إجابة قصيرة، أكمل الفراغ، ووصّل الإجابات. الأخيران ينحطون بس لما
  المادة تناسبهم. *Five question types. Blanks and matching are used only where the material suits them.*
- **أخطائي:** أخطاؤك ترجع لك بعد 1 و3 و7 و16 يوم. *Spaced review of missed questions.*
- **تقدمي ومكتبتي:** نتائجك ومواضيعك الضعيفة، وكل اختبار ينحفظ. *Progress and saved quizzes.*
- **تصدير:** ورقة للطباعة، PDF، بطاقات Anki، وكود مشاركة. *Printable paper, PDF, Anki, share codes.*
- **إعدادات:** الصوت ومستواه، الحركة، ألوان ليلية أو نهارية هادية. *Sound, motion and colours.*

مفاتيح الاختصار: من 1 إلى 6 للإجابة، وإنتر للتصحيح، والأسهم للتنقل، ومسافة لقلب البطاقة.

## Data

Quizzes, history and mistakes are JSON files in `~/.smart_quiz`, the same place version 8 used, so nothing is lost.
Set `SMART_QUIZ_DATA` to use another folder and `SMART_QUIZ_PORT` for another port.

The server only answers this computer. It has no accounts yet, so do not put it on a public server.

## Development

```bash
pip install -r requirements.txt -r requirements-dev.txt
python -m pytest
```

The tests talk to a local stand-in for the API, so they need no key and cost nothing. The site has no build step.

| Path | Purpose |
|---|---|
| `smart_quiz/quiz.py` | Rules: validation, scoring, review schedule, share codes |
| `smart_quiz/ai.py` | Prompts and Claude API calls |
| `smart_quiz/server.py` | The JSON API and the site's files |
| `smart_quiz/i18n.py` | Interface text in both languages |
| `Install.bat`, `windows/install.ps1` | The Windows installer |
| `web/js/` | Screens: `home`, `wizard`, `quiz`, `result`, `saved` |
| `web/js/parts.js` | Blanks to fill and pairs to match |
| `web/js/buddy.js`, `backdrop.js`, `sound.js` | The character, the living background, the sounds |

The bundled Baloo Bhaijaan 2 and IBM Plex Sans Arabic fonts are under the SIL Open Font License (see `web/fonts`).

## الحقوق | License

© 2026 نواف. جميع الحقوق محفوظة. استخدمه وعدّل عليه وشاركه مجاناً، بس خلّ اسم نواف وحقوقه موجودة. ممنوع تحط اسمك
كصاحب التطبيق أو تبيعه بدون إذن.

Copyright (c) 2026 Nawaf. All rights reserved. Free to use, change and share as long as the notices and the "made by
Nawaf" credit stay. You may not present it as your own work or sell it without permission. See [LICENSE](LICENSE).
