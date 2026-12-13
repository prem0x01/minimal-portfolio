A scheduling service I maintain stores cron-style schedules in ScyllaDB. One endpoint, `GET /schedules/{id}`, failed outright with:

```
Cannot execute this query as it might involve data
filtering and thus may have unpredictable performance.
If you want to execute this query despite the performance
unpredictability, use ALLOW FILTERING
```

Adding `ALLOW FILTERING` makes the error go away. It also tells ScyllaDB to read partitions that don't match and discard them, so the query gets slower as the table grows. The real fix is a table built for that query.

## Why the query failed

ScyllaDB (like Cassandra) finds data by **partition key**. You can only ask cheaply for what the partition key fully specifies.

```sql
CREATE TABLE recurring_schedules_by_id (
    tenant_id    text,
    app_id       text,
    partition_id int,
    schedule_id  uuid,
    cron         text,
    payload      text,
    status       text,
    PRIMARY KEY ((tenant_id, app_id, partition_id), schedule_id)
);
```

The partition key is `(tenant_id, app_id, partition_id)`. A caller of `GET /schedules/{id}` knows the tenant and the schedule id, but not the app or the partition. With only the first of the three key columns, ScyllaDB can't locate the partition without scanning.

## One table per question

In a relational database you design tables around entities and add indexes for queries. In ScyllaDB you design a table **for each question** and write the same data to each of them.

<figure class="fig">
<svg viewBox="0 0 640 220" role="img" aria-label="One schedule write goes to three tables in a logged batch, each keyed for one access pattern">
<defs><marker id="ah3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ah"/></marker></defs>
<rect x="10" y="85" width="150" height="50" rx="6" class="box"/><text x="85" y="106" class="t">Create schedule</text><text x="85" y="122" class="s">one logged batch</text>
<rect x="240" y="10" width="390" height="56" rx="6" class="box"/><text x="255" y="32" class="tl">by_partition · ((tenant, partition), id)</text><text x="255" y="52" class="sl">poller: "what is due in partition N?"</text>
<rect x="240" y="82" width="390" height="56" rx="6" class="box"/><text x="255" y="104" class="tl">by_id · ((tenant, app, partition), id)</text><text x="255" y="124" class="sl">pause, resume, update, delete</text>
<rect x="240" y="154" width="390" height="56" rx="6" class="box hl"/><text x="255" y="176" class="tl">by_tenant · ((tenant), id)</text><text x="255" y="196" class="sl">GET /schedules/{id}, list a tenant (new)</text>
<path d="M160 100 C200 100 200 38 238 38" class="ln" marker-end="url(#ah3)"/>
<line x1="160" y1="110" x2="238" y2="110" class="ln" marker-end="url(#ah3)"/>
<path d="M160 120 C200 120 200 182 238 182" class="ln" marker-end="url(#ah3)"/>
</svg>
<figcaption>The same schedule, stored three ways, one per access pattern.</figcaption>
</figure>

The service already did this for two access patterns: the poller reads a whole partition to find due crons, and updates address a schedule by its full key. "Find this schedule, given only the tenant and its id" was the one question without a table, so I added it:

```sql
CREATE TABLE recurring_schedules_by_tenant (
    tenant_id    text,
    schedule_id  uuid,
    app_id       text,
    partition_id int,
    cron         text,
    status       text,
    PRIMARY KEY ((tenant_id), schedule_id)
);
```

Now the lookup reads exactly one partition, and listing a tenant's schedules is a read of that same partition.

## Keeping the copies in step

Three copies of the same schedule are only useful if they agree.

- **Every write goes to all tables in one logged batch.** Create, pause, resume, update and delete each write all of them together. A logged batch guarantees that either all of its statements eventually apply or none do.
- **Existing rows need a backfill.** Schedules created before the new table existed aren't in it. Until a backfill has run, a read that misses in the new table falls back to the old one and writes the row it finds into the new table (repair on read).

## The rule

`ALLOW FILTERING` in production code is almost always a missing table. Write down the queries first, give each one a table whose partition key it fully specifies, and write to all of them together.
