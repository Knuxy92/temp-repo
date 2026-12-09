"""toolkit กล่องเครื่องมือ clean ข้อมูลตารางด้วย pandas ที่ไม่ผูกกับ dataset ใด

หลักการทุกฟังก์ชันคือ รับ Series หรือ DataFrame คืน mask, Series ใหม่,
หรือตารางรายงาน ไม่ mutate ของเดิม และไม่ hardcode ชื่อคอลัมน์
"""

from toolkit.coerce import to_datetime_safe, to_numeric_safe
from toolkit.dictionary import build_dictionary
from toolkit.duplicates import dup_report, duplicate_mask
from toolkit.missing import fill_unknown, missing_mask, missing_report
from toolkit.outliers import iqr_bounds, iqr_mask, zscore_mask
from toolkit.profile import profile
from toolkit.reconcile import Reconciler
from toolkit.textclean import (
    collapse_spaces,
    flag_corrupt_text,
    normalize_unicode,
    remove_replacement_char,
    strip_all,
)
from toolkit.validators import (
    date_string_mask,
    email_mask,
    extract_domain,
    phone_mask,
    phone_normalize,
    url_mask,
)

__all__ = [
    "Reconciler",
    "build_dictionary",
    "collapse_spaces",
    "date_string_mask",
    "dup_report",
    "duplicate_mask",
    "email_mask",
    "extract_domain",
    "fill_unknown",
    "flag_corrupt_text",
    "iqr_bounds",
    "iqr_mask",
    "missing_mask",
    "missing_report",
    "normalize_unicode",
    "phone_mask",
    "phone_normalize",
    "profile",
    "remove_replacement_char",
    "strip_all",
    "to_datetime_safe",
    "to_numeric_safe",
    "url_mask",
    "zscore_mask",
]
