import os

import httpx

INVENTORY_SERVICE_URL = os.environ.get(
    "INVENTORY_SERVICE_URL", "http://inventory-service:8000"
)


def service_request(
    method: str,
    path: str,
    **kwargs,
) -> httpx.Response:
    """
    Make a direct request to another internal service (bypasses Kong).

    Args:
        method: HTTP method (GET, POST, PUT, DELETE)
        path: Route path e.g. "/inventory/reserve"
        **kwargs: Passed to httpx (json, params, etc.)
    """
    with httpx.Client(base_url=INVENTORY_SERVICE_URL, timeout=15) as client:
        return client.request(method, path, **kwargs)
