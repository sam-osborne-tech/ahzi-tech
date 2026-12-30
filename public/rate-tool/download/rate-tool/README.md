# Rate Tool

What each customer group pays, what it costs to serve, and what is left for the agency.

Demonstration by Ahzi with public data and invented examples. Not made or approved by Ava Community Energy.

## Run It

Python 3.9 or newer is enough. Nothing has to be installed.

```
python3 rate_tool.py                                   the published rates of 2026
python3 rate_tool.py --year 2027                       the rates and prices expected for 2027
python3 rate_tool.py --vintage 2021                    a city that joined in 2021
python3 rate_tool.py --peak "three highest hours"      another definition of the peak
python3 rate_tool.py --set evening_shift=0.10          10 percent of the use moves from 4 to 9 PM to midday
python3 rate_tool.py --set growth_home=0.05            homes use 5 percent more
python3 rate_tool.py --set renewable_premium=0.015     Renewable 100 at 1.5 cents above PG&E
python3 rate_tool.py --megawatts 50                    a new customer of 50 MW
python3 rate_tool.py --out results                     every table as a CSV file
```

`--set` can be repeated. It takes every name in `data/assumptions.csv`, `evening_shift`, and `growth_home`, `growth_business`, `growth_farm` and `growth_city`.

## The Files

| File | What it is |
| --- | --- |
| `rate_tool.py` | The calculation |
| `prepare_data.py` | Makes the two large tables from the files that PG&E, Ava and the California ISO publish |
| `data/assumptions.csv` | Every input with its value for 2026 and 2027, its unit, its meaning and its source |
| `data/groups.csv` | The customer groups: plan, shape of use, kWh a month. The number of customers is invented |
| `data/ava_rate_sheets_2026.csv` | Ava's nine rate sheets of January 1, 2026, with PG&E's rate and the exit fee |
| `data/hours.csv` | 8,760 hours from December 2025 to November 2026: the market price, and the use of each group |
| `data/product_history.csv` | The price of renewable energy and the price difference of the two products, 2022 to 2027 |
| `data/sources.csv` | Title, publisher, date and address of every source |

## How the Inputs Change the Results

| Input | What it changes |
| --- | --- |
| `pge_rates` | What every group pays, because Ava sets its rates from PG&E's |
| `exit_fee` | What is left of the customer's rate for Ava. It depends on the year the city joined (the vintage) |
| `bright_discount`, `renewable_premium` | What customers of each product pay |
| `energy_price` | The cost of each hour, so groups with much use in the evening feel it most |
| `capacity_price`, `capacity_reserve` | The cost of the highest evening hour in each month. `--peak` decides who carries it |
| `renewable_price`, `carbon_free_price`, `bright_renewable`, `bright_carbon_free` | The cost of the power mix, and with it the cost difference of the two products |
| `losses` | How much has to be bought for each kWh sold |
| `service_cost`, `scheduling_cost`, `overhead_cost`, `unpaid` | Service for each customer, and costs that are spread over all kWh |
| `evening_shift`, `growth_...` | The use of each hour. Rates, energy and the peak follow |

## The Calculation

- **What a customer pays.** Bright Choice is PG&E's rate less the discount, less the exit fee. Renewable 100 is PG&E's rate plus the premium, less the exit fee. Each kWh is counted in its price period. Plans with a charge for the highest demand of a month get that too.
- **What it costs.** Energy at the market price of each hour, with losses. Capacity for the highest hour from 4 to 9 PM in each month. The renewable and carbon-free part of the product. Billing, unpaid bills and overhead.
- **What is left.** The first less the second, for each kWh, each customer and all customers together.

## What It Does Not Know

- Market prices stand in for Ava's contracts, and PG&E's average shapes for the meters of Ava's customers.
- The state publishes one price of capacity for the whole year, although summer costs more.
- Homes with solar panels, renters, apartments and single cities need Ava's own data.
- A demand charge is worked out from the average shape of a group. For large farms the average rate is 0.7 cents above the published one. For all other plans the difference is below 0.25 cents.

## Checks

Every run ends with two checks. All 7,398 prices printed on the nine rate sheets are worked out again and compared, and the average rate of each plan is compared with the published one.
