CREATE TABLE public.production_batches (
    source_row integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_id text GENERATED ALWAYS AS (
        'B-' || lpad(source_row::text, greatest(4, length(source_row::text)), '0')
    ) STORED UNIQUE NOT NULL,
    production_volume integer NOT NULL,
    production_cost numeric NOT NULL,
    supplier_quality numeric NOT NULL,
    delivery_delay integer NOT NULL,
    defect_rate numeric NOT NULL,
    quality_score numeric NOT NULL,
    maintenance_hours integer NOT NULL,
    downtime_percentage numeric NOT NULL,
    inventory_turnover numeric NOT NULL,
    stockout_rate numeric NOT NULL,
    worker_productivity numeric NOT NULL,
    safety_incidents integer NOT NULL,
    energy_consumption numeric NOT NULL,
    energy_efficiency numeric NOT NULL,
    additive_process_time numeric NOT NULL,
    additive_material_cost numeric NOT NULL,
    defect_status integer NOT NULL CHECK (defect_status IN (0, 1))
);

CREATE SCHEMA quality_workflow;
CREATE TABLE quality_workflow.corrective_actions (
    batch_id text PRIMARY KEY REFERENCES public.production_batches (batch_id),
    action text NOT NULL CHECK (btrim(action) <> ''),
    cause text,
    assignee text,
    due_date date,
    status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed'))
);
