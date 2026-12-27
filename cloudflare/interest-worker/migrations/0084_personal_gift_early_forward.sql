-- A forwarded receipt freezes donor identity and financial amounts; later bank-only settlement is allowed.
DROP TRIGGER csm_ops_personal_gift_limit;
CREATE TRIGGER csm_ops_personal_gift_limit BEFORE INSERT ON csm_ops_personal_gift_movements WHEN
 NOT EXISTS(SELECT 1 FROM csm_ops_personal_gifts WHERE id=NEW.gift_id AND voided=0 AND
   (payload_json IS NULL OR (NEW.kind='transfer' AND delivery_status<>'denied' AND COALESCE(json_extract(payload_json,'$.personalGift.reviewOverride.unsettledCents'),0)>0)))
 OR NEW.amount_cents+(SELECT COALESCE(SUM(amount_cents),0) FROM csm_ops_personal_gift_movements WHERE gift_id=NEW.gift_id AND reversed=0)>(SELECT amount_cents FROM csm_ops_personal_gifts WHERE id=NEW.gift_id)
 BEGIN SELECT RAISE(ABORT,'Gift changed or movement exceeds funds held'); END;
