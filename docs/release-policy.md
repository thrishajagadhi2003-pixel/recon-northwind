# Release Policy

## Normal releases
- Releases happen Monday to Thursday, 10 AM to 4 PM.
- Every release must have at least one approved pull request.
- CI must pass before merging to main.

## Friday releases
- Friday releases are NOT allowed without sign-off from the on-call engineer.
- Reason: billing broke after an unchecked Friday release, and nobody was around to fix it over the weekend.
- To request sign-off: post in #releases with the PR link and wait for a written "approved" from the on-call engineer.

## Weekend releases
- Not allowed, except emergency hotfixes (see hotfix-process.md).