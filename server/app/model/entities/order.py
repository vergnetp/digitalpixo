
class Order:
    id: str
    user_id: str
    price_id: str
    quantity: int
    status: str
    created: int
    payment_status: str
    public_key: str #we cannot give the order_id (security) so we need to give some key to the user of the service
    number_uses: int=0