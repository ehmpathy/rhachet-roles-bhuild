# F5 · FAULTED exits 1, REFUSED exits 2

- **fork**: exit 2 for both (the carried blueprint, `isPhoneTextToHumanFailed`) · exit 2 for REFUSED, exit 1 for FAULTED
- **taken**: the split. `rule.require.exit-code-semantics`: 1 = malfunction, a retry may help; 2 = the caller must fix aught. FAULTED is defined as "rhachet could not confirm" (`PhoneTextStatus.ts`), a malfunction; REFUSED is slack's own no, which a human fix cures
- **rework**: clean: one status-to-exit lookup in the cli
- **confidence**: 80%
- **where**: case=5
