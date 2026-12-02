# سایت آبمیوه

وب‌سایت تعاملی معرفی آبمیوه پرتقال، ساخته‌شده با React، TypeScript، Vite و Three.js.

## اجرای محلی

پیش‌نیاز: Node.js نسخه 22

```bash
npm install
npm run dev
```

برای ساخت نسخه انتشار:

```bash
npm run build
npm run preview
```

## انتشار خودکار روی GitHub Pages

این مخزن شامل فایل گردش‌کار GitHub Actions در `.github/workflows/deploy.yml` است.

1. تمام محتویات این پوشه را در ریشه Repository خود بارگذاری کنید (نه اینکه خود پوشه `juice_github_ready` را داخل مخزن بگذارید).
2. در GitHub وارد مخزن شوید و به **Settings → Pages** بروید.
3. در قسمت **Build and deployment**، گزینه **Source** را روی **GitHub Actions** قرار دهید.
4. به تب **Actions** بروید و اجرای workflow با نام **Deploy website to GitHub Pages** را بررسی کنید. اگر خودکار شروع نشد، آن را با **Run workflow** اجرا کنید.
5. پس از موفقیت، آدرس سایت در **Settings → Pages** نمایش داده می‌شود. معمولاً برای مخزن پروژه به شکل `https://USERNAME.github.io/REPOSITORY/` است.

## نکته امنیتی

هیچ کلید محرمانه یا فایل `.env.local` را در GitHub بارگذاری نکنید. اگر بعداً قابلیت سمت سرور یا API خصوصی اضافه شد، کلیدها باید در GitHub Secrets و روی یک backend امن نگهداری شوند.

## نکته

GitHub Pages فقط سایت استاتیک را میزبانی می‌کند. این پروژه برای خروجی فرانت‌اند با Vite ساخته می‌شود؛ قابلیت‌هایی که به سرور واقعی یا کلید API خصوصی نیاز داشته باشند، با GitHub Pages به‌تنهایی اجرا نمی‌شوند.
