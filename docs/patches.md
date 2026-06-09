# Patches

Documentation for Phoenix patches applied on top of VS Code.

---

## fix-policies

**Replace `@vscode/policy-watcher` with `@phoenix/policy-watcher`**

VS Code uses `@vscode/policy-watcher` to enforce Group Policy Objects (GPOs) on
Windows. That package reads from:

```
HKLM\SOFTWARE\Policies\Microsoft\<productName>
```

Phoenix forks this into `@phoenix/policy-watcher`, which takes a separate
`vendorName` argument. The `createWatcher()` call becomes:

```ts
createWatcher('Phoenix', this.productName, ...)
```

Because Phoenix sets `product.nameLong = 'Phoenix'` (via `prepare_vscode.sh`),
`this.productName` resolves to `'Phoenix'` at runtime. Therefore, the final
Windows registry key that Phoenix reads policies from is:

```
HKLM\SOFTWARE\Policies\Phoenix\Phoenix\<PolicyName>
```

(or `HKCU\SOFTWARE\Policies\Phoenix\Phoenix\<PolicyName>` for per-user policies)

This differs from VS Code's path (`Microsoft\VSCode`) and is the root cause of
[issue #2714](https://github.com/Phoenix/phoenix/issues/2714) where users mirror
VS Code's registry structure and find their GPOs ignored. Enterprise admins must
use the Phoenix-specific registry path.

### References

- [Phoenix issue #2714](https://github.com/Phoenix/phoenix/issues/2714)
- [Phoenix/policy-watcher — RegistryPolicy.hh](https://github.com/Phoenix/policy-watcher/blob/main/src/windows/RegistryPolicy.hh)
