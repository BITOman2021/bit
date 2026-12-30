CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pgcrypto;
--> statement-breakpoint
-- A physical room can never have two overlapping stays or blocks.
ALTER TABLE room_allocations ADD CONSTRAINT room_no_overlap EXCLUDE USING gist (room_id WITH =, daterange(start_date, end_date, '[)') WITH &&);
--> statement-breakpoint
-- A hall or meeting room can never have two overlapping active bookings.
ALTER TABLE event_bookings ADD CONSTRAINT venue_no_overlap EXCLUDE USING gist (venue_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (active);
--> statement-breakpoint
CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'IMMUTABLE_RECORD: % rows cannot be changed or deleted', TG_TABLE_NAME USING ERRCODE = 'P0001'; END $$;
--> statement-breakpoint
CREATE TRIGGER immutable_charges BEFORE UPDATE OR DELETE ON charges FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_payments BEFORE UPDATE OR DELETE ON payments FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_expenses BEFORE UPDATE OR DELETE ON expenses FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_bank BEFORE UPDATE OR DELETE ON bank_transactions FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_ledger BEFORE UPDATE OR DELETE ON financial_ledger FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_invoices BEFORE UPDATE OR DELETE ON invoices FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_invoice_charges BEFORE UPDATE OR DELETE ON invoice_charges FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_closings BEFORE UPDATE OR DELETE ON daily_closings FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_audit BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_history BEFORE UPDATE OR DELETE ON reservation_history FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
CREATE TRIGGER immutable_stock_moves BEFORE UPDATE OR DELETE ON inventory_movements FOR EACH ROW EXECUTE FUNCTION forbid_change();
--> statement-breakpoint
-- TRUNCATE bypasses row triggers, so it is refused separately.
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['charges','payments','expenses','bank_transactions','financial_ledger','invoices','invoice_charges','daily_closings','audit_logs','reservation_history','inventory_movements'] LOOP
    EXECUTE format('CREATE TRIGGER no_truncate BEFORE TRUNCATE ON %I FOR EACH STATEMENT EXECUTE FUNCTION forbid_change()', t);
  END LOOP; END $$;
--> statement-breakpoint
CREATE FUNCTION ledger_hash(prev text, seq bigint, etype text, sid uuid, cat text, meth text, amt bigint, bd date) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT encode(digest(concat_ws('|', prev, seq, etype, sid, coalesce(cat,''), coalesce(meth,''), amt, to_char(bd,'YYYY-MM-DD')), 'sha256'), 'hex') $$;
--> statement-breakpoint
CREATE FUNCTION post_to_ledger() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r jsonb := to_jsonb(NEW); prev text; nseq bigint; etype text; cat text; meth text; amt bigint; bd date := NEW.business_date;
BEGIN
  IF EXISTS (SELECT 1 FROM daily_closings WHERE business_date = bd) THEN
    RAISE EXCEPTION 'DAY_CLOSED: business date % is closed', bd USING ERRCODE = 'P0001';
  END IF;
  PERFORM pg_advisory_xact_lock(727001);
  SELECT hash, seq INTO prev, nseq FROM financial_ledger ORDER BY seq DESC LIMIT 1;
  prev := coalesce(prev, 'GENESIS'); nseq := coalesce(nseq, 0) + 1;
  IF TG_TABLE_NAME = 'charges' THEN etype := CASE WHEN r->>'reversal_of' IS NULL THEN 'charge' ELSE 'charge_reversal' END; cat := r->>'category'; amt := (r->>'total')::bigint;
  ELSIF TG_TABLE_NAME = 'payments' THEN etype := r->>'kind'; meth := r->>'method'; amt := (r->>'amount')::bigint;
  ELSIF TG_TABLE_NAME = 'expenses' THEN etype := CASE WHEN r->>'reversal_of' IS NULL THEN 'expense' ELSE 'expense_reversal' END; cat := r->>'category'; meth := r->>'method'; amt := -(r->>'amount')::bigint;
  ELSE etype := r->>'kind'; meth := 'bank'; amt := (r->>'amount')::bigint * CASE WHEN r->>'kind' IN ('bank_fee','bank_debit') THEN -1 ELSE 1 END; END IF;
  INSERT INTO financial_ledger(seq, entry_type, source_table, source_id, folio_id, category, method, amount, business_date, created_by, prev_hash, hash)
  VALUES (nseq, etype, TG_TABLE_NAME, NEW.id, (r->>'folio_id')::uuid, cat, meth, amt, bd, (r->>'created_by')::uuid, prev, ledger_hash(prev, nseq, etype, NEW.id, cat, meth, amt, bd));
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER ledger_charges AFTER INSERT ON charges FOR EACH ROW EXECUTE FUNCTION post_to_ledger();
--> statement-breakpoint
CREATE TRIGGER ledger_payments AFTER INSERT ON payments FOR EACH ROW EXECUTE FUNCTION post_to_ledger();
--> statement-breakpoint
CREATE TRIGGER ledger_expenses AFTER INSERT ON expenses FOR EACH ROW EXECUTE FUNCTION post_to_ledger();
--> statement-breakpoint
CREATE TRIGGER ledger_bank AFTER INSERT ON bank_transactions FOR EACH ROW EXECUTE FUNCTION post_to_ledger();
--> statement-breakpoint
-- A room night can be billed once per reservation room (reversals excluded).
CREATE UNIQUE INDEX room_night_once ON charges (source_id, service_date) WHERE source_type = 'room_night' AND reversal_of IS NULL;
