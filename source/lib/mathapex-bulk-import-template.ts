/** Download a ready-made ZIP package for non-technical bulk question import. */

import JSZip from "jszip"

const SIMPLE_TEMPLATE_CSV = `\uFEFFquestion,questionAr,questionImage,type,optionA,optionB,optionC,optionD,optionAImage,optionBImage,optionCImage,optionDImage,correctAnswer,category,difficulty,points
"What is 2 + 2?","كم ناتج ٢ + ٢؟",,multiple_choice,3,4,5,6,,,,,B,EST2,easy,5
"Look at the diagram","انظر إلى الرسم",sample-question.png,multiple_choice,10,20,30,40,,,,,A,SAT,medium,5
,,sample-graph.png,multiple_choice,,,,,chart-a.png,chart-b.png,chart-c.png,chart-d.png,C,ACT1,medium,5
"The sky is blue","السماء زرقاء",,true_false,,,,,,,,,true,EST1,easy,3
"Capital of Egypt?","عاصمة مصر؟",,short_answer,Cairo,,,,,,,,,EST2,medium,5
`

const README_EN = `MathApex Question Import Package
================================

STEP 1 — Open questions.csv in Excel (double-click the file).

STEP 2 — Fill one row per question. You do NOT need to know coding.
  • question / questionAr — question text (Arabic or English)
  • questionImage — image file name from the images folder (example: photo1.png)
  • type — multiple_choice | true_false | short_answer
  • optionA, optionB, optionC, optionD — answer choices (plain text)
  • optionAImage … optionDImage — optional image file name for each choice
  • correctAnswer — A, B, C, D (or true / false for true_false)
  • category — SAT | EST1 | EST2 | ACT1 | ACT2
  • difficulty — easy | medium | hard
  • points — number (example: 5)

STEP 3 — Put your pictures inside the images folder.
  Use the exact file names you typed in the spreadsheet.

STEP 4 — Create one ZIP file:
  • Select BOTH questions.csv AND the images folder
  • Right-click → Compress / Send to → Compressed (zipped) folder
  • Or put them inside one folder first, then zip that folder

STEP 5 — In the admin panel, click "Bulk import with images" and upload your ZIP.

Tips:
  • A question can be image-only — leave text empty and set questionImage.
  • Keep file names simple: q01.png, graph2.jpg (no special characters).
  • Delete the sample rows before importing your real questions.
`

const README_AR = `حزمة استيراد الأسئلة — MathApex
================================

الخطوة 1 — افتح ملف questions.csv في Excel (نقر مزدوج).

الخطوة 2 — اكتب سؤالاً في كل صف. لا تحتاج أي خبرة تقنية.
  • question / questionAr — نص السؤال
  • questionImage — اسم ملف الصورة من مجلد images (مثال: photo1.png)
  • type — multiple_choice | true_false | short_answer
  • optionA … optionD — خيارات الإجابة (نص عادي)
  • optionAImage … optionDImage — اسم صورة اختياري لكل خيار
  • correctAnswer — A أو B أو C أو D (أو true / false)
  • category — SAT | EST1 | EST2 | ACT1 | ACT2
  • difficulty — easy | medium | hard
  • points — عدد النقاط

الخطوة 3 — ضع صورك داخل مجلد images.
  استخدم نفس أسماء الملفات المكتوبة في الجدول.

الخطوة 4 — أنشئ ملف ZIP واحد:
  • حدّد questions.csv ومجلد images معاً
  • كليك يمين → ضغط / Compressed (zipped) folder
  • أو ضعهما في مجلد واحد ثم اضغط المجلد

الخطوة 5 — من لوحة الإدارة، اضغط «استيراد جماعي مع صور» وارفع ملف ZIP.

ملاحظات:
  • يمكن أن يكون السؤال صورة فقط — اترك النص فارغاً وحدد questionImage.
  • استخدم أسماء بسيطة: q01.png, graph2.jpg
  • احذف الصفوف التجريبية قبل الاستيراد الفعلي.
`

/** 1×1 transparent PNG used as a placeholder in the sample package. */
const PLACEHOLDER_PNG = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  ),
  (c) => c.charCodeAt(0),
)

export async function downloadQuestionBulkImportTemplate(category?: string) {
  const zip = new JSZip()
  zip.file("questions.csv", SIMPLE_TEMPLATE_CSV)
  zip.file("README-EN.txt", README_EN)
  zip.file("README-AR.txt", README_AR)
  const images = zip.folder("images")
  images?.file("sample-question.png", PLACEHOLDER_PNG)
  images?.file("sample-graph.png", PLACEHOLDER_PNG)
  images?.file("chart-a.png", PLACEHOLDER_PNG)
  images?.file("chart-b.png", PLACEHOLDER_PNG)
  images?.file("chart-c.png", PLACEHOLDER_PNG)
  images?.file("chart-d.png", PLACEHOLDER_PNG)
  images?.file(
    "PUT-YOUR-IMAGES-HERE.txt",
    category
      ? `Add your ${category} question images in this folder.\nضع صور أسئلة ${category} هنا.`
      : "Add your question images in this folder.\nضع صور الأسئلة هنا.",
  )

  const blob = await zip.generateAsync({ type: "blob" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = category ? `questions-import-${category}.zip` : "questions-import-package.zip"
  anchor.click()
  URL.revokeObjectURL(url)
}
