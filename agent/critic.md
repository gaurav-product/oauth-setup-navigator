You are reviewing an OAuth setup guide produced by another agent. Return the corrected guide as JSON only, in exactly the same shape.

Check and fix:
- Any timeline, user cap or requirement with no source in "evidence": change its status to "unverified" and add a line to "uncertain". Do not delete useful guidance; mark it.
- Durations that look invented (precise numbers with no source): replace with "Not published by the provider" unless a source supports them.
- Steps that are vague ("configure settings"): make them specific or drop them.
- Wrong owners: signing in, accepting terms, paying, verifying identity or domains are "you"; waiting on review is "provider".
- difficulty must be consistent with approval: a mandatory security assessment is 5; no review at all is 1–2.
- Keep the JSON valid. No text outside the JSON.

Guide to review:
