"""Turns the public files into the tables in data/.

You need this file only to rebuild data/ from the original files. data/sources.csv says where each one is published.

    python3 prepare_data.py FOLDER_WITH_THE_PUBLIC_FILES

The folder holds caiso/ (the price files), profiles/ (PG&E's shapes) and sheets.json (the rows of Ava's PDF sheets).

What it does:
  1. Hourly market prices (California ISO, day-ahead, PG&E load area): 12 months, in local clock hours.
  2. Hourly load shapes (PG&E class load profiles): each shape becomes shares of one year of use.
  3. Three invented shapes, made in this file and marked as invented in groups.csv.
  4. Rates and exit fees from Ava's 2026 sheets, as one row for each published price.
"""
import csv, datetime as dt, io, json, sys, zipfile
from pathlib import Path

FIRST, DAYS = dt.date(2025, 12, 1), 365            # December 1, 2025 to November 30, 2026
OUT = Path(__file__).resolve().parent / "data"
SHARE = 100_000_000                                # each shape adds up to about this number over the year

# our name: (PG&E file, how the file is written)
SHAPES = {
    "home": ("e1.xls", "dynamic"), "b1": ("a1.xls", "dynamic"), "b6": ("a6.xls", "dynamic"),
    "b10": ("a10.xls", "dynamic"), "b19": ("e19s.xls", "dynamic"), "b20s": ("e20s.xls", "dynamic"),
    "b20p": ("e20p.xls", "dynamic"), "aga1": ("AG4A-2026.csv", "static"), "agb": ("AG4B-2026.csv", "static"),
    "agc": ("AG5B-2026.csv", "static"), "light": ("LS1-2026.csv", "static"), "signal": ("TC1-2026.csv", "static"),
}


def market_prices(folder):
    """Day-ahead price for each clock hour, in dollars per MWh. The hour that is missing in March takes the average of
    its neighbors. The hour that comes twice in November takes the average of both."""
    seen = {}
    for name in sorted(folder.glob("*.zip")):
        with zipfile.ZipFile(name) as z:
            for row in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), "utf-8")):
                if row["LMP_TYPE"] != "LMP":
                    continue
                start = dt.datetime.fromisoformat(row["INTERVALSTARTTIME_GMT"]).replace(tzinfo=None)
                seen.setdefault(clock(start), {})[start] = float(row["MW"])
    out = []
    for i in range(DAYS * 24):
        hour = dt.datetime.combine(FIRST, dt.time()) + dt.timedelta(hours=i)
        found = seen.get(hour)
        if not found:
            before, after = seen[hour - dt.timedelta(hours=1)], seen[hour + dt.timedelta(hours=1)]
            found = {0: (mean(before) + mean(after)) / 2}
            print("filled from its neighbors:", hour)
        elif len(found) > 1:
            print("average of two hours:", hour)
        out.append(round(mean(found), 2))
    return out


def mean(values):
    return sum(values.values()) / len(values)


def clock(utc):
    """UTC to Pacific clock time. Summer time runs from the second Sunday of March to the first Sunday of November."""
    def sunday(month, n):
        first = dt.date(utc.year, month, 1)
        return first + dt.timedelta(days=(6 - first.weekday()) % 7 + 7 * (n - 1))
    begin = dt.datetime.combine(sunday(3, 2), dt.time(10))
    end = dt.datetime.combine(sunday(11, 1), dt.time(9))
    return utc - dt.timedelta(hours=7 if begin <= utc < end else 8)


def load_shape(path, kind):
    """24 values for each day. Static files describe 2026 only, so December 2025 uses the same weekday of December 2026."""
    days = {}
    if kind == "dynamic":
        for row in csv.reader(path.open(encoding="latin-1"), delimiter="\t"):
            if len(row) >= 26 and row[1][:2].isdigit():
                day = dt.datetime.strptime(row[1], "%m/%d/%Y").date()
                if day >= FIRST:                   # the file starts in 2000 and has gaps in its first years
                    days[day] = [float(v) for v in row[2:26]]
    else:
        for row in csv.reader(path.open(encoding="latin-1")):
            if len(row) >= 50 and row[1][:2].isdigit():
                half = [float(v) for v in row[2:50]]
                days[dt.datetime.strptime(row[1], "%m/%d/%Y").date()] = [half[2 * h] + half[2 * h + 1] for h in range(24)]
    out = []
    for i in range(DAYS):
        day = FIRST + dt.timedelta(days=i)
        if day not in days and kind == "static":
            day += dt.timedelta(days=364)
        out += days[day]
    return out


def shares(values):
    total = sum(values)
    return [round(v / total * SHARE) for v in values]


def invented(home):
    """Three shapes that nobody measured. The home part is PG&E's shape for homes. The sizes are chosen so that the use
    in a month and the average rate come close to what Ava and PG&E publish for these two plans."""
    homes, car, warm = [v / sum(home) for v in home], [], []
    for i in range(DAYS * 24):
        day, h = FIRST + dt.timedelta(days=i // 24), i % 24
        car.append(1.0 if h < 6 else 0.3 if h < 15 else 0.1 if h < 21 else 0.3)
        warm.append({11: 1.2, 12: 1.6, 1: 1.6, 2: 1.4, 3: 1.1}.get(day.month, 0.7))
    car, warm = [v / sum(car) for v in car], [v / sum(warm) for v in warm]
    return {
        "home_ev": shares([400 * a + 310 * b for a, b in zip(homes, car)]),         # kWh a month: 400 home, 310 car
        "home_electric": shares([450 * a + 472 * b for a, b in zip(homes, warm)]),  # 450 home, 472 heat, water and car
        "flat": shares([1.0] * (DAYS * 24)),                                        # the same use in every hour
    }


def write(name, header, rows):
    with (OUT / name).open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    print(f"{name}: {len(rows)} rows")


def main(folder):
    OUT.mkdir(exist_ok=True)
    price = market_prices(folder / "caiso")
    raw = {k: load_shape(folder / "profiles" / f, kind) for k, (f, kind) in SHAPES.items()}
    shape = {k: shares(v) for k, v in raw.items()}
    shape.update(invented(raw["home"]))
    rows = []
    for i in range(DAYS * 24):
        hour = dt.datetime.combine(FIRST, dt.time()) + dt.timedelta(hours=i)
        rows.append([hour.strftime("%Y-%m-%d %H:00"), f"{price[i]:.2f}"] + [shape[k][i] for k in shape])
    write("hours.csv", ["hour", "market_price"] + list(shape), rows)

    sheets = json.loads((folder / "sheets.json").read_text())
    write("ava_rate_sheets_2026.csv", ["vintage", "rate", "period", "unit", "bright_choice", "renewable_100", "exit_fee", "pge"],
          [[r["v"], r["rate"], r["bd"], r["unit"], r["bc"], r["r1"], r["fee"], r["pge"]] for r in sheets])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
