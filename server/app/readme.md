# This module is meant to expose the app

You can add new application in app/logic.

In this you can override ```create_checkout``` and ```finalize_order```

```
import app.logic.base as base

def process_order(order):
    # do whatever you need to process the order (send email, book a table, ship a product etc.)

def create_checkout(price_nickname, quantity=1, customer_id=None, customer_email=None, shipping_countries=None):
    return base.create_checkout(price_nickname, quantity, customer_id, customer_email, shipping_countries)

def finalize_order(checkout_id):
    return base.finalize_order(checkout_id, process_order)
```