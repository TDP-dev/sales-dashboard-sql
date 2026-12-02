"""Makes the sample data for the dashboard.

All of it is fake. Larkfield Surfaces, the salespeople and the customers don't exist.
The random seed is fixed so you get the exact same files every run, which keeps the
numbers on the dashboard from changing.

Run it from the repo root:  python scripts/generate_data.py
"""

import csv
import random
from datetime import date, timedelta
from pathlib import Path

random.seed(20261130)

START = date(2024, 10, 1)
END = date(2026, 11, 30)
DATA_DIR = Path(__file__).resolve().parent.parent / "data"

# Seasonality: busier in spring/summer, slow around the holidays. First number is January.
SEASON = [0.80, 0.82, 0.95, 1.08, 1.18, 1.20, 1.12, 1.10, 1.05, 1.02, 0.90, 0.78]

SALESPEOPLE = [
    # name, region, states, share of customers, base chance of winning a quote
    ("Dana Whitaker", "New England", ["CT", "MA", "RI", "NH"], 0.22, 0.64),
    ("Marcus Lee", "New York and New Jersey", ["NY", "NJ"], 0.19, 0.59),
    ("Priya Nair", "Mid-Atlantic", ["PA", "MD", "DE", "VA"], 0.17, 0.61),
    ("Sam Okafor", "Southeast", ["NC", "SC", "GA", "FL"], 0.16, 0.54),
    ("Elena Ruiz", "Midwest", ["OH", "MI", "IL", "IN"], 0.15, 0.57),
    ("Tom Becker", "Mountain and West", ["CO", "UT", "AZ"], 0.11, 0.49),
]

PRODUCTS = [
    # name, category, unit, list price
    ("Harbor Gray Porcelain 12x24", "Porcelain Tile", "sq ft", 4.85),
    ("Alpine White Porcelain 24x24", "Porcelain Tile", "sq ft", 5.60),
    ("Slate Look Porcelain 12x24", "Porcelain Tile", "sq ft", 4.25),
    ("Terrazzo Look Porcelain 24x24", "Porcelain Tile", "sq ft", 6.40),
    ("Wood Look Porcelain Plank 8x48", "Porcelain Tile", "sq ft", 5.15),
    ("Matte Black Hex Mosaic", "Porcelain Tile", "sq ft", 9.80),
    ("Glazed Subway Tile 3x12", "Porcelain Tile", "sq ft", 7.20),
    ("Carrara Marble 12x24", "Natural Stone", "sq ft", 13.50),
    ("Honed Limestone 18x18", "Natural Stone", "sq ft", 11.25),
    ("Silver Travertine 16x24", "Natural Stone", "sq ft", 9.90),
    ("Black Slate 12x12", "Natural Stone", "sq ft", 8.40),
    ("Quartzite Ledger Panel", "Natural Stone", "sq ft", 14.75),
    ("White Oak Engineered 7 in", "Hardwood", "sq ft", 8.95),
    ("Hickory Engineered 5 in", "Hardwood", "sq ft", 7.60),
    ("Walnut Engineered 6 in", "Hardwood", "sq ft", 10.40),
    ("Maple Solid 3 in", "Hardwood", "sq ft", 6.85),
    ("Red Oak Solid 4 in", "Hardwood", "sq ft", 6.10),
    ("Coastal Oak Vinyl Plank", "Luxury Vinyl", "sq ft", 3.45),
    ("Driftwood Vinyl Plank", "Luxury Vinyl", "sq ft", 3.15),
    ("Stone Look Vinyl Tile", "Luxury Vinyl", "sq ft", 3.80),
    ("Rigid Core Vinyl Plank", "Luxury Vinyl", "sq ft", 4.20),
    ("Commercial Vinyl Plank", "Luxury Vinyl", "sq ft", 2.95),
    ("Large Format Tile Mortar 50 lb", "Setting Materials", "bag", 32.00),
    ("Sanded Grout 25 lb", "Setting Materials", "bag", 21.50),
    ("Epoxy Grout Kit", "Setting Materials", "kit", 84.00),
    ("Waterproofing Membrane Roll", "Setting Materials", "roll", 148.00),
    ("Underlayment Roll 200 sq ft", "Setting Materials", "roll", 62.00),
    ("Vinyl Plank Adhesive 4 gal", "Setting Materials", "pail", 96.00),
]

CATEGORIES = ["Porcelain Tile", "Natural Stone", "Hardwood", "Luxury Vinyl", "Setting Materials"]

# How much a sample bumps the chance of winning, by category. Stone gets the most on purpose.
SAMPLE_LIFT = {
    "Porcelain Tile": 0.10,
    "Natural Stone": 0.17,
    "Hardwood": 0.13,
    "Luxury Vinyl": 0.05,
    "Setting Materials": 0.02,
}

CUSTOMER_TYPES = {
    # type: share, days between quotes (low, high), order size, discount, sample chance, win adjustment
    "Dealer": (0.38, (18, 40), 1.25, 0.12, 0.22, 0.04),
    "Contractor": (0.30, (30, 75), 0.90, 0.08, 0.26, 0.00),
    "Designer": (0.20, (45, 110), 0.70, 0.05, 0.50, -0.03),
    "Builder": (0.12, (25, 60), 1.60, 0.15, 0.18, -0.02),
}

NAME_STEMS = [
    "Oakridge", "Maple Hollow", "Stonebrook", "Fairhaven", "Cedar Point", "Westfield", "Briarwood",
    "Lakeshore", "Northgate", "Pine Bluff", "Riverbend", "Silver Birch", "Harborview", "Ashford",
    "Millstone", "Copper Ridge", "Greenway", "Kingsley", "Summit", "Bayside", "Elmwood", "Granite Hill",
    "Foxglove", "Hartwell", "Ironwood", "Juniper", "Larkspur", "Meadowlark", "Newbury", "Orchard Park",
    "Pembroke", "Quarry Lane", "Redfern", "Sagewood", "Thornbury", "Upland", "Valley Forge", "Whitcombe",
    "Yarrow", "Alder Creek", "Birchwood", "Clearwater", "Dunmore", "Eastlake", "Foundry", "Glenmoor",
    "Highland", "Ivy Lane", "Keystone", "Linden", "Marlowe", "Nautilus", "Old Mill", "Parkside",
    "Rosewood", "Sterling", "Tidewater", "Union Square", "Vista", "Windham", "Blue Heron", "Crestline",
    "Dovetail", "Evergreen", "Fieldstone", "Goldfinch", "Heritage", "Kestrel", "Lighthouse", "Morningside",
]
NAME_ENDS = {
    "Dealer": ["Flooring", "Tile and Stone", "Floor Center", "Flooring Supply", "Floors", "Tile Shop"],
    "Contractor": ["Remodeling", "Tile Installers", "Renovations", "Flooring Installers", "Kitchen and Bath"],
    "Designer": ["Design Studio", "Interiors", "Interior Design", "Design Group"],
    "Builder": ["Homes", "Builders", "Custom Homes", "Construction"],
}


def weighted_choice(pairs):
    """pairs is a list of (item, weight)."""
    total = sum(w for _, w in pairs)
    r = random.uniform(0, total)
    for item, w in pairs:
        r -= w
        if r <= 0:
            return item
    return pairs[-1][0]


def make_customers(count):
    customers = []
    used = set()
    type_pairs = [(t, v[0]) for t, v in CUSTOMER_TYPES.items()]
    rep_pairs = [(i + 1, s[3]) for i, s in enumerate(SALESPEOPLE)]
    while len(customers) < count:
        ctype = weighted_choice(type_pairs)
        name = f"{random.choice(NAME_STEMS)} {random.choice(NAME_ENDS[ctype])}"
        if name in used:
            continue
        used.add(name)
        rep_id = weighted_choice(rep_pairs)
        state = random.choice(SALESPEOPLE[rep_id - 1][2])

        # most customers already existed before the data starts, the rest sign up along the way
        if random.random() < 0.80:
            since = date(random.randint(2018, 2024), random.randint(1, 11), random.randint(1, 28))
        else:
            since = START + timedelta(days=random.randint(60, 700))

        # some customers stop ordering partway through. These are the ones the reorder list should catch.
        stops = None
        if random.random() < 0.16:
            stops = START + timedelta(days=random.randint(300, 775))

        low, high = CUSTOMER_TYPES[ctype][1]
        favorites = random.sample(CATEGORIES[:4], k=random.choice([1, 2, 2]))
        customers.append({
            "customer_id": len(customers) + 1,
            "customer_name": name,
            "customer_type": ctype,
            "state": state,
            "salesperson_id": rep_id,
            "customer_since": since,
            # underscore fields are only for generating orders, they don't go in the CSV
            "_gap": random.uniform(low, high),
            "_size": CUSTOMER_TYPES[ctype][2] * random.lognormvariate(0, 0.45),
            "_favorites": favorites,
            "_stops": stops,
        })
    return customers


def pick_product(products_by_category, favorites):
    if random.random() < 0.22:
        category = "Setting Materials"
    elif random.random() < 0.75:
        category = random.choice(favorites)
    else:
        category = random.choice(CATEGORIES[:4])
    return random.choice(products_by_category[category])


def main():
    products = [
        {"product_id": i + 1, "product_name": p[0], "category": p[1], "unit": p[2], "list_price": p[3]}
        for i, p in enumerate(PRODUCTS)
    ]
    by_category = {c: [p for p in products if p["category"] == c] for c in CATEGORIES}
    customers = make_customers(420)

    quotes, samples = [], []
    for c in customers:
        _, _, _, discount, sample_chance, win_adjust = CUSTOMER_TYPES[c["customer_type"]]
        rep_win = SALESPEOPLE[c["salesperson_id"] - 1][4]
        day = max(START, c["customer_since"]) + timedelta(days=random.randint(0, int(c["_gap"])))
        last_day = c["_stops"] or END

        while day <= last_day:
            years_in = (day - START).days / 365
            line_count = weighted_choice([(1, 30), (2, 30), (3, 22), (4, 12), (5, 6)])
            chosen = {}
            while len(chosen) < line_count:
                p = pick_product(by_category, c["_favorites"])
                chosen[p["product_id"]] = p
            lines = []
            for p in chosen.values():
                if p["category"] == "Setting Materials":
                    quantity = max(2, round(random.uniform(4, 30) * c["_size"]))
                else:
                    quantity = max(40, round(random.uniform(90, 520) * c["_size"] * (1 + 0.04 * years_in) / 10) * 10)
                price = round(p["list_price"] * (1 - discount - random.uniform(-0.02, 0.03)), 2)
                lines.append((p, quantity, price))
            amount = sum(q * pr for _, q, pr in lines)

            # sometimes they ask for a sample first, which helps the win chance
            win = rep_win + win_adjust
            sample_options = [p for p, _, _ in lines if p["category"] != "Setting Materials"]
            if sample_options and random.random() < sample_chance:
                p = random.choice(sample_options)
                sample_day = day - timedelta(days=random.randint(4, 25))
                if sample_day >= START:
                    samples.append({"customer_id": c["customer_id"], "product_id": p["product_id"],
                                    "request_date": sample_day})
                    win += SAMPLE_LIFT[p["category"]]
            if amount > 9000:
                win -= 0.05
            won = random.random() < min(0.92, max(0.15, win))

            invoice_day = None
            if won:
                invoice_day = day + timedelta(days=random.randint(2, 18))
                status = "Won" if invoice_day <= END else "Open"
                if status == "Open":
                    invoice_day = None
            else:
                status = "Lost" if day <= END - timedelta(days=14) else "Open"

            quotes.append({"customer": c, "quote_date": day, "status": status,
                           "lines": lines, "invoice_date": invoice_day})

            gap = random.gammavariate(4, c["_gap"] / 4) / SEASON[day.month - 1]
            day += timedelta(days=max(3, round(gap)))

        # plus a few random samples that never turn into a quote
        for _ in range(weighted_choice([(0, 55), (1, 30), (2, 15)])):
            sample_day = START + timedelta(days=random.randint(0, (END - START).days))
            if sample_day >= c["customer_since"]:
                p = random.choice(by_category[random.choice(CATEGORIES[:4])])
                samples.append({"customer_id": c["customer_id"], "product_id": p["product_id"],
                                "request_date": sample_day})

    quotes.sort(key=lambda q: (q["quote_date"], q["customer"]["customer_id"]))
    samples.sort(key=lambda s: (s["request_date"], s["customer_id"]))

    quote_rows, line_rows, invoice_rows = [], [], []
    for i, q in enumerate(quotes, start=1):
        quote_rows.append({"quote_id": i, "customer_id": q["customer"]["customer_id"],
                           "salesperson_id": q["customer"]["salesperson_id"],
                           "quote_date": q["quote_date"], "status": q["status"]})
        for p, quantity, price in q["lines"]:
            line_rows.append({"quote_line_id": len(line_rows) + 1, "quote_id": i,
                              "product_id": p["product_id"], "quantity": quantity, "unit_price": price})
        if q["invoice_date"]:
            invoice_rows.append({"quote_id": i, "invoice_date": q["invoice_date"]})
    invoice_rows.sort(key=lambda r: (r["invoice_date"], r["quote_id"]))
    for i, r in enumerate(invoice_rows, start=1):
        r["invoice_id"] = i

    salespeople = [
        {"salesperson_id": i + 1, "salesperson_name": s[0], "region": s[1]}
        for i, s in enumerate(SALESPEOPLE)
    ]
    sample_rows = [dict(sample_id=i, **s) for i, s in enumerate(samples, start=1)]
    customer_rows = [{k: v for k, v in c.items() if not k.startswith("_")} for c in customers]

    DATA_DIR.mkdir(exist_ok=True)
    tables = {
        "salespeople": (salespeople, ["salesperson_id", "salesperson_name", "region"]),
        "customers": (customer_rows, ["customer_id", "customer_name", "customer_type", "state",
                                      "salesperson_id", "customer_since"]),
        "products": (products, ["product_id", "product_name", "category", "unit", "list_price"]),
        "quotes": (quote_rows, ["quote_id", "customer_id", "salesperson_id", "quote_date", "status"]),
        "quote_lines": (line_rows, ["quote_line_id", "quote_id", "product_id", "quantity", "unit_price"]),
        "invoices": (invoice_rows, ["invoice_id", "quote_id", "invoice_date"]),
        "sample_requests": (sample_rows, ["sample_id", "customer_id", "product_id", "request_date"]),
    }
    for name, (rows, columns) in tables.items():
        with open(DATA_DIR / f"{name}.csv", "w", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=columns)
            writer.writeheader()
            writer.writerows(rows)
        print(f"{name:16} {len(rows):>6} rows")


if __name__ == "__main__":
    main()
