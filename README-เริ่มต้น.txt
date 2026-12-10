DEKDUE GANG — วิธีเชื่อม Supabase และเปิดเว็บไซต์

ไฟล์นี้เป็นหน้าเว็บที่เรียกใช้ RPC functions จาก SQL schema ของ DEKDUE-GANG

ขั้นตอนตั้งค่า (ทำบนมือถือได้ แต่ใช้คอมสะดวกกว่า):
1) เปิด Supabase Dashboard > Project Settings > API (หรือ API Keys)
2) คัดลอก Project URL และ Publishable key (หรือ legacy anon/public key)
3) เปิดไฟล์ config.js ด้วย text editor
4) แทนที่ค่า SUPABASE_URL และ SUPABASE_ANON_KEY ด้วยค่าจริง
   - URL ตัวอย่างรูปแบบ: https://xxxxxxxx.supabase.co
   - ใช้เฉพาะ Publishable/anon key ที่ตั้งใจให้ frontend ใช้
   - ห้ามใช้ sb_secret_ หรือ service_role key ในเว็บไซต์เด็ดขาด
5) บันทึกไฟล์ แล้วอัปโหลดทั้งโฟลเดอร์นี้ไป GitHub repository
6) เปิดผ่าน static hosting เช่น Netlify หรือ Vercel โดยตั้ง root เป็นโฟลเดอร์นี้

ข้อมูลการเข้าสู่ระบบเริ่มต้นจาก SQL ที่ใช้ติดตั้ง:
- Admin password: admin@dekdue999
- Member password: dekdue1234
เปลี่ยนรหัสผ่านทันทีหลังทดสอบ โดยระบบ SQL มีฟังก์ชัน api_admin_change_password

ข้อจำกัด/สิ่งที่ต้องทราบ:
- เว็บไซต์นี้ใช้ API functions ตาม SQL schema เดิม และจะไม่เชื่อมต่อจนกว่าจะใส่ URL/key
- ระบบสมาชิกใน SQL เดิมให้รหัสผ่านสมาชิกแบบรวม และ dashboard API ส่งภาพรวมสมาชิกให้ผู้ที่ล็อกอิน role member ด้วย จึงควรปรับสิทธิ์/การแสดงผลก่อนเปิดให้สมาชิกทั่วไปใช้งาน หากต้องการให้สมาชิกเห็นเฉพาะข้อมูลของตน
- SQL เดิมมีฟังก์ชันจ่ายเงินแบบส่งครบตามยอดที่กำหนด ไม่รองรับบันทึกยอดบางส่วนหลายครั้งในรอบเดียว
- ห้ามเผยแพร่ secret key, service_role key หรือรหัสผ่านผู้ดูแล
