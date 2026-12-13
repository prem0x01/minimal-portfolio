Every protected API request on the platform passes a permission check. I built the service that makes that decision, and the onboarding flow that sets up a new tenant's identity and access in one call.

## The permission check

```
client ──► API gateway ──► permission service ──► SpiceDB
            validates JWT     resolves identity     relationship check
            ◄────────── 200 allow / 403 deny ──────────┘
                     │
                     └──► the service, only if allowed
```

- **The gateway validates the token** and forwards the caller's identity to the permission service.
- **The permission service resolves who the caller is** (platform user and tenant) and asks SpiceDB whether that subject has the needed relation to the resource.
- **SpiceDB models permissions as relationships**, following Google's Zanzibar paper. "Can this user read this tenant's report?" becomes a graph check, which handles per-tenant and per-resource rules that plain roles can't express cleanly.
- **Allow or deny, nothing else.** The gateway forwards the request only on a 200.

I also owned the API gateway layer (KrakenD and APISIX) in front of 15+ microservices, where these checks run.

## Onboarding in one call

Setting up a tenant used to mean steps across several systems. It's now one API call that:

- creates the tenant's organization in the identity provider (Zitadel), with SSO through Google, Microsoft and OIDC;
- creates the tenant's databases on whichever engine each app needs: ScyllaDB, YugabyteDB, PostgreSQL or ClickHouse;
- writes the tenant's secrets to the vault;
- grants the owner's permissions in SpiceDB.
