The platform started as one deployment serving every tenant. Two requests changed that: enterprise customers wanted to run the product inside their own cloud account, and customers in the EU and the US wanted their data kept in their region. I worked on the architecture that serves both, and built the provisioning for customer-hosted deployments on AWS.

## The shape: a control plane and cells

<figure class="fig fig-wide">
<a href="/diagrams/multi-region-byoc-hld.svg" target="_blank" rel="noopener" class="only-light"><img src="/diagrams/multi-region-byoc-hld.svg" alt="High-level design: users ask a global edge directory which cell holds their workspace; it routes them to a regional cell or to a BYOC cell in the customer's AWS account. Each cell has its own gateway, services, databases, identity provider and vault. A control plane provisions cells and never serves tenant traffic." width="1390" height="1100" loading="lazy" /></a>
<a href="/diagrams/multi-region-byoc-hld-dark.svg" target="_blank" rel="noopener" class="only-dark"><img src="/diagrams/multi-region-byoc-hld-dark.svg" alt="High-level design of the multi-region platform with BYOC cells (dark version)." width="1390" height="1100" loading="lazy" /></a>
<figcaption>Simplified high-level design. Click to open full size.</figcaption>
</figure>


- **Control plane.** Holds the tenant's master record: lifecycle, billing, which cell the tenant lives in, and references to its secrets. It provisions cells and never serves tenant traffic.
- **Cells.** A shared cell per region serves many tenants. A **BYOC cell** runs in one customer's own AWS account and serves only that customer. Each cell has its own databases, identity provider and secrets store.
- **Edge directory.** A global index on Cloudflare Workers keeps workspace names, owner emails and custom domains globally unique, and points each workspace to its cell.

A tenant lives in exactly one cell. Its database, identity organization and secrets are there, so there is deliberately no failover to another cell.

## Deciding what data lives where

The rule that drove the split: **a BYOC customer gets compute and their own data, never the platform's master records and never anything belonging to another tenant.**

| Data | Control plane | Shared cell | BYOC cell | Edge |
|---|---|---|---|---|
| Tenant master record | source of truth | – | never | pointer only |
| Signups, invites, verification codes | only here | – | – | – |
| Users and credentials | owner contact only | that cell's tenants | that tenant only | – |
| App catalog | master | read-only copy | read-only copy | – |
| Secrets | references only | cell's vault | customer's vault | – |
| Workspace → cell routing | derived | – | – | source of truth for uniqueness |

A few invariants fell out of it:

- **A BYOC cell can never answer "does this workspace or email exist elsewhere?"** Global uniqueness lives only at the edge, claimed before anything is created.
- **The edge stores pointers, never tenant data,** which keeps it outside data-residency scope.
- **The edge is a router, not a security boundary.** Its cache can be stale for a short time, so suspension and deactivation are enforced inside the cell as well.
- **No secret is ever a plain database column.** Databases store a path into the vault.

## BYOC provisioning on AWS

The customer never gives us access keys. Signup works like this:

1. **The customer creates a cross-account IAM role** that trusts our account and requires an **External ID that we issue per customer**. The External ID prevents the confused-deputy problem: another customer cannot trick us into using their role.
2. **We test the connection** by assuming the role with the External ID, and again without it, to check the role really requires it.
3. **The signup form prices the cluster live.** Instance types, plans and prices come from the AWS EC2 and Pricing APIs for every region, with a minimum cluster size enforced.
4. **Submitting creates a cluster request.** The control plane assumes the role and creates the Kubernetes cluster in the customer's account, and can later resize it or tear it down when the tenant leaves.

Role ARNs and credentials are redacted from every logged request and response.

## Trust between clusters

Services in different clusters used to authenticate with a shared static token, copied into every cluster. That doesn't hold once some clusters run in customers' accounts. Each cluster now has its own key pair, registered with the control plane, and signs its requests. A compromised cluster exposes only its own key, and nothing long-lived is copied between clusters.

## Trade-offs

- **No cross-cell failover.** Keeping a tenant's data, identity and secrets in one place makes residency and isolation simple, at the cost of availability being per cell.
- **A stale edge cache is possible.** That's why the cell, not the edge, enforces suspension.
- **More fleet to operate.** Every BYOC cell is a deployment we upgrade and monitor in someone else's account. Version tracking, staged upgrades and health heartbeats are the next part of the design.
