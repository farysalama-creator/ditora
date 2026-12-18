/*
# Secure restaurant receipt submission

1. Overview
- Adds the only client-facing path for attaching a receipt after a restaurant order is created.

2. Function
- `attach_order_receipt(p_order_id, p_receipt_path)` verifies the order is still waiting for payment, verifies that the storage path belongs to that order, and changes the order to `payment_review`.

3. Security
- The function is security definer with a fixed search path.
- It accepts signed-in owners of an order and guest orders whose UUID is supplied by the checkout flow; it never grants direct client UPDATE access to order status or totals.
- It is callable by anon and authenticated because guest checkout is supported.

4. Important notes
- Receipt files remain in the private `receipts` bucket.
- Owner/admin users continue to review and confirm payments through their dashboard.
*/

CREATE OR REPLACE FUNCTION public.attach_order_receipt(
  p_order_id uuid,
  p_receipt_path text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  IF p_receipt_path IS NULL OR p_receipt_path NOT LIKE 'orders/' || p_order_id::text || '/%' THEN
    RAISE EXCEPTION 'Invalid receipt path';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id AND status = 'pending_payment';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order is not ready for receipt';
  END IF;

  IF v_order.user_id IS NOT NULL AND v_order.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Order is not accessible';
  END IF;

  UPDATE public.orders
  SET receipt_url = p_receipt_path, status = 'payment_review'
  WHERE id = p_order_id;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.attach_order_receipt(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.attach_order_receipt(uuid, text) TO anon, authenticated;
