# DIANOS

## اجرا (Node.js 18+)
    node server.js set-password
    node server.js
سپس http://localhost:3000 را باز کن. پنل: دکمه‌ی «ورود ادمین» پایین صفحه، نام کاربری admin.

## انتشار
- هاست باید Node.js و دیسک ماندگار داشته باشد (داده‌ها و ویدئوها در data/ هستند).
- دستور اجرا: npm start
- متغیرها: ADMIN_PASSWORD (جایگزین set-password)، ADMIN_USER، DATA_DIR، PORT
- پشت پراکسی هاست: TRUST_PROXY=1
- فقط با HTTPS منتشر کن. از data/ نسخه‌ی پشتیبان بگیر.
