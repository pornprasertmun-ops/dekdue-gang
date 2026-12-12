-- DEKDUE GANG: API สำหรับลบรอบรายสัปดาห์ (Admin only)
-- วิธีใช้: Supabase Dashboard > SQL Editor > New query > วางทั้งหมด > Run
-- การลบรอบจะลบ payments ของรอบนั้นตาม ON DELETE CASCADE
-- ระบบไม่อนุญาตให้ลบรอบสุดท้าย เพื่อให้ Dashboard ยังมีรอบให้แสดง

CREATE OR REPLACE FUNCTION public.api_admin_delete_cycle(
    p_token UUID,
    p_cycle_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_session RECORD;
    v_cycle RECORD;
    v_fallback RECORD;
    v_payment_count INT;
BEGIN
    SELECT * INTO v_session FROM public._verify_session(p_token, TRUE);

    -- ป้องกันการลบรอบพร้อมกันหลายคำสั่ง
    LOCK TABLE public.weekly_cycles IN EXCLUSIVE MODE;

    SELECT * INTO v_cycle
    FROM public.weekly_cycles
    WHERE id = p_cycle_id
    FOR UPDATE;

    IF v_cycle IS NULL THEN
        RAISE EXCEPTION 'ไม่พบรอบที่ต้องการลบ';
    END IF;

    IF (SELECT COUNT(*) FROM public.weekly_cycles) <= 1 THEN
        RAISE EXCEPTION 'ไม่สามารถลบรอบสุดท้ายได้ ต้องเหลือรอบอย่างน้อย 1 รอบ';
    END IF;

    SELECT COUNT(*) INTO v_payment_count
    FROM public.payments
    WHERE cycle_id = p_cycle_id;

    -- หากกำลังลบรอบปัจจุบัน ให้เลือกรอบล่าสุดที่เหลือเป็นรอบปัจจุบันก่อน
    IF v_cycle.is_current THEN
        SELECT * INTO v_fallback
        FROM public.weekly_cycles
        WHERE id <> p_cycle_id
        ORDER BY cycle_number DESC
        LIMIT 1
        FOR UPDATE;

        UPDATE public.weekly_cycles
        SET is_current = FALSE
        WHERE is_current = TRUE;

        UPDATE public.weekly_cycles
        SET is_current = TRUE, closed_at = NULL
        WHERE id = v_fallback.id;
    END IF;

    -- บันทึกประวัติก่อนลบ เพื่อเก็บว่าใครลบรอบใดและมีรายการชำระเงินกี่รายการ
    INSERT INTO public.audit_logs (actor, action_type, before_data, after_data)
    VALUES (
        v_session.actor_label,
        'ลบรอบรายสัปดาห์',
        jsonb_build_object(
            'id', v_cycle.id,
            'cycle_number', v_cycle.cycle_number,
            'title', v_cycle.title,
            'required_amount', v_cycle.required_amount,
            'is_current', v_cycle.is_current,
            'payment_count', v_payment_count
        ),
        jsonb_build_object(
            'deleted', TRUE,
            'deleted_at', NOW(),
            'new_current_cycle', CASE WHEN v_cycle.is_current THEN v_fallback.title ELSE NULL END
        )
    );

    DELETE FROM public.weekly_cycles
    WHERE id = p_cycle_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'deleted_cycle_id', p_cycle_id,
        'deleted_payment_count', v_payment_count,
        'new_current_cycle_id', CASE WHEN v_cycle.is_current THEN v_fallback.id ELSE NULL END
    );
END;
$$;

REVOKE ALL ON FUNCTION public.api_admin_delete_cycle(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.api_admin_delete_cycle(UUID, UUID) TO anon, authenticated;
