When a customer lets your platform run inside their AWS account, the safe way in is a **cross-account IAM role**. The customer creates a role that trusts your AWS account, and your service assumes it. You never see their access keys.

There is a catch, and AWS calls it the **confused deputy problem**.

## The attack

Your platform has one AWS account, and every customer's role trusts that account. Suppose a role's trust policy says only "trust the platform's account":

1. Customer A signs up and gives you the ARN of their role.
2. Attacker B signs up too, but instead of their own role, types **Customer A's role ARN**.
3. Your service, acting for B, assumes the role. AWS allows it, because the role trusts your account.
4. B now drives your platform against A's account.

Your service is the deputy: it has the authority and is tricked into using it for the wrong customer. ARNs aren't secret, so guessing or finding one is easy.

## The fix: an External ID that you issue

```json
{
  "Effect": "Allow",
  "Principal": { "AWS": "arn:aws:iam::<platform-account-id>:root" },
  "Action": "sts:AssumeRole",
  "Condition": {
    "StringEquals": { "sts:ExternalId": "<id issued to this customer>" }
  }
}
```

- **The platform generates the External ID** and shows it to the customer during signup. The customer pastes it into their trust policy.
- **The platform always sends the External ID it issued to the tenant it is acting for**, never one supplied in the request.
- Now B can type A's ARN, but our service will assume it with **B's** External ID, and A's role refuses it.

The External ID is not a password. It is a binding between "this role" and "this customer of ours", so it only works if the customer can't choose it.

## Check that the condition is really there

A customer can paste the role ARN and forget the condition, and everything still works, which hides the problem. When we test the connection during signup, we try twice:

1. `AssumeRole` **with** the External ID must succeed.
2. `AssumeRole` **without** it must fail.

If the second call succeeds, the role is open to the confused deputy. The signup refuses it with a specific error (`EXTERNAL_ID_NOT_REQUIRED`) so the customer knows exactly what to fix in the trust policy.

The same test also checks that the role has every permission the cluster needs, and returns the missing actions by name rather than failing halfway through provisioning.

## One more rule

Role ARNs, External IDs and temporary credentials are redacted from every logged request and response. They are what an attacker would need, so they don't belong in logs.
