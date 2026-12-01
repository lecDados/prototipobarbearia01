ALTER TABLE public.fila ADD COLUMN IF NOT EXISTS avisado_proximo_em timestamptz;
ALTER TABLE public.fila ADD COLUMN IF NOT EXISTS avisado_vez_em timestamptz;
DROP TRIGGER IF EXISTS trg_avisar_proximo ON public.fila;
CREATE OR REPLACE FUNCTION public.reservar_aviso_fila(_barbearia_id uuid, _evento text)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _cliente public.fila; _barb public.barbearias; _quando timestamptz := clock_timestamp();
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 SELECT * INTO _barb FROM public.barbearias WHERE id = _barbearia_id AND owner_id = auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF _evento NOT IN ('proximo', 'vez') OR _evento IS NULL THEN RAISE EXCEPTION 'Evento inválido'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_barbearia_id::text, 0));
 SELECT * INTO _cliente FROM public.fila WHERE barbearia_id = _barbearia_id AND status = 'aguardando' AND agendado_em IS NULL ORDER BY criado_em, id LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('resultado','sem_cliente'); END IF;
 IF (_evento = 'proximo' AND _cliente.avisado_proximo_em IS NOT NULL) OR (_evento = 'vez' AND _cliente.avisado_vez_em IS NOT NULL) THEN
  RETURN jsonb_build_object('resultado','ja_enviado');
 END IF;
 UPDATE public.fila SET avisado_proximo_em = CASE WHEN _evento = 'proximo' THEN _quando ELSE avisado_proximo_em END, avisado_vez_em = CASE WHEN _evento = 'vez' THEN _quando ELSE avisado_vez_em END WHERE id = _cliente.id;
 RETURN jsonb_build_object('resultado','enviar', 'id',_cliente.id, 'quando',_quando,'slug',_barb.slug,'nome',_barb.nome);
END;
$$;
REVOKE ALL ON FUNCTION public.reservar_aviso_fila(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reservar_aviso_fila(uuid,text) TO authenticated;
