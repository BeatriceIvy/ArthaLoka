"""Generic data profiler for ArthaLoka (Jobdesk C).

Usage:  python scripts/profile_dataset.py <file.csv> [--sep ;] [--date-col Date] [--amount-col TotalAmount]
Prints a Markdown profile: shape, dtypes, missing, duplicates, date format/range, amount sanity.
Never modifies the input file.
"""
import argparse
import pandas as pd


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--sep", default=None, help="delimiter (auto-detected if omitted)")
    ap.add_argument("--date-col", default=None)
    ap.add_argument("--amount-col", default=None)
    a = ap.parse_args()

    df = pd.read_csv(a.path, sep=a.sep, encoding="utf-8-sig", engine="python" if a.sep is None else "c")
    print(f"# Profile: {a.path}\n")
    print(f"- Rows: {len(df):,}\n- Columns: {df.shape[1]}\n- Full-row duplicates: {df.duplicated().sum():,}\n")
    print("| Column | Dtype | Missing | Missing % | Unique | Example |\n|---|---|---|---|---|---|")
    for c in df.columns:
        s = df[c]
        ex = s.dropna().iloc[0] if s.notna().any() else ""
        print(f"| {c} | {s.dtype} | {s.isna().sum():,} | {s.isna().mean()*100:.2f} | {s.nunique():,} | {str(ex)[:40]} |")
    if a.date_col:
        d = pd.to_datetime(df[a.date_col], errors="coerce")
        print(f"\n- Unparseable `{a.date_col}`: {d.isna().sum():,}\n- Range: {d.min()} -> {d.max()}")
    if a.amount_col:
        x = pd.to_numeric(df[a.amount_col], errors="coerce")
        print(f"\n- Non-numeric `{a.amount_col}`: {x.isna().sum():,}\n- Zero: {(x==0).sum():,}  Negative: {(x<0).sum():,}")
        print(x.describe().round(2).to_string())


if __name__ == "__main__":
    main()
