"""บันทึกยอดก่อนหลังของทุกขั้นตอน clean กันยอดเพี้ยนแบบหาสาเหตุไม่เจอ"""

from __future__ import annotations

import pandas as pd


class Reconciler:
    """เก็บยอดแถวต่อขั้นตอน แล้วรายงานกระทบยอดเป็นตาราง

    ใช้
        rec = Reconciler(df, name="my_data")
        rec.check("fill country", df2)
        rec.check("drop dup", df3)
        rec.report()            # ตาราง
        rec.save("log.csv")     # เขียน CSV
    """

    def __init__(self, df: pd.DataFrame, name: str = "dataset") -> None:
        self.name = name
        self._rows = len(df)
        self._history: list[dict] = [
            {"step": "start", "rows": self._rows, "delta": 0}
        ]

    def check(self, step: str, df: pd.DataFrame) -> None:
        """บันทึกยอดหลังขั้นตอนหนึ่ง พร้อมเดลต้าจากยอดก่อนหน้า"""
        rows = len(df)
        self._history.append({"step": step, "rows": rows, "delta": rows - self._rows})
        self._rows = rows

    def report(self) -> pd.DataFrame:
        return pd.DataFrame(self._history)

    def save(self, path: str) -> None:
        self.report().to_csv(path, index=False, encoding="utf-8-sig")
