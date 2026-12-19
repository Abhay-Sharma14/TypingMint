-- Existing leads predate the region selector. Leave their region unknown.
ALTER TABLE pro_leads ADD COLUMN region TEXT CHECK(region IN ('IN','GLOBAL'));
