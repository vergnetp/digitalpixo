from  decimal import Decimal

class Price:
    id: str
    product_id: str
    name: str=None
    amount: Decimal
    currency: str='usd'