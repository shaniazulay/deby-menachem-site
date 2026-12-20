# מערכת התורים על Cloudflare (Workers + D1)

גרסה נוספת של אותה מערכת, שרצה כולה ב-Cloudflare: האתר והשרת על **Workers**, והנתונים ב-**D1**.
האתר של דבי ממשיך לרוץ על Vercel + Supabase ולא מושפע: שני המסלולים חיים באותו קוד.

## מה נוסף לקוד

| קובץ | תפקיד |
|---|---|
| `cloudflare/worker.js` | נקודת הכניסה. מריץ את אותן שש פונקציות מ-`api/` דרך מתאם קטן, ומפעיל את המשימות היומיות |
| `cloudflare/schema.sql` | הטבלאות בפורמט של D1 (אותן 7 טבלאות כמו ב-`supabase/schema.sql`) |
| `cloudflare/_headers` | כותרות האבטחה וה-cache של הקבצים הסטטיים (אותם ערכים כמו ב-`vercel.json`) |
| `wrangler.toml` | התצורה: שם ה-Worker, בסיס הנתונים, המשימות היומיות |
| `scripts/build-cf.mjs` | אוסף **רק** את הקבצים הציבוריים ל-`.cf-dist/` (רשימה סגורה, כדי שקוד שרת וסודות לא יעלו בטעות) |
| `lib/booking/store.js` | נוסף חיבור שלישי, `d1Store`, לצד Supabase וקובץ ה-JSON המקומי |
| `tests/d1.test.js` | בדיקות של החיבור ל-D1 מול הטבלאות האמיתיות |

## הרצה מקומית (בלי חשבון Cloudflare)

```powershell
npx wrangler@4 d1 execute booking-demo --local --file=cloudflare/schema.sql
```

```powershell
npm run cf:dev
```

האתר עולה ב-http://localhost:8787. הסיסמאות המקומיות בקובץ `.dev.vars` (לא בגיט, לא לצטט).

## הקמת לקוח חדש

**מה שרק בעלת החשבון עושה:** פתיחת חשבון Cloudflare, אישור ההתחברות בדפדפן, והקלדת הסיסמאות.

1. התחברות (נפתח דפדפן לאישור):

```powershell
npx wrangler@4 login
```

2. יצירת בסיס נתונים באירופה. הפקודה מדפיסה `database_id`:

```powershell
npx wrangler@4 d1 create booking-<שם-הלקוח> --location weur
```

3. ב-`wrangler.toml`: לעדכן `name`, `database_name` ו-`database_id`.

4. יצירת הטבלאות:

```powershell
npx wrangler@4 d1 execute booking-<שם-הלקוח> --remote --file=cloudflare/schema.sql
```

5. הסודות. כל פקודה מבקשת להקליד את הערך, והוא לא נשמר בקוד:

```powershell
npx wrangler@4 secret put ADMIN_PASSWORD
```

```powershell
npx wrangler@4 secret put ADMIN_SECRET
```

`ADMIN_SECRET` חייב להיות באורך 32 תווים לפחות. אופציונליים: `SITE_URL` (נדרש לתזכורות האוטומטיות), `CRON_SECRET`, `RESEND_API_KEY`, `NOTIFY_EMAIL`, `GOOGLE_*`, `WA_*`.

6. העלאה:

```powershell
npm run cf:deploy
```

מתקבלת כתובת שמסתיימת ב-`workers.dev`. דומיין מחברים מלוח הבקרה של Cloudflare.

## הבדלים מול Vercel + Supabase

- **שירותים:** ב-Supabase הטיפולים של דבי נזרעים בטבלה. ב-D1 הטבלה מתחילה ריקה והמערכת מציגה את ברירות המחדל שבקוד (`DEFAULT_SERVICES`), עד העריכה הראשונה בממשק הניהול. ללקוח חדש צריך להחליף את ברירות המחדל.
- **משימות יומיות:** מופעלות ישירות (Cron Triggers), לא דרך כתובת `/api/cron`. הכתובת עדיין קיימת ודורשת `CRON_SECRET`.
- **כתובת הלקוחה:** נלקחת מ-`CF-Connecting-IP`. כותרות `X-Forwarded-*` שנשלחות מהדפדפן נמחקות.

## מה נבדק (20/12/2026, הרצה מקומית עם wrangler dev ו-D1 מקומי)

- 17 בדיקות אוטומטיות (`npm test`), מתוכן 3 על החיבור ל-D1 מול `cloudflare/schema.sql`.
- 19 בדיקות זרימה מול השרת המקומי (`node scripts/cf-smoke.mjs`, כשהשרת רץ): זימון, חסימת תור כפול, עמוד התור האישי, כניסת מנהלת, התראת תור חדש, שובר (מימוש פעם אחת, והחזרה אחרי ביטול), חסימת יום, ביטול מצד המנהלת ומצד הלקוחה, יציאה.
- בקשה ממקור זר נדחית, גם עם כותרת `X-Forwarded-Host` מזויפת.
- כותרות האבטחה וה-cache של הקבצים הסטטיים, והפניה מ-`/booking` ל-`/booking/`.
- קבצים פרטיים (`lib/`, `api/`, `.dev.vars`, `.env.local`, `wrangler.toml`, `CLAUDE.md`) מחזירים 404.
- עמוד הזימון נטען בדפדפן ברוחב טלפון, בלי שגיאות בקונסול.

## תקלה ידועה בהרצה מקומית ב-Windows

`wrangler dev` קורס ("write EOF" או "access violation") כשבמחשב מותקנת גרסה ישנה של Microsoft Visual C++ Redistributable (חסר `vcruntime140_1.dll`). הפתרון הנקי: להתקין את הגרסה העדכנית (x64) מאתר מיקרוסופט. במחשב הזה נעשה מעקף זמני: שלושה קובצי DLL חתומים של מיקרוסופט הועתקו מתיקיית Edge לתיקיית `workerd` שבמטמון של npx, והמעקף ייעלם כשהמטמון יתנקה. זה נוגע רק להרצה מקומית, לא להעלאה ל-Cloudflare.

## עותק הניסיון באוויר (20/12/2026)

- כתובת: https://booking-demo.shani-studio.workers.dev (Worker `booking-demo`, בסיס נתונים D1 `booking-demo` באזור WEUR, בחשבון Cloudflare של המשתמשת; תת-הדומיין של החשבון: `shani-studio`).
- מציג כרגע את המותג והשירותים של דבי, ומסומן `noindex` (שורה ב-`cloudflare/_headers`, להסיר כשעוברים לדומיין אמיתי).
- נבדק מול הכתובת החיה (`node scripts/cf-live-check.mjs <כתובת>`, 29 בדיקות): דף הבית, כותרות אבטחה, הפניה, 11 קבצים פרטיים שמחזירים 404, שירותים וזמינות מ-D1, זימון, חסימת תור כפול, דחיית מקור זר, עמוד התור האישי, ביטול עצמי, ושהניהול וה-cron דורשים הרשאה. דף הבית נפתח מלמעלה בלי שגיאות, ומסך הכניסה לניהול נטען.
- לא נבדק באוויר: כניסה לניהול עם הסיסמה (רק המשתמשת יודעת אותה), ומה שמופיע תחת "מה עוד לא נבדק".

## הרצת wrangler במחשב הזה

- **Avast:** האנטי-וירוס סורק תעבורה מוצפנת, ו-wrangler נכשל ("fetch failed" או UNABLE_TO_VERIFY_LEAF_SIGNATURE). עובד רק כשמריצים עם `$env:NODE_OPTIONS = '--use-system-ca'` לפני הפקודה, בטרמינל של המשתמשת. הפקודות האלה מורצות על ידה, לא על ידי Claude.
- **איטיות:** כל פקודת `npx wrangler` לוקחת כאן 3 עד 4 דקות עד שהיא מתחילה.
- **שאלות של הכלי:** בהעלאה ראשונה בחשבון הוא מבקש לרשום תת-דומיין של workers.dev ולאשר.

## מה עוד לא נבדק

- סנכרון ליומן גוגל, מייל התראה (Resend) ותזכורות וואטסאפ לא נבדקו על Workers.
- מגבלות המסלול החינמי ותנאי השימוש המסחרי: לבדוק באתר Cloudflare לפני לקוח משלם.
