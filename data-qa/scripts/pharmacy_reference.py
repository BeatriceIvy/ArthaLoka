"""Hitung angka acuan (reference values) IRPD dari file LENGKAP untuk test case QA.

Pemakaian (di laptop, pada file asli, bukan contoh):
    python scripts/pharmacy_reference.py "path/ke/sales_raw.csv" "path/ke/stock_raw.csv" > reference_pharmacy.txt

Hanya membaca file; tidak mengubah apa pun. Butuh: pip install pandas
Format tanggal sumber: "02 Jan 2023 10:04:29" (bulan singkatan Inggris).
Stok memakai teks "9.690 Tab" (titik = pemisah ribuan, koma = desimal).
"""
import sys
import pandas as pd


def read(path):
    try:
        return pd.read_csv(path, encoding="utf-8-sig", dtype=str, keep_default_na=False, na_values=[""])
    except Exception as e:  # file contoh yang terpotong per baris bisa gagal; file asli seharusnya valid
        print(f"[peringatan] gagal baca penuh ({e}); membaca ulang dengan melewati baris rusak")
        return pd.read_csv(path, encoding="utf-8-sig", dtype=str, keep_default_na=False,
                           na_values=[""], on_bad_lines="skip", engine="python")


def num(x):
    return pd.to_numeric(x, errors="coerce")


def qty(x):
    if pd.isna(x):
        return float("nan")
    return float(x.rsplit(" ", 1)[0].replace(".", "").replace(",", "."))


def sales_report(path):
    s = read(path)
    print(f"# SALES: {path}")
    print(f"baris: {len(s):,}  kolom: {s.shape[1]}")
    dt = pd.to_datetime(s["DateTime"], format="%d %b %Y %H:%M:%S", errors="coerce")
    print(f"tanggal gagal parse: {dt.isna().sum():,}  rentang: {dt.min()} -> {dt.max()}")
    print(f"invoice unik: {s['InvoiceNumber'].nunique():,}  duplikat baris penuh: {s.duplicated().sum():,}")
    tp = num(s["TotalPrice"])
    print(f"TotalPrice: total={tp.sum():,.0f} rata2/baris={tp.mean():,.1f} median={tp.median():,.0f} maks={tp.max():,.0f} nol={(tp==0).sum():,} negatif={(tp<0).sum():,}")
    inv = s.assign(tp=tp).groupby("InvoiceNumber")["tp"].sum()
    print(f"nilai per invoice: rata2={inv.mean():,.1f} median={inv.median():,.0f}")
    q, u, sb, da = num(s["Quantity"]), num(s["UnitPrice"]), num(s["Subtotal"]), num(s["DiscountAmount"])
    mm = (q * u - sb).abs() > 1
    print(f"Subtotal != Qty*UnitPrice: {mm.sum():,}; dijelaskan DiscountAmount: {((q*u-da-sb).abs()[mm] <= 1).sum():,}")
    print(f"TotalPrice != Subtotal: {((tp - sb).abs() > 1).sum():,}")
    m = s.assign(m=dt.dt.to_period("M"), tp=tp).groupby("m").agg(baris=("tp", "size"), pendapatan=("tp", "sum"))
    print("\n## per bulan (baris, pendapatan)\n" + m.to_string())
    for c in ["PaymentType", "Category", "DrugClass", "Unit"]:
        print(f"\n## {c}\n" + s[c].value_counts(dropna=False).head(12).to_string())
    print("\n## 10 obat terbanyak (jumlah baris)\n" + s["DrugName"].value_counts().head(10).to_string())
    rev = s.assign(tp=tp).groupby("DrugName")["tp"].sum().sort_values(ascending=False).head(10)
    print("\n## 10 obat pendapatan terbesar\n" + rev.to_string())
    shift = s["Shift"].str.extract(r"-([A-Za-z]+)-")[0]
    print("\n## penulisan shift (huruf besar/kecil tidak seragam?)\n" + shift.value_counts().to_string())
    miss = s.isna().mean().mul(100).round(2)
    print("\n## kolom dengan nilai kosong (%)\n" + miss[miss > 0].to_string())


def stock_report(path):
    t = read(path)
    print(f"\n\n# STOCK: {path}")
    print(f"baris: {len(t):,}  kolom: {t.shape[1]}")
    dt = pd.to_datetime(t["DateTime"], format="%d %b %Y %H:%M:%S", errors="coerce")
    print(f"tanggal gagal parse: {dt.isna().sum():,}  rentang: {dt.min()} -> {dt.max()}")
    ini, si, so, rem = (t[c].map(qty) for c in ["InitialStock", "StockIn", "StockOut", "RemainingStock"])
    print(f"saldo tidak cocok (Initial+In-Out != Remaining): {((ini+si-so-rem).abs() > 0.01).sum():,}")
    print(f"stok akhir negatif: {(rem < 0).sum():,}")
    for c in ["Warehouse", "DrugType", "Status", "Category"]:
        print(f"\n## {c}\n" + t[c].value_counts(dropna=False).head(10).to_string())
    d = t["TransactionDescription"].str.extract(r"^([A-Za-z ]+)")[0].str.strip().str.lower()
    print("\n## jenis TransactionDescription (10 teratas)\n" + d.value_counts().head(10).to_string())


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sales_report(sys.argv[1])
    if len(sys.argv) > 2:
        stock_report(sys.argv[2])
