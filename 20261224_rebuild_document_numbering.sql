-- ZEVORA Documents numbering rebuild.
-- Non-data-destructive: existing documents are preserved.
-- PI and CI share the INV counter series; PL, QUO and CT have separate series.

DROP TRIGGER IF EXISTS trg_assign_document_number ON public.documents;
DROP TRIGGER IF EXISTS trg_generate_zevora_document_no ON public.documents;

ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS documents_document_type_check;

ALTER TABLE public.documents
  ADD CONSTRAINT documents_document_type_check
  CHECK (document_type = ANY (ARRAY['QUO','PI','CI','PL','CT']::text[]));

CREATE UNIQUE INDEX IF NOT EXISTS documents_document_no_uidx
  ON public.documents (document_no);

CREATE OR REPLACE FUNCTION public.assign_zevora_document_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_series text;
  v_prefix text;
  v_date date;
  v_number integer;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.document_no IS DISTINCT FROM OLD.document_no THEN
      RAISE EXCEPTION 'Document number cannot be changed.';
    END IF;
    IF NEW.document_type IS DISTINCT FROM OLD.document_type THEN
      RAISE EXCEPTION 'Document type cannot be changed after creation.';
    END IF;
    IF NEW.document_date IS DISTINCT FROM OLD.document_date THEN
      RAISE EXCEPTION 'Document date cannot be changed after creation.';
    END IF;
    IF NEW.document_group_id IS DISTINCT FROM OLD.document_group_id THEN
      RAISE EXCEPTION 'Document group cannot be changed after creation.';
    END IF;
    IF NEW.related_document_id IS DISTINCT FROM OLD.related_document_id THEN
      RAISE EXCEPTION 'Related document cannot be changed after creation.';
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  IF NEW.document_type NOT IN ('PI','CI','PL','QUO','CT') THEN
    RAISE EXCEPTION 'Unsupported document type: %', NEW.document_type;
  END IF;

  v_date := COALESCE(NEW.document_date, CURRENT_DATE);

  IF NEW.document_type IN ('PI','CI') THEN
    v_series := 'INV';
    v_prefix := 'ZV-INV-';
  ELSIF NEW.document_type = 'PL' THEN
    v_series := 'PL';
    v_prefix := 'ZV-PL-';
  ELSIF NEW.document_type = 'QUO' THEN
    v_series := 'QUO';
    v_prefix := 'ZV-QUO-';
  ELSE
    v_series := 'CT';
    v_prefix := 'ZV-CT-';
  END IF;

  INSERT INTO public.document_number_counters (document_type, document_date, last_number)
  VALUES (v_series, v_date, 1)
  ON CONFLICT (document_type, document_date)
  DO UPDATE SET last_number = public.document_number_counters.last_number + 1
  RETURNING last_number INTO v_number;

  NEW.document_date := v_date;
  NEW.document_no := v_prefix || to_char(v_date, 'YYYYMMDD') || '-' || lpad(v_number::text, 4, '0');
  NEW.document_title := COALESCE(
    NULLIF(btrim(NEW.document_title), ''),
    CASE NEW.document_type
      WHEN 'PI' THEN 'Proforma Invoice'
      WHEN 'CI' THEN 'Commercial Invoice'
      WHEN 'PL' THEN 'Packing List'
      WHEN 'QUO' THEN 'Quotation'
      WHEN 'CT' THEN 'Sales Contract'
    END
  );
  NEW.document_group_id := COALESCE(NEW.document_group_id, gen_random_uuid());
  NEW.created_at := COALESCE(NEW.created_at, now());
  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_zevora_documents_numbering ON public.documents;
CREATE TRIGGER trg_zevora_documents_numbering
BEFORE INSERT OR UPDATE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.assign_zevora_document_number();
