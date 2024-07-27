
class Product:
    id: str
    name: str
    short_description: str
    description: str
    max_number_uses: int
    max_time_uses: int
    priority_support: bool=False
    priority_processing: bool=False
    active: bool=True
    created: int