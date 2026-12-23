# Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
# Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
# AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

"""A ready quiz, so the app can be tried without a key."""

from .i18n import tr
from .quiz import new_quiz, normalize_all

_AR = [
    dict(type="mcq", topic="التذكّر", question="أي طريقة تثبّت المعلومة أكثر قبل الاختبار؟",
         options=["إعادة قراءة الملخص", "اختبار نفسك بدون النظر للمادة", "تلوين السطور المهمة", "نسخ الملخص بخط اليد"], correct=1,
         explanation="استرجاع المعلومة من الذاكرة يقوّيها أكثر من رؤيتها مرة ثانية، لأن القراءة المتكررة تعطي إحساساً بالإتقان فقط."),
    dict(type="tf", topic="توزيع المذاكرة", question="مذاكرة ساعة يومياً لخمسة أيام أفضل للتذكّر طويل المدى من خمس ساعات في يوم واحد.", correct=True,
         explanation="توزيع المذاكرة على أيام يعطي الدماغ فرصة يثبّت المعلومة بين الجلسات."),
    dict(type="mcq", topic="توزيع المذاكرة", question="متى يكون أفضل وقت لمراجعة معلومة تعلمتها؟",
         options=["بعد دقيقة من تعلمها", "لما تبدأ تنساها", "ليلة الاختبار فقط", "بعد الاختبار"], correct=1,
         explanation="المراجعة عند بداية النسيان تتطلب جهداً في التذكّر، وهذا الجهد هو اللي يثبّتها."),
    dict(type="fill", topic="التذكّر", question="لما تختبر نفسك تسترجع المعلومة من ____، وهذا يثبّتها أكثر من إعادة ____.",
         options=["القراءة", "النوم", "الذاكرة", "الراحة"], correct=[2, 0],
         explanation="كل مرة تسترجع فيها المعلومة من ذاكرتك يصير الوصول لها أسهل. إعادة القراءة ما تدرّبك على هذا."),
    dict(type="match", topic="طرق المذاكرة", question="وصّل كل طريقة مذاكرة بوصفها.",
         left=["الاسترجاع", "التوزيع", "التنويع", "الشرح"],
         right=["تخلط أكثر من موضوع في الجلسة", "تعلّم الفكرة لشخص ثاني بكلامك", "تختبر نفسك بدون النظر للمادة",
                "تقسم المذاكرة على كم يوم"], correct=[2, 3, 0, 1],
         explanation="الأربع كلها تخليك تشتغل على المعلومة بدل ما تمر عليها بعينك، وعشان كذا تثبت أكثر."),
    dict(type="tf", topic="النوم", question="السهر ليلة الاختبار للمذاكرة يعوّض قلة النوم.", correct=False,
         explanation="الذاكرة تثبت أثناء النوم، والسهر يضعف التركيز وقت الاختبار."),
    dict(type="mcq", topic="وقت الاختبار", question="واجهت سؤالاً صعباً في بداية الاختبار. وش أفضل تصرف؟",
         options=["تبقى عليه إلى أن تحله", "تعلّمه وترجع له بعد الأسئلة السهلة", "تختار أي إجابة وتنساه", "تترك باقي الأسئلة"], correct=1,
         explanation="تضمن درجات الأسئلة السهلة أولاً، وترجع للصعب بوقت معروف."),
]
_EN = [
    dict(type="mcq", topic="Recall", question="Which method fixes information best before an exam?",
         options=["Re-reading the summary", "Testing yourself without looking", "Highlighting key lines", "Copying notes by hand"], correct=1,
         explanation="Pulling a fact out of memory strengthens it more than seeing it again. Re-reading mostly feels like mastery."),
    dict(type="tf", topic="Spacing", question="One hour a day for five days beats five hours in one day for long-term memory.", correct=True,
         explanation="Spreading study over days lets memories settle between sessions."),
    dict(type="mcq", topic="Spacing", question="When is the best time to review something you learned?",
         options=["One minute later", "When you start to forget it", "Only the night before", "After the exam"], correct=1,
         explanation="Recalling something that is fading takes effort, and that effort is what fixes it."),
    dict(type="fill", topic="Recall", question="Testing yourself pulls a fact out of ____, which fixes it better than ____ it again.",
         options=["reading", "sleep", "memory", "losing"], correct=[2, 0],
         explanation="Each time you pull a fact out of memory it gets easier to reach. Re-reading does not train that."),
    dict(type="match", topic="Study methods", question="Match each study method to what you do.",
         left=["Recall", "Spacing", "Mixing", "Teaching"],
         right=["Study several topics in one session", "Explain the idea to someone in your own words",
                "Test yourself without looking", "Split the work over several days"], correct=[2, 3, 0, 1],
         explanation="All four make you work with the information instead of running your eyes over it."),
    dict(type="tf", topic="Sleep", question="Studying all night before the exam makes up for lost sleep.", correct=False,
         explanation="Memories settle during sleep, and a sleepless night hurts focus in the exam."),
    dict(type="mcq", topic="Exam time", question="You hit a hard question early in the exam. What is the best move?",
         options=["Stay until you solve it", "Flag it and return after the easy ones", "Pick anything and forget it", "Leave the rest"], correct=1,
         explanation="You secure the easy marks first, then return with a known amount of time."),
]


def demo_quiz(lang):
    quiz = new_quiz(normalize_all(_AR if lang == "ar" else _EN, lang), tr(lang, "demo_title"), lang, "easy")
    return {**quiz, "id": f"demo-{lang}"}
