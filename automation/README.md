# Android Automation

This folder is for the Setel mobile automation layer.

The Laravel API is ready to receive receipt data at:

```text
POST /api/teams/{team}/setel/transactions
Authorization: Bearer <SETEL_IMPORT_TOKEN>
Content-Type: application/json
```

Payload shape:

```json
{
  "metadata": {
    "device": "android",
    "source": "appium"
  },
  "transactions": [
    {
      "transaction_id": "optional-setel-id",
      "receipt_no": "R123",
      "transaction_date": "2026-07-08",
      "transaction_time": "14:30",
      "station_name": "PETRONAS",
      "station_address": "Optional address",
      "fuel_type": "RON95",
      "pump_number": "4",
      "litres": 20.5,
      "price_per_litre": 2.05,
      "subtotal": 42.03,
      "discount": 0,
      "voucher": null,
      "cashback": 0,
      "total": 42.03,
      "payment_method": "Setel Wallet",
      "mesra_earned": 42,
      "mesra_redeemed": 0,
      "vehicle": "My Car",
      "plate_number": "ABC1234"
    }
  ]
}
```

Use `appium/` for device automation code and `scripts/` for local helpers. The exact Setel selectors should be captured from a real connected phone or emulator because mobile UI labels and hierarchy can change between Setel versions.
