Most traffic to a rates service is dashboards refreshing every few seconds, asking for the latest FX prices or a chart of the last month. The data changes about once an hour, when a scheduled job pulls fresh rates from upstream providers. That shape, many identical reads and rare writes, decided the whole caching design.

## Three cache layers, and why the third one matters

<figure class="fig">
<svg viewBox="0 0 640 250" role="img" aria-label="A request checks the response cache, then singleflight, then the Redis struct cache, the in-process cache and finally ClickHouse">
<defs><marker id="ah1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ah"/></marker></defs>
<rect x="10" y="20" width="100" height="44" rx="6" class="box"/><text x="60" y="47" class="t">Request</text>
<rect x="150" y="20" width="150" height="44" rx="6" class="box hl"/><text x="225" y="40" class="t">L3 response cache</text><text x="225" y="56" class="s">Redis · JSON bytes · 5 min</text>
<rect x="340" y="20" width="120" height="44" rx="6" class="box"/><text x="400" y="40" class="t">singleflight</text><text x="400" y="56" class="s">one load per key</text>
<rect x="500" y="20" width="130" height="44" rx="6" class="box"/><text x="565" y="40" class="t">L2 struct cache</text><text x="565" y="56" class="s">Redis · 5 min</text>
<rect x="500" y="110" width="130" height="44" rx="6" class="box"/><text x="565" y="130" class="t">L1 in-process</text><text x="565" y="146" class="s">Go map · 30 s</text>
<rect x="500" y="196" width="130" height="44" rx="6" class="box"/><text x="565" y="222" class="t">ClickHouse</text>
<line x1="110" y1="42" x2="148" y2="42" class="ln" marker-end="url(#ah1)"/>
<line x1="300" y1="42" x2="338" y2="42" class="ln" marker-end="url(#ah1)"/><text x="319" y="34" class="s">miss</text>
<line x1="460" y1="42" x2="498" y2="42" class="ln" marker-end="url(#ah1)"/>
<line x1="565" y1="64" x2="565" y2="108" class="ln" marker-end="url(#ah1)"/>
<line x1="565" y1="154" x2="565" y2="194" class="ln" marker-end="url(#ah1)"/>
<path d="M225 64 V110 H120" class="ln" marker-end="url(#ah1)"/><text x="60" y="114" class="s">hit: write bytes</text><text x="60" y="128" class="s">~1–3 ms</text>
</svg>
<figcaption>A read path. Most requests stop at the response cache.</figcaption>
</figure>

- **L1, in-process.** A mutex-protected Go map with a 30-second TTL. A hit is a map lookup, but every pod keeps its own copy.
- **L2, Redis structs.** Shared across pods, 5-minute TTL. A miss on one pod that fills L2 is a hit for every other pod.
- **L3, Redis response bytes.** The exact JSON the handler would send, keyed by a hash of the endpoint, the tenant and every query parameter.

L1 and L2 existed first, and an L2 hit still cost around 30 ms. The time wasn't the network: it was unmarshalling the cached JSON into structs and then marshalling them straight back into JSON for the response. L3 skips both. A hit is one Redis `GET` and one socket write:

```go
if data, ok := h.cache.GetResponseBytes(ctx, key); ok {
    c.Data(http.StatusOK, "application/json; charset=utf-8", data)
    return
}
```

## Fifty requests, one query

When the cache is empty, a burst of identical requests would all miss and all hit ClickHouse. `golang.org/x/sync/singleflight` collapses them: the first caller for a key runs the load, and everyone who arrives while it is running waits for that result instead of starting their own.

```go
v, err, _ := h.sf.Do(key, func() (any, error) {
    body, err := h.load(ctx, params)   // L2 → L1 → ClickHouse
    if err == nil {
        h.cache.SetResponseBytes(ctx, key, body)
    }
    return body, err
})
```

It works per pod, so five pods can still send five queries. Five instead of fifty is the win that matters, and the first pod to finish fills Redis for the rest.

## Refill the cache before the rush

Every ingest flushes L2 and L3, because the data just changed. The next dashboard refresh would then pay for a cold cache. So after the flush, a background goroutine re-runs the three or four most common request shapes and writes their bytes back into L3.

- It runs on `context.Background()` with a 30-second timeout, so the ingest returning doesn't cancel it and a stuck query can't leak a goroutine.
- It is best-effort. A failure is logged, and singleflight still protects the miss path.
- It warms only the popular shapes. Dashboards send many parameter combinations, and warming all of them would fill Redis with entries nobody reads.

## Two rules that keep it correct

1. **Every input that changes the result is in the key.** If a query takes ten parameters and the key encodes eight, two different questions share one answer. A user asking for `n=5` gets the response cached for `n=10`.
2. **The handler and the warmer build keys with the same function.** If the warmer had its own copy of the key logic, one change to the handler would leave it warming keys that no request ever reads.

## What I'd take from it

Caching structs saves the database query, but serialisation can still be the expensive part. If the response for the same input is always the same bytes, cache the bytes.
