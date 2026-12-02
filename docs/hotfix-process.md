# Hotfix Process

A hotfix is only for a live production problem affecting customers.

1. Tell the on-call engineer in #incidents before changing anything.
2. Create a branch named hotfix/<short-name>.
3. Get one quick review from the on-call engineer.
4. Deploy, then watch the dashboards for 30 minutes.
5. Write a short incident note within 2 working days.

"I want to ship my feature early" is NOT a hotfix.