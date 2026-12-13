Every bank speaks its own protocol: some offer REST, some SOAP, some a custom format. I built the service that sits between the platform and **six banks, including JPMorgan, SVB and Banking Circle**, so the rest of the platform only ever sees one model of accounts and transactions.

## How it works

- **One adapter per bank, one model out.** Each adapter translates a bank's accounts and transactions into the shared model. Adding a bank means adding an adapter, with no change for the services that consume the data.
- **Credentials never sit in plain text.** Provider API keys are stored in the secrets manager (HashiCorp Vault, via OpenBao), and signing and encryption go through its transit engine.
- **Ingestion is idempotent.** Banks resend notifications and retries repeat requests, so a duplicate transaction is recognised and stored once.
- **Every transaction becomes an event.** Transactions are published on Apache Pulsar, with a separate namespace per tenant, so one tenant's events are never visible to another.
- **Storage per tenant.** Each tenant has its own ClickHouse database.

## What I'd point out

The hard part isn't calling a bank's API; it's making six different APIs behave the same way when they fail, retry and resend. Idempotent ingestion and one internal model are what make that manageable.
