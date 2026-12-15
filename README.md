# HAERS Thailand 360° Evaluation System

ระบบประเมินพนักงาน 360 องศา (ไทย–จีน) พร้อมหน้าจัดการ HRBP, การนำเข้า–ส่งออก Excel, การเข้าสู่ระบบ WeCom และฐานข้อมูล (SQLite + Supabase PostgreSQL)

## 1. ฐานข้อมูล (Database)
- **รันแบบ Local / Server (`node server.js`)**: ใช้ฐานข้อมูล **SQLite** ในตัว Node.js (`data/haers360.db` ผ่าน `db.js`) เก็บข้อมูลครบ `142` ผู้ถูกประเมิน / `320` ผู้ประเมิน / `1,415` รายการประเมิน
- **รันออนไลน์บน GitHub Pages (`*.github.io`)**:
  1. นำเข้าชุดข้อมูล `data/seed-360.json` อัตโนมัติ พร้อมรองรับ Cloud Database ผ่าน **Supabase PostgreSQL**
  2. นำไฟล์ `supabase/schema.sql` ไปรันใน Supabase SQL Editor
  3. เข้าหน้า Admin (`admin.html`) → แท็บ `07 权限与 HRBP 管理` → กรอก **Supabase Project URL** และ **Anon Key** แล้วกด `测试并同步云端数据` (หรือใส่ค่าไว้ใน `db-config.js`)

## 2. การนำขึ้น GitHub Pages
1. สร้าง Repository ใหม่บน GitHub (เช่น `haers-thailand-360`)
2. เชื่อมต่อและ Push โค้ด:
   ```bash
   git remote add origin https://github.com/wayupatyinmaroeng-lang/haers-thailand-360.git
   git push -u origin main
   ```
3. ใน GitHub Repository ไปที่ **Settings → Pages → Build and deployment → Source: GitHub Actions**
4. ระบบ `.github/workflows/pages.yml` จะ Build และเปิดเว็บให้อัตโนมัติที่ `https://wayupatyinmaroeng-lang.github.io/haers-thailand-360/`
