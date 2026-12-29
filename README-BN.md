# MAJ World Image Link Shortener

ছবি + Destination URL দিয়ে ছোট লিংক তৈরি করে। Facebook crawler-কে Open Graph image/title/description দেখায়; সাধারণ ভিজিটর লিংকে ক্লিক করলে Destination URL-এ redirect হয়।

## Windows PC-তে চালানো

1. Node.js LTS ইনস্টল করো: https://nodejs.org/
2. ZIP Extract করো।
3. প্রজেক্ট ফোল্ডারে File Explorer-এর address bar-এ `cmd` লিখে Enter দাও।
4. কমান্ড চালাও:
   ```bash
   npm install
   ```
5. `npm run dev` চালাও।
6. Desktop window খুলবে। প্রথমে Admin Login-এ যাও।

ডিফল্ট Admin Password: `ChangeThisPassword123!`

**প্রথমবারই পাসওয়ার্ড পরিবর্তন করো।** Windows-এ চালানোর আগে CMD-তে:
```bat
set ADMIN_PASSWORD=তোমার_শক্তিশালী_পাসওয়ার্ড
npm run dev
```

## Windows Installer বানানো

```bash
npm install
npm run build:win
```
Installer `dist` ফোল্ডারে তৈরি হবে।

## অনলাইনে Website হিসেবে চালানো

1. GitHub-এ এই প্রজেক্টের repository তৈরি করে ফাইলগুলো upload করো।
2. Render-এ Node Web Service হিসেবে deploy করো (Render Dashboard-এ repository connect করো)।
3. Environment Variables সেট করো:
   - `ADMIN_PASSWORD` = শক্তিশালী আলাদা পাসওয়ার্ড
   - `SESSION_SECRET` = দীর্ঘ random secret
   - `PUBLIC_BASE_URL` = Render-এর HTTPS URL, যেমন `https://your-app.onrender.com`
4. Persistent Disk `/opt/render/project/src/data`-এ mount থাকতে হবে, কারণ JSON database এবং session store সেখানে থাকে।
5. Deploy শেষ হলে `https://your-app.onrender.com/admin/login` খোলো।

Render-এর free tier-এ persistent disk/always-on সুবিধা নাও থাকতে পারে; production ব্যবহারে persistent storage-সহ paid hosting লাগতে পারে। Custom domain পরে DNS থেকে যুক্ত করা যাবে। শুরুতে Render-এর free subdomain ব্যবহার করা যায়, তবে hosting plan-এর বর্তমান সীমা দেখে নেবে।

## Facebook Preview টেস্ট

- Admin Panel থেকে image, title, description, destination দিয়ে Generate করো।
- তৈরি হওয়া HTTPS short link Facebook পোস্টে দাও।
- Facebook Sharing Debugger-এ URL দিয়ে Scrape Again করলে cached preview refresh হতে পারে: https://developers.facebook.com/tools/debug/
- Facebook crawler যেন URL ও image-এ public HTTPS access পায়। Image URL সরাসরি public হতে হবে।

## গুরুত্বপূর্ণ সীমাবদ্ধতা

- Facebook preview-এর জন্য short link-টি public internet-এ থাকতে হবে; localhost link কাজ করবে না।
- Facebook-এর cache-এর কারণে নতুন ছবি সঙ্গে সঙ্গে নাও দেখাতে পারে।
- এই starter project-এ image limit 5 MB; GIF-ও অনুমোদিত।
- Admin login single-admin basic session login। Public launch-এর আগে strong password, HTTPS hosting, backup, rate limiting, CSRF protection এবং image moderation যোগ করা উচিত।
- Windows app-এর local data এবং online website-এর data আলাদা থাকবে; দুটো স্বয়ংক্রিয়ভাবে sync হয় না।
- `PUBLIC_BASE_URL` অনলাইন deployment-এ অবশ্যই সঠিক HTTPS domain হবে।
