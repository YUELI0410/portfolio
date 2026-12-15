"""Recalculate the examples using Python 3.10+ and the standard library.

The optional housing CSV is read locally. This script never downloads data or
writes to the portfolio. Published inputs and their scope are cited on each page.
"""
import argparse
import csv
import html
import json
import re
import sqlite3
from collections import defaultdict
from decimal import Decimal as D
from pathlib import Path
from statistics import median

HERE = Path(__file__).resolve().parent


def page(name):
    return (HERE / (name + ".html")).read_text(encoding="utf-8")


def check_housing(path):
    raw = re.search(r'id="towns">(.+?)</script>', page("home-sales"))
    towns = json.loads(raw[1])
    assert len(towns) == 18
    assert [sum(city[j][0] for city in towns.values()) for j in range(3)] == [35442, 35441, 35371]
    full, omitted, band = towns["Athens, GA"]
    assert full[1] - omitted[1] == 81510000
    assert [r[2] for r in (full, omitted, band)] == [370000]*3
    assert [r[3] for r in (full, omitted, band)] == [9, 11, 11]
    means = [D(r[1])/r[0] for r in (full, omitted, band)]
    assert round(means[0] - means[1], 2) == D("28801.50")
    assert round(means[0] - means[2], 2) == D("35738.17")
    for j in (1, 2):
        changed = {name for name, data in towns.items() if data[0][3] != data[j][3]}
        assert changed == {"Athens, GA", "State College, PA", "Madison, WI"}
    print("PASS  Website aggregates and Athens price sensitivity")
    if path is None:
        print("SKIP  Supply --sales CSV_PATH to rebuild all city results")
        return
    cases = [defaultdict(list) for _ in range(3)]
    campuses = set()
    with path.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            city = row["city"].strip() + ", " + row["state"].strip()
            campuses.add(row["university"].strip())
            price = D(row["sale_price"].replace(",", "").replace("$", ""))
            assert price.is_finite()
            cases[0][city].append(price)
            if not (city == "Athens, GA" and price == 81510000):
                cases[1][city].append(price)
            if 10000 <= price <= 5000000:
                cases[2][city].append(price)
    assert len(campuses) == 11
    capped = [v for v in cases[0]["Athens, GA"] if v <= 5000000]
    assert len(capped) == 2810 and round(sum(capped)/len(capped)) == 454835
    for j, sample in enumerate(cases):
        assert set(sample) == set(towns)
        avg = {k: sum(seq)/len(seq) for k, seq in sample.items()}
        for k, seq in sample.items():
            rank = 1 + sum(a > avg[k] for a in avg.values())
            actual = [len(seq), sum(seq), median(seq), rank]
            assert actual == towns[k][j], (k, j, actual, towns[k][j])
    print("PASS  Rebuilt all 54 city and scenario combinations from the CSV")


def check_hotel():
    # Percentage-point differences, in tenths of a point.
    assert (187 - 79, -11 - 23, 258 - 90) == (108, -34, 168)
    assert (45 - 35, 45 - 30) == (10, 15)
    print("PASS  Hotel growth gaps and change in outlook")


def check_power():
    # Annual minutes in tenths, using integer percentage weights.
    def gap(a, b, c, d, w):
        return D((c-a)*w + (d-b)*(100-w))/1000

    all_days = [gap(4554, 3124, 3662, 5105, w) for w in range(101)]
    ordinary = [gap(1103, 1214, 1270, 1332, w) for w in range(101)]
    assert all_days[50] == D("54.45") and ordinary[50] == D("14.25")
    assert all_days[68] > 0 > all_days[69] and min(ordinary) > 0
    assert round(D(1981)/2873*100, 2) == D("68.95")
    print("PASS  202 state comparisons across two outage definitions")

    # Synthetic test only. Both inputs have three rows despite a key mismatch.
    if sqlite3.sqlite_version_info < (3, 39, 0):
        print("SKIP  The full outer join example needs SQLite 3.39+")
        return
    db = sqlite3.connect(":memory:")
    try:
        db.execute("CREATE TABLE expected_states(fips TEXT PRIMARY KEY)")
        db.execute("INSERT INTO expected_states VALUES ('01'), ('02'), ('04')")
        db.execute("CREATE TABLE reliability(fips TEXT PRIMARY KEY, saidi REAL)")
        db.execute("INSERT INTO reliability VALUES ('01', 10), ('04', NULL), ('05', 20)")
        query = html.unescape(re.search(r"<code>(SELECT .*?)</code>", page("data-center"), re.S)[1])
        assert sorted(db.execute(query)) == [
            ("02", "missing state"), ("04", "missing metric"), ("05", "unexpected state")
        ]
        print("PASS  Coverage query on three deliberately mismatched test keys")
    finally:
        db.close()


def check_invoice():
    # Read the displayed rows and execute the SQL shown in the article.
    source = page("data-quality")
    raw = re.search(r"<tbody>(.*?)</tbody>", source, re.S)[1]
    rows = re.findall(r'<tr><th scope="row">(\w+)</th><td>(\d+)</td><td>£([\d.]+)</td><td>£([\d.]+)</td></tr>', raw)
    assert len(rows) == 7
    db = sqlite3.connect(":memory:")
    try:
        db.execute("CREATE TABLE sales_lines(invoice_no TEXT, product TEXT, quantity INTEGER, price_pence INTEGER)")
        for product, units, price, total in rows:
            assert int(units)*D(price) == D(total)
            db.execute("INSERT INTO sales_lines VALUES (?,?,?,?)", ("536365", product, int(units), int(D(price)*100)))
        query = html.unescape(re.search(r"<code>(SELECT .*?)</code>", source, re.S)[1])
        assert db.execute(query).fetchall() == [("536365", 7, 40, 13912)]
        first = db.execute("SELECT quantity*price_pence FROM sales_lines ORDER BY rowid LIMIT 1").fetchone()[0]
        unique = db.execute("SELECT SUM(DISTINCT quantity*price_pence) FROM sales_lines").fetchone()[0]
        assert (13912-first, 13912-unique) == (12382, 5598)
    finally:
        db.close()
    print("PASS  Seven invoice rows, published SQL and two failure cases")


def check_income():
    table = re.search(r"<tbody>(.*?)</tbody>", page("revenue-profit"), re.S)[1]
    rows = re.findall(r"<td>([\d,.]+)</td><td>([\d,.]+)</td>", table)
    data = [[D(v.replace(",", "")) for v in row] for row in rows]
    assert len(data) == 10
    for year in zip(*data):
        revenue, *expenses, total, equity, income = year
        assert sum(expenses) == total and revenue - total + equity == income
    change = [b-a for a, b in data]
    other = sum(change[i] for i in (1, 3, 4, 5))
    bridge = [change[0], -change[2], -change[6], -other, change[8]]
    assert bridge == list(map(D, ("1008.2", "-1772.4", "-892", "-762.6", "-53.4")))
    assert sum(bridge) == change[-1] == D("-2472.2")
    assert change[-1] + change[6] == D("-1580.2")
    assert round(change[-1]/data[-1][0]*100, 1) == D("-45.7")
    assert [round(100*value/rev, 1) for value, rev in zip(data[-1], data[0])] == [D("15.0"), D("7.9")]
    print("PASS  Both fiscal years and the five-part operating income bridge")


def check_price():
    for cost, expected in [(0, 148), (5000, 167), (10000, 215), (15000, 501), (16999, None), (17000, None)]:
        margin = 16999-cost
        target = (24999-cost)*100
        required = (target+margin-1)//margin if margin > 0 else None
        assert expected == required
        if expected:
            assert (expected-1)*margin < target <= expected*margin
    assert 24999*100 - 16999*147 == 1047
    assert 14999*100 - 6999*148 == 464048
    print("PASS  Revenue, contribution targets and nonpositive margins")


def check_chart():
    ratios = [(1640-b)/(1610-b) for b in range(0, 1606, 5)]
    assert ratios[-2:] == [4, 7] and round((ratios[0]-1)*100, 2) == 1.86
    assert all(b > a for a, b in zip(ratios, ratios[1:]))
    print("PASS  All 322 chart baseline settings")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run without -O so assertions are active.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sales", type=Path, help="Original college_town_home_sales.csv")
    args = parser.parse_args()
    check_housing(args.sales)
    check_hotel()
    check_power()
    check_invoice()
    check_income()
    check_price()
    check_chart()
