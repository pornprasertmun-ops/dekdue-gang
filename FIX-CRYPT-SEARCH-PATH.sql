-- DEKDUE GANG: แก้ปัญหา crypt(text,text) / gen_salt(text) not found
-- สาเหตุ: pgcrypto อยู่ใน schema extensions แต่ฟังก์ชัน RPC กำหนด search_path แค่ public
-- รันสคริปต์นี้ครั้งเดียวใน Supabase > SQL Editor > Run

BEGIN;

-- api_login มี signature (text, text, text) ตามผลตรวจใน Supabase ของโปรเจกต์
ALTER FUNCTION public.api_login(text, text, text)
  SET search_path = public, extensions;

-- api_admin_change_password มี signature (uuid, text, text, text)
ALTER FUNCTION public.api_admin_change_password(uuid, text, text, text)
  SET search_path = public, extensions;

COMMIT;

-- ตรวจสอบค่าที่ตั้งไว้ ต้องเห็น search_path=public, extensions ของทั้งสองฟังก์ชัน
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  p.proconfig AS function_settings
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('api_login', 'api_admin_change_password')
ORDER BY p.proname;
