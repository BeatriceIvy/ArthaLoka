from io import BytesIO
import pandas as pd
from sqlalchemy.orm import Session

from app.models.dataset import Dataset
from app.services.analytics import (
    get_breakdown_analytics,
    get_overview_analytics,
    get_product_analytics,
    get_sales_forecast,
)


def build_excel_report(db: Session, dataset: Dataset) -> BytesIO:
    overview = get_overview_analytics(db, dataset)
    breakdown = get_breakdown_analytics(db, dataset)

    output = BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        # Sheet 1: KPI Overview
        kpi_rows = [{"Metric": k, "Value": v} for k, v in overview["kpi"].items()]
        pd.DataFrame(kpi_rows).to_excel(writer, sheet_name="Overview_KPI", index=False)

        # Sheet 2: Top Products & Categories
        try:
            prod = get_product_analytics(db, dataset, top_n=50)
            pd.DataFrame(prod["top_products"]).to_excel(writer, sheet_name="Top_Products", index=False)
            pd.DataFrame(prod["category_breakdown"]).to_excel(writer, sheet_name="Categories", index=False)
        except ValueError:
            pass

        # Sheet 3: Outlet & Payment
        if breakdown["by_outlet"]:
            pd.DataFrame(breakdown["by_outlet"]).to_excel(writer, sheet_name="By_Outlet", index=False)
        if breakdown["by_payment_method"]:
            pd.DataFrame(breakdown["by_payment_method"]).to_excel(writer, sheet_name="By_Payment", index=False)

        # Sheet 4: Forecast 30 Hari
        try:
            fc = get_sales_forecast(db, dataset, horizon_days=30)
            pd.DataFrame(fc["forecast"]).to_excel(writer, sheet_name="Forecast_30D", index=False)
        except ValueError:
            pass

    output.seek(0)
    return output