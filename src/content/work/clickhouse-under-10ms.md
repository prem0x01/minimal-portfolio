The platform stores card, expense and travel transactions for every tenant in ClickHouse, one database per tenant. Dashboards, transaction lists and per-person views all read from it. This is how I designed the spend data store so those reads stay in single-digit milliseconds.

## What was slow

The older bank-transaction store answered typical requests in **70–500 ms** on a 1M-row test tenant. Its query log showed that almost every request read the whole table:

- **Filters missed the sort key.** The key started with the date and the user, but queries filtered on the tenant, on several user ids joined with `OR`, and on bank codes wrapped in `lowerUTF8()`. None of these can use the key.
- **Every list page ran an exact `count()`**, which reads every row the filter matches.
- **Dashboards ran a `GROUP BY` over raw rows** on every request.
- **Some filters ran in Go**, parsing JSON after fetching chunks of rows.
- **Writes checked before every row:** one existence query, then a one-row insert, per transaction.

## The rule: do the work when data is written

Spend data only changes when a sync with a supplier writes it. Reads happen all day. So the design moves the work to write time.

1. **Totals come from rollups.** A day rollup and a person-month rollup hold pre-summed totals, partitioned by month like the facts. After a sync, the service rebuilds only the months that sync touched: it builds each month into a stage table, then swaps it in with `ALTER TABLE … REPLACE PARTITION`, a single metadata operation. A reader sees the old month or the new one, never a half-built one. Nothing is incremented or patched, so totals cannot drift, and a repeated or missed rebuild is corrected by the next one.
2. **Lists page by keyset on the sort key.** The sort key is `(anchor_date, id)`. `anchor_date` is the date a transaction was first seen and never changes, so a row's position is stable even when the transaction is updated later.

   ```sql
   SELECT …
   FROM spend_transaction FINAL
   WHERE (anchor_date, id) < (:cursor_date, :cursor_id)
   ORDER BY anchor_date DESC, id DESC
   LIMIT :page_size + 1
   ```

   There is no `OFFSET` and no `count()`. Totals for the same filter come from the rollups.
3. **Filters only touch typed, indexed columns.** Values are normalised at write time (emails lower-cased, codes mapped to one vocabulary), so a read never wraps a column in a function and never parses JSON. Low-cardinality columns such as category, currency and status get `set` data-skipping indexes.
4. **Writes are batched.** Each page from a supplier produces one lookup of current versions and one insert per table. Unchanged rows are skipped by comparing a content hash in memory.
5. **One rebuild per tenant at a time.** A per-tenant lock in Redis stops two instances from sharing a stage table.

## Results

Benchmark: 5M synthetic transactions over 36 months, plus new versions of 10% of them not yet merged (5.5M rows, 72 parts). Single node, median of 5 runs including the client round trip. Rollup totals were checked equal to totals computed from the raw rows.

| Read | From raw rows | From rollups |
|---|---|---|
| Dashboard: 12 months by category | 46 ms | 7 ms |
| Department totals for a year | 26 ms | 4 ms |
| All history by supplier and currency | 74 ms | 3 ms |
| Top 50 people for a year | 29 ms | 6 ms |
| Newest 100 of a month (keyset list) | 8 ms | – |

Rebuilding all 36 months takes 2.8 s; a normal sync rebuilds the last 3 months in 0.19 s. The rollups take 14 MiB next to 600 MiB of facts.

## Trade-offs

- **Totals are as fresh as the last sync.** That is acceptable here because data only changes when a sync runs, and every sync ends with a rebuild.
- **More logic at write time.** The rebuild, the stage tables and the lock are code that a read-time `GROUP BY` doesn't need. In return, read cost no longer grows with a tenant's history.
- **The benchmark is synthetic.** It has few distinct categories and departments. Real tenants will have larger rollups, still far smaller than the facts.
