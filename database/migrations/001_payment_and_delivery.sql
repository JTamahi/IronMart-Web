-- Доставка и оплата заказов.
-- Можно выполнять повторно: команды безопасны для уже обновлённой базы.

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delivery_fee_minor integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_method varchar(20) NOT NULL DEFAULT 'ON_RECEIPT',
  ADD COLUMN IF NOT EXISTS payment_status varchar(20) NOT NULL DEFAULT 'UNPAID';

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_fee_check,
  DROP CONSTRAINT IF EXISTS orders_payment_method_check,
  DROP CONSTRAINT IF EXISTS orders_payment_status_check;

ALTER TABLE orders
  ADD CONSTRAINT orders_fee_check CHECK (delivery_fee_minor >= 0),
  ADD CONSTRAINT orders_payment_method_check
    CHECK (payment_method IN ('ON_RECEIPT', 'ONLINE')),
  ADD CONSTRAINT orders_payment_status_check
    CHECK (payment_status IN ('UNPAID', 'PAID', 'REFUNDED'));
