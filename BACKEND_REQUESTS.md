# Requests to the backend (Member B) / data (Member C)

1. Please expose `GET /api/analytics/{dataset_id}/insights` (the service `generate_business_insights` already exists). The Business Insights page needs it.
2. Please add `GET /api/datasets` (newest first, with `status` and `capabilities`). For now the frontend keeps a local registry in the browser.
3. Please add `GET /api/datasets/{id}` returning status, capabilities, the last mapping and the `validation_report`. Right now the report is only returned by `/process`.
4. Insight texts are F&B-flavoured ("barista", "menu", "Happy Hour"). Please make the wording sector-neutral, or add a `sector` switch.
5. `/products`: `category_breakdown` shows "Uncategorized" unless a product master file is joined, even when `category` is mapped. Please use the mapped column.
6. `/trend`: `items` is `0` when quantity is not mapped. Please return `null` instead.
7. `/forecast` returns only the last 30 days of history. Please state this in the contract.
8. Please confirm the error contract `{detail: string}`: 400 for validation/capability errors, 404 for an unknown dataset.
9. Backend texts are Indonesian only. Optional: add stable `code`s plus params so the frontend can translate them.
