-- Tables for the sample sales database.
-- How it fits together: a customer gets a quote. If they say yes, the quote gets an invoice.
-- Line items are stored on the quote, so an invoice's revenue = its quote's lines added up.

CREATE TABLE salespeople (
    salesperson_id   INTEGER PRIMARY KEY,
    salesperson_name TEXT NOT NULL,
    region           TEXT NOT NULL
);

CREATE TABLE customers (
    customer_id    INTEGER PRIMARY KEY,
    customer_name  TEXT NOT NULL,
    customer_type  TEXT NOT NULL CHECK (customer_type IN ('Dealer', 'Contractor', 'Designer', 'Builder')),
    state          TEXT NOT NULL,
    salesperson_id INTEGER NOT NULL REFERENCES salespeople (salesperson_id),
    customer_since TEXT NOT NULL
);

CREATE TABLE products (
    product_id   INTEGER PRIMARY KEY,
    product_name TEXT NOT NULL,
    category     TEXT NOT NULL,
    unit         TEXT NOT NULL,
    list_price   REAL NOT NULL
);

CREATE TABLE quotes (
    quote_id       INTEGER PRIMARY KEY,
    customer_id    INTEGER NOT NULL REFERENCES customers (customer_id),
    salesperson_id INTEGER NOT NULL REFERENCES salespeople (salesperson_id),
    quote_date     TEXT NOT NULL,
    status         TEXT NOT NULL CHECK (status IN ('Won', 'Lost', 'Open'))
);

CREATE TABLE quote_lines (
    quote_line_id INTEGER PRIMARY KEY,
    quote_id      INTEGER NOT NULL REFERENCES quotes (quote_id),
    product_id    INTEGER NOT NULL REFERENCES products (product_id),
    quantity      INTEGER NOT NULL,
    unit_price    REAL NOT NULL
);

CREATE TABLE invoices (
    invoice_id   INTEGER PRIMARY KEY,
    quote_id     INTEGER NOT NULL UNIQUE REFERENCES quotes (quote_id),
    invoice_date TEXT NOT NULL
);

CREATE TABLE sample_requests (
    sample_id    INTEGER PRIMARY KEY,
    customer_id  INTEGER NOT NULL REFERENCES customers (customer_id),
    product_id   INTEGER NOT NULL REFERENCES products (product_id),
    request_date TEXT NOT NULL
);

-- Just one row: the "as of" date for the report, so every query uses the same "today".
CREATE TABLE report_settings (
    as_of TEXT NOT NULL
);

CREATE INDEX idx_quotes_customer ON quotes (customer_id);
CREATE INDEX idx_quote_lines_quote ON quote_lines (quote_id);
CREATE INDEX idx_invoices_date ON invoices (invoice_date);
CREATE INDEX idx_samples_customer ON sample_requests (customer_id);
