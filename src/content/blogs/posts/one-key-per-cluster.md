A multi-tenant platform I work on runs in several clusters: shared clusters per region, plus **BYOC** clusters that run inside a customer's own AWS account. Every cluster calls one global service at the edge, a directory that keeps workspace names unique and knows which cluster each tenant lives in.

Those calls were first authenticated with a shared static token, copied into every cluster. That is fine while every cluster is yours. Once a cluster runs in someone else's account, a shared token means:

- anyone with admin rights on **one** customer's cluster can read a credential that works for **every** cluster;
- you can't cut off one cluster without rotating the token everywhere;
- logs can't tell which cluster made a call.

So each cluster now has its own identity.

## The design

<figure class="fig">
<svg viewBox="0 0 640 230" role="img" aria-label="A cluster signs a short token with a key held in its vault; the edge directory checks the signature against a registry of active cluster keys">
<defs><marker id="ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ah"/></marker></defs>
<rect x="10" y="10" width="270" height="210" rx="8" class="grp"/><text x="24" y="32" class="g">Cluster (ours or a customer's)</text>
<rect x="30" y="50" width="110" height="50" rx="6" class="box"/><text x="85" y="72" class="t">Service</text><text x="85" y="88" class="s">needs to call</text>
<rect x="150" y="140" width="115" height="60" rx="6" class="box hl"/><text x="207" y="162" class="t">Vault transit</text><text x="207" y="178" class="s">Ed25519 key</text><text x="207" y="192" class="s">non-exportable</text>
<path d="M110 100 V170 H148" class="ln" marker-end="url(#ah2)"/><text x="36" y="132" class="s">sign token</text><text x="36" y="146" class="s">(2 min)</text>
<rect x="360" y="10" width="270" height="210" rx="8" class="grp"/><text x="374" y="32" class="g">Edge directory</text>
<rect x="380" y="50" width="230" height="50" rx="6" class="box"/><text x="495" y="72" class="t">Verify signature, aud, exp</text><text x="495" y="88" class="s">kid = sha256(public key)</text>
<rect x="380" y="140" width="230" height="60" rx="6" class="box"/><text x="495" y="162" class="t">Key registry</text><text x="495" y="178" class="s">cluster active? tenant</text><text x="495" y="192" class="s">assigned to this cluster?</text>
<line x1="140" y1="75" x2="378" y2="75" class="ln" marker-end="url(#ah2)"/><text x="259" y="67" class="s">request + token</text>
<line x1="495" y1="100" x2="495" y2="138" class="ln" marker-end="url(#ah2)"/>
</svg>
<figcaption>Every call is signed by a key that never leaves the cluster's vault.</figcaption>
</figure>

- **The key lives in the cluster's own vault.** Each cluster's secrets store (HashiCorp Vault / OpenBao) holds an Ed25519 key in its transit engine, created as **non-exportable**. Services ask the vault to sign; nobody, including us, ever holds the private key.
- **Every call carries a short signed token.** It is a JWT with `alg: EdDSA`, the cluster id as issuer, the directory as audience, and a lifetime of at most five minutes (two in practice). The `kid` is the SHA-256 of the public key.
- **The directory checks a registry on every request.** It verifies the signature, then checks that the key belongs to an **active** cluster and that the tenant in the request is assigned to that cluster. The token's own tenant claim is never trusted on its own.

## Getting the public key registered

A cluster's public key reaches the registry one of two ways:

1. **Automatically, when we build the cluster.** The provisioning worker creates the cluster's vault and key, reads the public half, and registers it through an admin API. Sending the same key again changes nothing, so a retried run is safe.
2. **With a one-time code**, for clusters an operator sets up by hand. The code is stored only as a SHA-256 hash, expires after 24 hours and works once.

## Cutting a cluster off

Disabling a cluster is one update to the registry, and it takes effect on the next request. One rule protects it: **registering a key for a disabled cluster is refused.** Without that, a late or retried provisioning run could quietly undo a cutoff. Only an operator's new one-time code lets a disabled cluster back in.

## What I considered first: mTLS

The first proposal gave each cluster a client certificate, checked at the edge. It's strong: a stolen TLS session can't be replayed. But on our plan the edge allowed only 100 active client certificates per zone, which caps us at roughly 95 clusters once renewals overlap. It also needed a custom hostname and a renewal job in every cluster. Signed tokens have no cap, and the vault already existed in every cluster.

## Trade-offs I accepted

- **Services inside one cluster share an identity.** A compromised pod can act for that cluster's tenants, but only theirs.
- **A customer with cluster admin can ask their vault to sign.** That's acceptable: the key only acts for their own tenants, and we can disable it in seconds.
- **A stolen token works until it expires**, so lifetimes are minutes, not hours.

The general lesson: when software runs on infrastructure you don't control, give every installation its own identity, keep the private key where it can't be read, and make revoking one installation a single write.
