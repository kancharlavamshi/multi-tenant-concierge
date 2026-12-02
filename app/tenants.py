"""Fictional hotels for this demo. All data is synthetic."""

TENANTS: dict[str, dict] = {
    "birchwood_harbor": {"name": "Birchwood Harbor Inn"},
    "juniper_ridge": {"name": "Juniper Ridge Lodge"},
}


def get(tenant_id: str) -> dict | None:
    return TENANTS.get(tenant_id)
