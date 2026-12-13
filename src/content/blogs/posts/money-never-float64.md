A supplier's API sends an expense like this:

```json
{ "id": "E1", "posted_amount": 275.8, "posted_currency": "eur" }
```

The obvious Go code decodes it into a struct with a `float64` field. That is the bug.

## Why float64 is wrong for money

A `float64` holds a binary fraction. Most decimal amounts have no exact binary form, so `275.8` is stored as the nearest value it can hold. Usually printing hides the difference, but sums don't:

```go
var total float64
for i := 0; i < 10; i++ {
    total += 0.1
}
fmt.Println(total == 1.0) // false
fmt.Println(total)        // 0.9999999999999999
```

In a spend platform, totals are compared against bank and card statements. A total that is one cent off out of millions means a reconciliation nobody can close.

## Read the number's text

`encoding/json` can hand you a number without converting it. `json.RawMessage` (or `json.Number`) keeps the exact text the supplier sent, and a decimal library parses that text exactly:

```go
import "github.com/shopspring/decimal"

// ParseMoney reads a JSON number exactly as the supplier wrote it.
// It goes through the number's text, never float64, so 275.8 stays 275.8.
func ParseMoney(raw json.RawMessage) (decimal.Decimal, bool, error) {
    s := strings.TrimSpace(string(raw))
    if s == "" || s == "null" {
        return decimal.Zero, false, nil
    }
    s = strings.Trim(s, `"`) // some APIs send amounts as strings
    d, err := decimal.NewFromString(s)
    if err != nil {
        return decimal.Zero, false, fmt.Errorf("not a number: %q", s)
    }
    return d.Round(4), true, nil
}
```

The struct field becomes `json.RawMessage`, and mapping calls `ParseMoney`. The `null` and string cases are there because real supplier APIs send both.

## Store it as a decimal too

Keeping the value exact in Go is wasted if the database rounds it. The amount columns are `Decimal(18, 4)`: four decimal places hold the minor units of every ISO 4217 currency, and arithmetic in the database stays exact.

## Two more rules from the same mapper

- **Store the amount positive and the direction separately.** Suppliers disagree on signs: a refund might be negative, or positive with a type of "refund". The mapper stores a positive amount and a credit/debit flag, so a refund is always a credit, whatever sign the supplier used.
- **Normalise at the edge.** Currency codes are upper-cased (`eur` becomes `EUR`) when the record is mapped, so nothing downstream ever compares two spellings of one currency.

Money is decimal text with a currency. Keep it that way from the first byte you parse to the column you store it in.
