-- Running costs (maintenance, management, SPV fees, society charges, property tax) differ by asset, so each
-- property carries its own share of gross rent that goes to costs. Investors earn the remainder daily.
ALTER TABLE properties
    ADD COLUMN operating_cost_percent NUMERIC(5,2) NOT NULL DEFAULT 9.00
        CHECK (operating_cost_percent >= 0 AND operating_cost_percent < 100);
