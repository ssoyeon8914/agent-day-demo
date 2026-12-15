CREATE TABLE IF NOT EXISTS quality_workflow.supplier_improvement_requests (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_id text NOT NULL REFERENCES public.production_batches (batch_id),
    content text NOT NULL CHECK (content ~ '[^[:space:]]' AND char_length(content) <= 4000),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS supplier_improvement_requests_batch_latest_idx
    ON quality_workflow.supplier_improvement_requests (batch_id, created_at DESC, id DESC);
