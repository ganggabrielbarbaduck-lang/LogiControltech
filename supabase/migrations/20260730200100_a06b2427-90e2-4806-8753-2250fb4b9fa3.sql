ALTER TABLE public.fretes
  ADD COLUMN IF NOT EXISTS motorista_tipo_pagamento text NOT NULL DEFAULT 'percentual',
  ADD COLUMN IF NOT EXISTS motorista_percentual numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS motorista_valor numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS motorista_status_pagamento text NOT NULL DEFAULT 'Pendente',
  ADD COLUMN IF NOT EXISTS motorista_data_pagamento date;