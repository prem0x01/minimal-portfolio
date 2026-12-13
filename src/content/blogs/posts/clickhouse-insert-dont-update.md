ClickHouse is not PostgreSQL. It can run `ALTER TABLE … UPDATE`, but that is a *mutation*: an asynchronous rewrite of every data part the update touches. A rates service I worked on once issued one mutation per row while correcting prices. Under load that filled the mutation queue, and the whole server slowed down.

The fix is to stop updating rows at all.

## Updates become inserts

1. **Give every row a deterministic id.** The id is a hash of the row's natural key, for an FX rate `(base_ccy, quote_ccy, effective_datetime, data_source)`. The same rate always gets the same id.
2. **"Update" by inserting a new version** with the same id and a newer `updated_at`.
3. **Let the table engine collapse versions.** `ReplacingMergeTree(updated_at)` keeps only the newest version of each id when parts merge in the background.
4. **Don't wait for merges when reading.** Ask for the newest version explicitly with `argMax` (or `FINAL`).

A simplified version of the table and a read:

```sql
CREATE TABLE fx_rates (
    id                 UUID,
    tenant_id          String,
    base_ccy           LowCardinality(String),
    quote_ccy          LowCardinality(String),
    effective_datetime DateTime64(3),
    rate               Decimal(38, 12),
    changes            String,
    updated_at         DateTime64(3)
) ENGINE = ReplacingMergeTree(updated_at)
ORDER BY (tenant_id, base_ccy, quote_ccy, effective_datetime, id);

SELECT base_ccy, quote_ccy, argMax(rate, updated_at) AS rate
FROM fx_rates
WHERE tenant_id IN ('platform', :tenant)
GROUP BY base_ccy, quote_ccy, effective_datetime;
```

Repeating an insert is harmless: the same id and the same data collapse into one row. That makes ingestion safe to retry, which matters more than speed when an upstream provider times out halfway through a batch.

## Compute once at write time

The same service showed each rate's change since the previous close, e.g. USD/INR moved by +0.05 (+0.06%). It used to work that out at read time with a window function:

```sql
SELECT rate,
       lagInFrame(rate) OVER (PARTITION BY base_ccy, quote_ccy
                              ORDER BY effective_datetime) AS prev_rate,
       rate - prev_rate AS change
FROM fx_rates WHERE …
```

To find "the previous row", the window has to read every row in the filtered range, and this was the slowest part of the query. Rates arrive about once an hour and are read thousands of times, so the delta now gets computed once, at ingest:

1. One query fetches the previous close for every pair in the incoming batch.
2. Go computes `change` and `percent_change` for each new rate.
3. The values go into the `changes` column with the insert.

Reads become a plain projection: `SELECT rate, changes FROM fx_rates WHERE …`.

One detail took a bug report to get right. "Previous" has to mean the **previous day's close**, not the previous row. With several updates a day, comparing to the previous row shows a tiny intraday move where a user expects the daily change.

## The rule

In ClickHouse, model changes as new facts: insert a version, let merges clean up, and read the newest version explicitly. Anything you would compute on every read and that only changes when data is written, compute when it is written.
