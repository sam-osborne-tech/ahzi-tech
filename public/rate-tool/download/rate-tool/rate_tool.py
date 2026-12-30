"""Rate tool: what each customer group pays, what it costs to serve, and what is left for the agency.

A demonstration by Ahzi with public data and invented examples. Not made or approved by Ava Community Energy.
It needs Python 3.9 or newer and nothing else.

    python3 rate_tool.py                                 the published rates of 2026
    python3 rate_tool.py --year 2027                     the rates and prices expected for 2027
    python3 rate_tool.py --set evening_shift=0.10        move 10 percent of the use from 4 to 9 PM to midday
    python3 rate_tool.py --set renewable_premium=0.015   Renewable 100 at 1.5 cents above PG&E
    python3 rate_tool.py --vintage 2021 --peak "three highest hours"
    python3 rate_tool.py --out results                   write every table as a CSV file

Inputs are the tables in data/. README.md says how each input changes each result.
The letters in the comments are those of section 3.2.II of the request.
"""
from __future__ import annotations

import argparse
import csv
import operator
from dataclasses import dataclass, field, replace
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
PRODUCTS = ("Bright Choice", "Renewable 100")
PEAKS = ("highest hour", "three highest hours", "4 to 9 PM swing")   # footnote 3 of the request
MIDDAY, EVENING, SUMMER, SPRING = range(9, 14), range(16, 21), range(6, 10), range(3, 6)
SEASONS = ("Spring", "Summer", "Fall and Winter")
MONTHS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]                     # December 2025 to November 2026


# ---------------------------------------------------------------- inputs

@dataclass(frozen=True)
class Group:
    key: str
    name: str
    kind: str
    plan: str
    rate: str
    shape: str
    shape_is: str
    kwh_month: float
    accounts: float
    renewable_100: float
    published_rate: float


@dataclass(frozen=True)
class Scenario:
    """The published numbers of one year, and what somebody changed."""
    numbers: dict
    evening_shift: float = 0.0          # part of the use from 4 to 9 PM that moves to 9 AM to 2 PM of the same day
    growth: dict = field(default_factory=dict)   # kind of group -> change of its load, 0.05 = 5 percent more
    peak: str = PEAKS[0]

    def __getitem__(self, name):
        return self.numbers[name]


class Data:
    """Every table in data/, read once."""

    def __init__(self, folder=DATA):
        def rows(name):
            with (folder / name).open(newline="") as f:
                return list(csv.DictReader(f))

        hours = rows("hours.csv")
        self.month = [int(r["hour"][5:7]) for r in hours]
        self.clock = [int(r["hour"][11:13]) for r in hours]
        self.price = [float(r["market_price"]) for r in hours]                  # dollars per MWh
        self.shape = {}
        for name in list(hours[0])[2:]:
            values = [int(r[name]) for r in hours]
            total = sum(values)
            self.shape[name] = [v / total for v in values]                      # share of a year's use

        self.groups = [Group(**{k: float(v) if k in ("kwh_month", "accounts", "renewable_100", "published_rate") else v
                                for k, v in r.items()}) for r in rows("groups.csv")]
        self.published = rows("ava_rate_sheets_2026.csv")
        self.pge, self.fee, self.per_kw = {}, {}, set()
        for r in self.published:
            self.pge[r["rate"], r["period"]] = float(r["pge"])
            if r["unit"] == "kWh":
                self.fee[r["rate"], int(r["vintage"])] = float(r["exit_fee"])
            else:
                self.per_kw.add((r["rate"], r["period"]))
        self.assumptions = rows("assumptions.csv")
        self.history = rows("product_history.csv")

    def scenario(self, year=2026, **changes):
        numbers = {r["name"]: float(r[f"year_{year}"]) for r in self.assumptions}
        numbers.update({k: v for k, v in changes.items() if k in numbers})
        return Scenario(numbers, **{k: v for k, v in changes.items() if k not in numbers})


def price_period(rate, month, hour):
    """The price period of an hour, as PG&E's schedules define it. Ava uses the same periods."""
    season = "Summer" if month in SUMMER else "Winter"
    if rate in ("E1", "LS", "TC1"):
        return "Flat"
    if rate.startswith("AG"):
        return f"Peak {season}" if hour in range(17, 20) else f"Off-Peak {season}"
    if hour in EVENING:
        return f"Peak {season}"
    if rate == "ETOUC":
        return f"Off-Peak {season}"
    if rate in ("EV2", "EELEC"):
        return f"Part-Peak {season}" if hour == 15 or hour >= 21 else f"Off-Peak {season}"
    if month in SPRING and hour in MIDDAY:
        return "Super-Off-Peak Winter"
    if season == "Summer" and rate != "B6" and hour in (14, 15, 21, 22):
        return "Part-Peak Summer"
    return f"Off-Peak {season}"


# ---------------------------------------------------------------- one model for all questions

class Model:
    """One scenario, worked out for every hour of the year."""

    def __init__(self, data, scenario, extra=()):
        self.data, self.s = data, scenario
        self.groups = [replace(g, accounts=g.accounts * (1 + scenario.growth.get(g.kind, 0))) for g in data.groups]
        self.groups += list(extra)
        self.load = {g.key: self._load(g) for g in self.groups}                 # kWh in each hour, one customer
        self.year = {g.key: sum(self.load[g.key]) for g in self.groups}
        self.sold = sum(g.accounts * self.year[g.key] for g in self.groups)     # kWh of all customers
        self.count = sum(g.accounts for g in self.groups)
        self.system = [sum(x) for x in zip(*([g.accounts * v for v in self.load[g.key]] for g in self.groups))]
        self.bill = {g.key: self._bill(g) for g in self.groups}
        self.market = {k: sum(map(operator.mul, load, data.price)) / 1000 for k, load in self.load.items()}
        self._capacity()

    def _load(self, g):
        """(b) An average customer's use in each hour, after the evening shift."""
        load = [share * g.kwh_month * 12 for share in self.data.shape[g.shape]]
        moved = self.s.evening_shift
        if moved:
            for day in range(0, len(load), 24):
                part = sum(load[day + h] for h in EVENING) * moved
                for h in EVENING:
                    load[day + h] *= 1 - moved
                for h in MIDDAY:
                    load[day + h] += part / len(MIDDAY)
        return load

    def _capacity(self):
        """Capacity is scarce in the evening, when solar power fades. So this counts the hours from 4 to 9 PM: Ava buys for
        the highest of them in each month. The definition of the peak decides only who carries the cost, not how much
        it is in total."""
        s, system = self.s, self.system
        price = s["capacity_price"] * (1 + s["capacity_reserve"]) * s["losses"]             # dollars per kW and month
        evenings = {m: [i for i, x in enumerate(self.data.month) if x == m and i % 24 in EVENING] for m in MONTHS}
        top = {m: sorted(evenings[m], key=lambda i: (-system[i], i))[:3] for m in MONTHS}
        self.peak_hour = {m: top[m][0] for m in MONTHS}
        self.capacity_total = price * sum(system[i] for i in self.peak_hour.values())

        def carried(load):
            total = 0.0
            for m in MONTHS:
                if s.peak == PEAKS[0]:
                    total += load[top[m][0]]
                elif s.peak == PEAKS[1]:
                    total += sum(load[i] for i in top[m]) / 3
                else:
                    day = top[m][0] - top[m][0] % 24
                    window = [load[day + h] for h in EVENING]
                    total += max(window) - min(window)
            return total

        own = {g.key: carried(self.load[g.key]) for g in self.groups}
        whole = sum(g.accounts * own[g.key] for g in self.groups)
        self.capacity = {k: self.capacity_total * v / whole for k, v in own.items()}        # dollars a year, one customer

    # ------------------------------------------------------------ what a customer pays

    def price(self, rate, period, product, vintage):
        """Ava's rule: PG&E's rate, minus the discount or plus the premium, minus the customer's exit fee."""
        s, demand = self.s, (rate, period) in self.data.per_kw
        base = self.data.pge[rate, period] * (1 + s["pge_rates"])
        fee = 0.0 if demand else self.data.fee[rate, vintage] * (1 + s["exit_fee"])
        if product == PRODUCTS[0]:
            return base * (1 - s["bright_discount"]) - fee
        return base + (0.0 if demand else s["renewable_premium"]) - fee

    def _bill(self, g):
        """What the bill counts: kWh in each price period, and the highest hour of each month if the plan charges for it."""
        d, use, top = self.data, {}, {}
        named = {(m, h): price_period(g.rate, m, h) for m in MONTHS for h in range(24)}
        for kwh, month, hour in zip(self.load[g.key], d.month, d.clock):
            period = named[month, hour]
            use[period] = use.get(period, 0.0) + kwh
            if kwh > top.get((month, period), 0.0):
                top[month, period] = kwh
        for (month, period), kw in top.items():
            charge = {"Peak Summer": "Max Peak Demand Summer", "Peak Winter": "Max Peak Demand Winter",
                      "Part-Peak Summer": "Max Part-Peak Demand"}.get(period)
            if (g.rate, charge) in d.pge:
                use[charge] = use.get(charge, 0.0) + kw
        return use

    def revenue(self, g, product, vintage):
        """Dollars a year from one customer."""
        return sum(n * self.price(g.rate, period, product, vintage) for period, n in self.bill[g.key].items())

    # ------------------------------------------------------------ what serving a customer costs

    def cost(self, g, product, revenue):
        """Dollars a year for one customer, in five parts."""
        s, kwh = self.s, self.year[g.key]
        energy = self.market[g.key] * (1 + s["energy_price"]) * s["losses"]
        if product == PRODUCTS[0]:
            clean = kwh / 1000 * (s["bright_renewable"] * s["renewable_price"] + s["bright_carbon_free"] * s["carbon_free_price"])
        else:
            clean = kwh / 1000 * s["renewable_price"]
        service = s["service_cost"] / self.count + s["scheduling_cost"] * kwh / self.sold + s["unpaid"] * revenue
        return {"energy": energy, "capacity": self.capacity[g.key], "clean": clean, "service": service,
                "overhead": s["overhead_cost"] * kwh / self.sold}

    # ------------------------------------------------------------ results

    def group(self, g, product=PRODUCTS[0], vintage=2018):
        """(a) One group against its cost of service, in cents per kWh and dollars a year."""
        paid = self.revenue(g, product, vintage)
        cost = self.cost(g, product, paid)
        cents = 100 / self.year[g.key]
        full = sum(cost.values())
        return {"group": g.name, "plan": g.plan, "product": product, "vintage": vintage, "kwh_month": self.year[g.key] / 12,
                "rate": paid * cents, **{k: v * cents for k, v in cost.items()}, "cost": full * cents,
                "left": (paid - full) * cents, "left_direct": (paid - full + cost["overhead"]) * cents,
                "left_customer_year": paid - full}

    def agency(self):
        """All groups, both products and the example's mix of vintages: revenue, cost and what is left, in million dollars."""
        s, mix = self.s, {v: self.s[f"share_{v}"] for v in (2018, 2021, 2025)}
        out = {"sold_gwh": self.sold / 1e6, "peak_mw": max(self.system[i] for i in self.peak_hour.values()) / 1000, "revenue": 0.0, "exit_fee": 0.0,
               "energy": 0.0, "capacity": 0.0, "clean": 0.0, "service": 0.0, "overhead": 0.0}
        for g in self.groups:
            for product, share in zip(PRODUCTS, (1 - g.renewable_100, g.renewable_100)):
                paid = sum(part * self.revenue(g, product, v) for v, part in mix.items())
                out["revenue"] += g.accounts * share * paid / 1e6
                for k, v in self.cost(g, product, paid).items():
                    out[k] += g.accounts * share * v / 1e6
            fee = sum(part * self.data.fee[g.rate, v] for v, part in mix.items()) * (1 + s["exit_fee"])
            out["exit_fee"] += g.accounts * self.year[g.key] * fee / 1e6
        out["cost"] = sum(out[k] for k in ("energy", "capacity", "clean", "service", "overhead"))
        out["left"] = out["revenue"] - out["cost"]
        for k in ("revenue", "exit_fee", "cost", "left"):
            out[k + "_cents"] = out[k] * 1e8 / self.sold
        return out

    def product_gap(self, g, vintage=2018):
        """(c) Renewable 100 against Bright Choice: what the customer pays more, and what it costs more. Cents per kWh."""
        bright, renewable = (self.group(g, p, vintage) for p in PRODUCTS)
        s = self.s
        extra = (1 - s["bright_renewable"]) * s["renewable_price"] - s["bright_carbon_free"] * s["carbon_free_price"]
        discount = renewable["rate"] - bright["rate"] - 100 * s["renewable_premium"]
        return {"group": g.name, "price_gap": renewable["rate"] - bright["rate"], "cost_gap": extra / 10,
                "premium_at_cost": extra / 10 - discount}

    def day(self, g, product=PRODUCTS[0], vintage=2018):
        """(e) An average day in three seasons: price and cost of each clock hour, in cents per kWh. For this picture the
        cost of capacity is spread over the hours from 4 to 9 PM."""
        s, d = self.s, self.data
        evening = sum(v for v, h in zip(self.system, d.clock) if h in EVENING)
        capacity = self.capacity_total / evening * 100
        flat = (s["bright_renewable"] * s["renewable_price"] + s["bright_carbon_free"] * s["carbon_free_price"]
                if product == PRODUCTS[0] else s["renewable_price"]) / 10
        season = {m: "Spring" if m in SPRING else "Summer" if m in SUMMER else "Fall and Winter" for m in MONTHS}
        paid = {(m, h): self.price(g.rate, price_period(g.rate, m, h), product, vintage) for m in MONTHS for h in range(24)}
        sums = {(name, h): [0, 0.0, 0.0, 0.0] for name in SEASONS for h in range(24)}
        for kwh, dollars, m, h in zip(self.load[g.key], d.price, d.month, d.clock):
            cell = sums[season[m], h]
            cell[0] += 1
            cell[1] += kwh
            cell[2] += kwh * paid[m, h]
            cell[3] += kwh * dollars / 1000
        return {name: [{"hour": h, "kwh": kwh / n, "price": 100 * dollars / kwh,
                        "cost": 100 * market * (1 + s["energy_price"]) * s["losses"] / kwh + flat + (capacity if h in EVENING else 0)}
                       for h, (n, kwh, dollars, market) in ((h, sums[name, h]) for h in range(24))] for name in SEASONS}


def large_load(data, scenario, megawatts=20.0, use=1.0, vintage=2025):
    """(d) A new customer that runs day and night, such as a data center, on PG&E's plan for the highest voltage.
    The floor is what serving it adds to Ava's cost. Below the floor every other customer would pay for it."""
    g = Group("new", "New Large Customer", "new", "B-20 Transmission", "B20T", "flat", "invented",
              megawatts * 1000 * use * 730, 1, 0.0, 0.0)
    before, after = Model(data, scenario), Model(data, scenario, [g])
    out = {"megawatts": megawatts, "gwh": after.year["new"] / 1e6}
    for product in PRODUCTS:
        paid, cents = after.revenue(g, product, vintage), 100 / after.year["new"]
        added = after.cost(g, product, paid)
        parts = {"energy": added["energy"] * cents, "capacity": (after.capacity_total - before.capacity_total) * cents,
                 "clean": added["clean"] * cents}
        floor = (sum(parts.values()) + scenario["scheduling_cost"] * 100 / after.sold) / (1 - scenario["unpaid"])
        rate = paid * cents
        out[product] = {"rate": rate, **parts, "service": floor - sum(parts.values()), "floor": floor, "room": rate - floor,
                        "left_million": (rate - floor) / cents / 1e6}
    return out


def product_history(data):
    """(c) The gap between the products at the end of each year, with today's power mix. Cents per kWh."""
    renewable = {r["name"]: float(r["year_2026"]) for r in data.assumptions}["bright_renewable"]
    out = []
    for r in data.history:
        out.append({"year": int(r["year"]), "cost_gap": (1 - renewable) * float(r["renewable_price"]) / 10,
                    "price_gap": 100 * (float(r["bright_discount"]) * float(r["customer_rate"]) + float(r["renewable_premium"]))})
    return out


# ---------------------------------------------------------------- checks

def check_sheets(data, scenario):
    """Every price on Ava's nine sheets of 2026, worked out from PG&E's rate and the exit fee, against the printed one."""
    model, wrong = Model(data, scenario), 0
    for r in data.published:
        limit = 0.0051 if r["unit"] == "kW" else 0.0000151                      # the sheets round each number
        for product, column in zip(PRODUCTS, ("bright_choice", "renewable_100")):
            mine = model.price(r["rate"], r["period"], product, int(r["vintage"]))
            wrong += abs(mine - float(r[column])) > limit
    return {"prices": 2 * len(data.published), "different": wrong}


def check_averages(model):
    """The average rate of each plan against the one that PG&E and Ava publish. Cents per kWh."""
    return [{"group": g.name, "plan": g.plan, "ours": model.group(g)["rate"], "published": 100 * g.published_rate}
            for g in model.groups]


# ---------------------------------------------------------------- command line

def table(rows, columns):
    """Rows of dictionaries as text. columns: (key, heading, digits or None for text)."""
    head = [c[1] for c in columns]
    body = [[r[k] if n is None else f"{r[k]:,.{n}f}" for k, _, n in columns] for r in rows]
    wide = [max(len(str(x)) for x in col) for col in zip(head, *body)]
    line = lambda cells: "  ".join(str(c).ljust(w) if columns[i][2] is None else str(c).rjust(w)
                                   for i, (c, w) in enumerate(zip(cells, wide)))
    return "\n".join([line(head)] + [line(b) for b in body])


def save(folder, name, rows):
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / name).open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def main():
    p = argparse.ArgumentParser(description="What customer groups pay, what they cost, and what is left.")
    p.add_argument("--year", type=int, choices=(2026, 2027), default=2026)
    p.add_argument("--vintage", type=int, choices=range(2017, 2026), default=2018, metavar="2017-2025")
    p.add_argument("--peak", choices=PEAKS, default=PEAKS[0])
    p.add_argument("--set", action="append", default=[], metavar="NAME=VALUE", help="change one input of data/assumptions.csv")
    p.add_argument("--megawatts", type=float, default=20.0, help="size of the new large customer")
    p.add_argument("--out", type=Path, help="folder for the results as CSV files")
    a = p.parse_args()

    data = Data()
    known = {r["name"] for r in data.assumptions} | {"evening_shift"}
    changes, growth = {}, {}
    for item in a.set:
        name, _, value = item.partition("=")
        if name.startswith("growth_") and name[7:] in {g.kind for g in data.groups}:
            growth[name[7:]] = float(value)
        elif name in known:
            changes[name] = float(value)
        else:
            p.error(f"{name} is not an input. Inputs: {', '.join(sorted(known))}, growth_home, growth_business, growth_farm, growth_city")
    s = data.scenario(a.year, peak=a.peak, growth=growth, **changes)
    model = Model(data, s)

    rows = [model.group(g, product, a.vintage) for product in PRODUCTS for g in model.groups]
    cents = [("group", "Cents per kWh", None), ("plan", "Plan", None), ("rate", "Pays", 2), ("energy", "Energy", 2),
             ("capacity", "Capacity", 2), ("clean", "Clean", 2), ("service", "Service", 2), ("overhead", "Overhead", 2),
             ("cost", "Costs", 2), ("left", "Left", 2), ("left_customer_year", "$/year each", 0)]
    for product in PRODUCTS:
        print(f"\n{product}, vintage {a.vintage}, {a.year}")
        print(table([r for r in rows if r["product"] == product], cents))

    total = model.agency()
    print(f"\nAll groups together, an invented mix: {total['sold_gwh']:,.0f} GWh, highest evening hour {total['peak_mw']:,.0f} MW")
    print(table([{"k": k, "m": total[k], "c": total[k] * 1e8 / model.sold} for k in
                 ("revenue", "energy", "capacity", "clean", "service", "overhead", "cost", "left")],
                [("k", "", None), ("m", "Million $", 1), ("c", "Cents per kWh", 2)]))

    gaps = [model.product_gap(g, a.vintage) for g in model.groups]
    print("\nRenewable 100 against Bright Choice")
    print(table(gaps, [("group", "Cents per kWh", None), ("price_gap", "Pays more", 2), ("cost_gap", "Costs more", 2),
                       ("premium_at_cost", "Premium over PG&E at cost", 2)]))
    past = product_history(data)
    print(table(past, [("year", "Year", 0), ("price_gap", "Pays more", 2), ("cost_gap", "Costs more", 2)]).replace("2,0", "20"))

    new = large_load(data, s, a.megawatts)
    print(f"\nA new customer of {a.megawatts:g} MW, day and night, {new['gwh']:,.0f} GWh a year")
    print(table([{"p": k, **new[k]} for k in PRODUCTS],
                [("p", "Cents per kWh", None), ("rate", "Standard rate", 2), ("floor", "Floor", 2), ("room", "Room", 2),
                 ("left_million", "Million $ a year", 1)]))

    sheets, averages = check_sheets(data, data.scenario(2026)), check_averages(Model(data, data.scenario(2026)))
    print(f"\nChecks\n{sheets['prices'] - sheets['different']:,} of {sheets['prices']:,} printed prices match")
    print(table(averages, [("group", "Average rate, cents per kWh", None), ("ours", "Ours", 2), ("published", "Published", 2)]))

    if a.out:
        save(a.out, "groups.csv", rows)
        save(a.out, "agency.csv", [total])
        save(a.out, "products.csv", gaps)
        save(a.out, "products_by_year.csv", past)
        save(a.out, "large_load.csv", [{"product": k, "megawatts": new["megawatts"], "gwh": new["gwh"], **new[k]} for k in PRODUCTS])
        save(a.out, "average_rates.csv", averages)
        save(a.out, "average_day.csv", [{"group": g.name, "season": season, **r} for g in model.groups
                                        for season, day in model.day(g, vintage=a.vintage).items() for r in day])
        print(f"\nTables written to {a.out}")


if __name__ == "__main__":
    main()
