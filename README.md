<div align="center">

# TOAGH

**The One Arabic Games Hub**

ألعاب جماعية بالعربي للشلة، تشتغل من المتصفح.

### [العبوا الآن: toagh.github.io](https://toagh.github.io/)

<img src="shots/huroof.jpg" width="49%" alt="وصّل الحروف"> <img src="shots/lawha.jpg" width="49%" alt="لوحة التحدي">

</div>

TOAGH is a free hub of Arabic party games that run in the browser, with no download and no sign-up. Open a game on one screen, join from your phones, and play.

## الألعاب

| اللعبة | مين يلعب | الفكرة |
| --- | --- | --- |
| [جيب الجواب](https://toagh.github.io/jawab.html) | 1 إلى 16 لاعب، كل واحد من جواله | الكل ضد الكل، والأسرع ياخذ نقاط أكثر |
| [لوحة التحدي](https://toagh.github.io/lawha.html) | فريقين على شاشة وحدة | لوحة فئات من 200 إلى 600 نقطة، وثلاث مساعدات لكل فريق |
| [وصّل الحروف](https://toagh.github.io/huroof.html) | فريقين، والجوالات أزرار | الأسرع يجاوب، وأول فريق يوصّل ضلعيه يفوز |

## المميزات

- غرف بالرمز أو الكود، ويدخلها اللاعبون من متصفح الجوال.
- 12 فئة وأكثر من 1200 سؤال، وتختارون كم فئة تلعبون.
- كل جهاز يتذكر الأسئلة اللي طلعت عليه ويقدّم الجديد، ومعها زر «سؤال ثاني».
- تكتبون فئات بأسئلتكم من داخل جيب الجواب.
- ستة ثيمات تتبدل في نص اللعبة بدون ما تضيع.

## التشغيل على جهازك

المشروع صفحات ثابتة: HTML وCSS وJavaScript، بدون خطوة بناء. شغّلوه بأي خادم ملفات:

```sh
git clone https://github.com/toagh/toagh.github.io.git
cd toagh.github.io
python3 -m http.server 8000
```

وافتحوا `http://localhost:8000`. الغرف تحتاج إنترنت، لأن الجوالات تتصل ببعض عن طريق [PeerJS](https://peerjs.com).

## الملفات

| الملف | وش فيه |
| --- | --- |
| `index.html` | الصفحة الرئيسية |
| `play.html` | صفحة الألعاب ورمز الغرفة |
| `jawab.html`، `lawha.html`، `huroof.html` | الألعاب |
| `games.js` | قائمة الألعاب اللي تقرأها الصفحتين |
| `bank.js` | كل الأسئلة |
| `seen.js` | ذاكرة الأسئلة اللي ما تتكرر |
| `cats.js` | اختيار الفئات |
| `room.js` | غرف الجوالات |
| `poster.js`، `themes.css` | الثيمات والحركة |
| `common.js`، `common.css` | الأدوات والشكل المشترك |
| `art.js` | الأيقونات والشخصيات |
| `shots/` | صور الألعاب |

## إضافة لعبة

1. سوّوا صفحة اللعبة، واستخدموا فيها `common.css` و`themes.css` و`poster.js` عشان تلبس الثيمات الستة.
2. حمّلوا `seen.js` وحطوا زر «سؤال ثاني».
3. أضيفوا سطر واحد في `games.js`، وتطلع في الصفحة الرئيسية وصفحة الألعاب.

## النشر

GitHub Pages ينشر فرع `main` مباشرة. أي تعديل يوصل الفرع يطلع على الموقع خلال دقائق.
