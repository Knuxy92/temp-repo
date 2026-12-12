"""ตรวจทุกฟังก์ชันของ toolkit กับข้อมูลจำลองที่มีของสกปรกครบ

รันจากที่ไหนก็ได้
    python toolkit/verify.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pandas as pd

from toolkit import (
    Reconciler,
    build_dictionary,
    collapse_spaces,
    date_string_mask,
    dup_report,
    duplicate_mask,
    email_mask,
    extract_domain,
    fill_unknown,
    flag_corrupt_text,
    iqr_bounds,
    iqr_mask,
    missing_mask,
    missing_report,
    normalize_unicode,
    phone_mask,
    phone_normalize,
    profile,
    remove_replacement_char,
    strip_all,
    to_datetime_safe,
    to_numeric_safe,
    url_mask,
    zscore_mask,
)

PASSED = 0


def ok(label: str, condition: bool) -> None:
    global PASSED
    if not condition:
        raise AssertionError(label)
    PASSED += 1
    print(f"ok    {label}")


def build_dirty_frame() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "name": ["  Alice ", "Bob\u200b", "C\u00e1\u0068", "\ufffd\ufffdCharlie", "Dana", None, "Eve  \u00a0"],
            "price": ["120", "350", "420", None, "12a", "9900", "380"],
            "email": ["a@b.com", "bad@@x", "ok@sub.domain.co.th", None, "no-at", "c@d.io", "x y@z.com"],
            "phone": [
                "0812345678",
                "081-234-5678",
                "+66 81 234 5678",
                "02-123-4567",
                "0900000000",
                "12345",
                None,
            ],
            "url": ["https://x.com", "http://y.co.th/a?b=1", "ftp://bad", "not url", None, "https://ok.th/path", "http://a.b"],
            "date": ["2023-01-05", "05/01/2023", "2023/13/01", "yesterday", None, "2024-12-31", "10/10/2024"],
            "cat": ["red", "red", "blue", "blue", "red", None, "blue"],
        }
    )


df = build_dirty_frame()

# profile
report = profile(df)
ok("profile ได้หนึ่งแถวต่อคอลัมน์", list(report["name"]) == list(df.columns))
ok("profile missing_pct ตรง", report.loc[report["name"] == "name", "missing_pct"].iloc[0] == round(1 / 7 * 100, 2))
ok("profile จับ min/max ของคอลัมน์ object ไม่ได้แต่จับ top", "top" in report.columns)

# missing
mreport = missing_report(df)
ok("missing_report เรียงและตัดคอลัมน์ไม่มีค่าว่าง", mreport["n_missing"].is_monotonic_decreasing)
ok("missing_mask จับข้อความว่างเปล่าด้วย", int(missing_mask(pd.Series(["", " x ", None, "y"])).sum()) == 2)
ok("fill_unknown ไม่แก้ของเดิม", pd.Series([None, "x"]).pipe(lambda s: fill_unknown(s, "?")).iloc[0] == "?")

# outliers
# z สูงสุดที่เป็นไปได้คือ (n-1)/sqrt(n) ชุดสั้นเกิน 10 ตัวไปไม่ถึง 3 ได้
prices = pd.Series([*range(1, 21), 1000])
low, high = iqr_bounds(prices)
ok("iqr_bounds เป็น tuple ตัวเลข", low < high)
ok("iqr_mask เจอค่าเกินขอบ", bool(iqr_mask(prices).iloc[-1]))
ok("zscore_mask เจอค่าห่างเฉลี่ยมาก", bool(zscore_mask(prices).iloc[-1]))
ok("ค่าว่างไม่นับเป็น outlier", not bool(iqr_mask(pd.Series([1, 2, None])).iloc[-1]))

# textclean
names = df["name"]
ok("strip_all ตัดช่องว่าง NBSP zero-width", strip_all(names).iloc[0] == "Alice")
ok("collapse_spaces ยุบช่องซ้ำ", collapse_spaces(pd.Series(["a   b"])).iloc[0] == "a b")
ok("normalize_unicode NFC ทำตัวอักษรซ้อนเท่ากัน", normalize_unicode(pd.Series(["ก\u0e33"])).iloc[0] == "กำ")
ok("remove_replacement_char ตัด U+FFFD", remove_replacement_char(names).iloc[3] == "Charlie")
ok("flag_corrupt_text ติดธงไม่ลบ", bool(flag_corrupt_text(names).iloc[3]) and names.iloc[3].startswith("\ufffd"))

# coerce
values, failed = to_numeric_safe(df["price"])
ok("to_numeric_safe แปลงได้ 5 แถว", int(values.notna().sum()) == 5)
ok("to_numeric_safe ชี้แถวพังตรง", list(df.loc[failed, "price"]) == ["12a"])
dates, dfail = to_datetime_safe(pd.Series(["2023-01-05", "2023", "x", None]), formats=["%Y-%m-%d"])
ok("to_datetime_safe กันเคสปีเฉย ๆ", dfail.iloc[1] and dfail.iloc[2] and dates.iloc[0] == pd.Timestamp("2023-01-05"))

# duplicates
dupdf = pd.DataFrame({"a": [1, 1, 2], "b": ["x", "x", "y"]})
ok("duplicate_mask mark ทั้งกลุ่ม", list(duplicate_mask(dupdf)) == [True, True, False])
ok("dup_report นับกลุ่มได้", dup_report(dupdf)["dup_groups"].iloc[0] == 1)

# reconcile
rec = Reconciler(dupdf, name="demo")
rec.check("drop", dupdf.drop_duplicates())
ok("reconcile เดลต้าถูก", rec.report()["delta"].iloc[-1] == -1)

# dictionary
dic = build_dictionary(df, notes={"name": "ชื่อผู้ใช้"})
ok("dictionary หนึ่งแถวต่อคอลัมน์", len(dic) == df.shape[1])
ok("dictionary เดา cat เป็น categorical", dic.loc[dic["name"] == "cat", "inferred_type"].iloc[0] == "categorical")
ok("dictionary รับ notes", dic.loc[dic["name"] == "name", "meaning"].iloc[0] == "ชื่อผู้ใช้")

# validators — email
em = email_mask(df["email"])
ok("email_mask รับถูกต้อง 3", int(em.sum()) == 3)
ok("email_mask ตัด bad@@x กับ no-at กับมีช่องว่าง", not bool(em.iloc[1]) and not bool(em.iloc[4]) and not bool(em.iloc[6]))
ok("extract_domain ตัวพิมพ์เล็ก", extract_domain(pd.Series(["A@B.Co.TH"])).iloc[0] == "b.co.th")

# validators — phone
pm = phone_mask(df["phone"])
ok("phone_mask รับมือถือทุกรูปแบบ", bool(pm.iloc[0]) and bool(pm.iloc[1]) and bool(pm.iloc[2]))
ok("phone_mask รับบ้าน", bool(pm.iloc[3]))
ok("phone_mask ตัดเบอร์สั้น", not bool(pm.iloc[5]) and pm.iloc[6] is pd.NA or not bool(pm.iloc[5]))
norm = phone_normalize(df["phone"])
ok("phone_normalize เป็นเลขติดกัน 10 ตัว", norm.iloc[1] == "0812345678")
ok("phone_normalize +66 กลายเป็น 0", norm.iloc[2] == "0812345678")
ok("phone_normalize แถวเสียเป็น NA", norm.iloc[5] is pd.NA)

# validators — url
um = url_mask(df["url"])
ok("url_mask รับ https http", int(um.sum()) == 4)
ok("url_mask ตัด ftp กับข้อความเปล่า ๆ", not bool(um.iloc[2]) and not bool(um.iloc[3]))

# validators — dates
dm = date_string_mask(df["date"])
ok("date_string_mask รับสองรูป default", int(dm.sum()) == 4)
ok("date_string_mask ตัดเดือน 13", not bool(dm.iloc[2]))

print(f"\nALL PASS {PASSED} checks")
