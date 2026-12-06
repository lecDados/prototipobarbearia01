CREATE TABLE public.assinaturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barbearia_id uuid NOT NULL REFERENCES public.barbearias(id) ON DELETE CASCADE,
  nome text NOT NULL,
  whatsapp text NOT NULL,
  plano text NOT NULL CHECK (plano IN ('Básico', 'Pro')),
  valor_mensal numeric NOT NULL CHECK (valor_mensal >= 0),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'ativa', 'recusada')),
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  confirmada_em timestamp with time zone
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.assinaturas TO authenticated;
GRANT ALL ON public.assinaturas TO service_role;

ALTER TABLE public.assinaturas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dono le assinaturas da barbearia"
ON public.assinaturas FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.barbearias b WHERE b.id = assinaturas.barbearia_id AND b.owner_id = auth.uid()));

CREATE POLICY "Dono cria assinaturas da barbearia"
ON public.assinaturas FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.barbearias b WHERE b.id = assinaturas.barbearia_id AND b.owner_id = auth.uid()));

CREATE POLICY "Dono atualiza assinaturas da barbearia"
ON public.assinaturas FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.barbearias b WHERE b.id = assinaturas.barbearia_id AND b.owner_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.barbearias b WHERE b.id = assinaturas.barbearia_id AND b.owner_id = auth.uid()));

CREATE POLICY "Dono exclui assinaturas da barbearia"
ON public.assinaturas FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.barbearias b WHERE b.id = assinaturas.barbearia_id AND b.owner_id = auth.uid()));

CREATE INDEX assinaturas_barbearia_status_idx ON public.assinaturas(barbearia_id, status, criado_em);
CREATE UNIQUE INDEX assinaturas_pendente_whatsapp_unico ON public.assinaturas(barbearia_id, whatsapp) WHERE status = 'pendente';

ALTER TABLE public.barbearias
ADD COLUMN mensagem_pagamento text NOT NULL DEFAULT 'Olá, {nome}! Seu pedido do {plano} ({valor}/mês) foi recebido. Para ativar, pague pelo Pix: [cole aqui sua chave ou link]. Depois me avise por aqui.';

CREATE OR REPLACE FUNCTION public.assinar_plano(_slug text, _nome text, _whatsapp text, _plano text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  b public.barbearias;
  v_whatsapp text;
  v_valor numeric;
  v_id uuid;
BEGIN
  IF _nome IS NULL OR length(trim(_nome)) NOT BETWEEN 2 AND 60 THEN
    RAISE EXCEPTION 'Nome inválido';
  END IF;
  v_whatsapp := regexp_replace(coalesce(_whatsapp, ''), '\D', '', 'g');
  IF length(v_whatsapp) NOT BETWEEN 10 AND 13 THEN
    RAISE EXCEPTION 'WhatsApp inválido';
  END IF;
  IF _plano IS NULL OR _plano NOT IN ('Básico', 'Pro') THEN
    RAISE EXCEPTION 'Plano inválido';
  END IF;

  SELECT * INTO b FROM public.barbearias WHERE slug = _slug;
  IF NOT FOUND THEN RAISE EXCEPTION 'Barbearia não encontrada'; END IF;

  v_valor := CASE WHEN _plano = 'Básico' THEN 80 ELSE 120 END;
  IF _plano = 'Básico' AND jsonb_typeof(b.personalizacao->'basico'->'preco') = 'number' THEN
    v_valor := (b.personalizacao->'basico'->>'preco')::numeric;
  ELSIF _plano = 'Pro' AND jsonb_typeof(b.personalizacao->'pro'->'preco') = 'number' THEN
    v_valor := (b.personalizacao->'pro'->>'preco')::numeric;
  END IF;
  IF v_valor < 0 THEN RAISE EXCEPTION 'Valor do plano inválido'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.assinaturas
    WHERE barbearia_id = b.id AND whatsapp = v_whatsapp AND status = 'pendente'
  ) THEN
    RAISE EXCEPTION 'Já existe um pedido pendente para este WhatsApp';
  END IF;

  INSERT INTO public.assinaturas(barbearia_id, nome, whatsapp, plano, valor_mensal, status)
  VALUES (b.id, trim(_nome), v_whatsapp, _plano, v_valor, 'pendente')
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('id', v_id, 'status', 'pendente');
EXCEPTION
  WHEN unique_violation THEN RAISE EXCEPTION 'Já existe um pedido pendente para este WhatsApp';
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.assinar_plano(text, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.assinar_plano(text, text, text, text) TO anon, authenticated, service_role;